#!/usr/bin/env bash
# Tests deploy.sh with a simulated "aws" command.
set -uo pipefail
cd "$(dirname "$0")"

export CALLS
CALLS=$(mktemp)
trap 'rm -f "$CALLS"' EXIT

aws() {
  echo "$*" >>"$CALLS"
  case "$1 $2" in
    "ecs describe-task-definition")
      echo '{"family":"'"$4"'","revision":1,"status":"ACTIVE","cpu":"256",
        "containerDefinitions":[{"name":"x","image":"repo:none","command":["node"]}]}' ;;
    "ecs register-task-definition")
      jq --raw-output '"arn:" + .family + ":2"' <<<"$4" ;;
    "ecs describe-services")
      if [[ $* == *networkConfiguration* ]]; then echo '{"awsvpcConfiguration":{}}'; 
      elif $ROLLED_BACK; then echo arn:old
      else echo "arn:e-commerce-$6:2"; fi ;;
    "ecs run-task") echo "$RUN_TASK" ;;
    "ecs describe-tasks")
      echo '{"tasks":[{"stoppedReason":"stopped","containers":[{"exitCode":'"$MIGRATION_EXIT"'}]}]}' ;;
  esac
}
export -f aws

failures=0
check() { # name, expected exit code, text that must (or with "!" must not) be among the AWS calls
  : >"$CALLS"
  bash ./deploy.sh repo:abc123 >/dev/null 2>&1
  local code=$? ok=true
  [[ $code == "$2" ]] || ok=false
  if [[ $3 == !* ]]; then
    ! grep --quiet --fixed-strings -- "${3:1}" "$CALLS" || ok=false
  else
    grep --quiet --fixed-strings -- "$3" "$CALLS" || ok=false
  fi
  if $ok; then echo "ok      $1"; else echo "FAILED  $1 (exit code $code)"; failures=1; fi
}

export RUN_TASK='{"tasks":[{"taskArn":"task-1"}],"failures":[]}' MIGRATION_EXIT=0 ROLLED_BACK=false
check "updates the API after the migrations" 0 "update-service --cluster e-commerce --service api --task-definition arn:e-commerce-api:2"
check "updates the worker too" 0 "update-service --cluster e-commerce --service worker --task-definition arn:e-commerce-worker:2"
check "uses the new image" 0 '"image": "repo:abc123"'
check "does not send fields AWS rejects" 0 '!"revision"'

MIGRATION_EXIT=1 check "keeps the old version if a migration fails" 1 "!update-service"
MIGRATION_EXIT=null check "keeps the old version if the migration never ran" 1 "!update-service"
RUN_TASK='{"tasks":[],"failures":[{"reason":"capacity"}]}' check "stops if the migration can't start" 1 "!update-service"
ROLLED_BACK=true check "fails if AWS went back to the old version" 1 "update-service"

exit $failures
