#!/usr/bin/env bash
# Tests restore-test.sh with a simulated "aws" command.
set -uo pipefail
cd "$(dirname "$0")"

export CALLS
CALLS=$(mktemp)
trap 'rm -f "$CALLS"' EXIT

aws() {
  echo "$*" >>"$CALLS"
  case "$1 $2" in
    "rds describe-db-snapshots") echo "$SNAPSHOT" ;;
    "rds describe-db-instances")
      if [[ $* == *Endpoint* ]]; then echo copy.example
      else echo '{"DBSubnetGroup":{"DBSubnetGroupName":"net"},"VpcSecurityGroups":[{"VpcSecurityGroupId":"sg-1"}]}'; fi ;;
    "ecs describe-services") echo '{"taskDefinition":"api:2","networkConfiguration":{}}' ;;
    "ecs run-task") echo arn:task/abc ;;
    "ecs describe-tasks") echo "$READ_EXIT" ;;
  esac
}
export -f aws

failures=0
check() { # name, expected exit code, expected number of deleted databases
  : >"$CALLS"
  bash ./restore-test.sh >/dev/null 2>&1
  local code=$? deleted
  deleted=$(grep --count '^rds delete-db-instance --db-instance-identifier e-commerce-restore-test ' "$CALLS")
  # The real database must never be deleted or changed.
  if [[ $code == "$2" && $deleted == "$3" ]] &&
    ! grep --quiet --extended-regexp '^rds (delete|modify)[a-z-]* --db-instance-identifier e-commerce ' "$CALLS"; then
    echo "ok      $1"
  else
    echo "FAILED  $1 (exit code $code, deleted $deleted)"
    failures=1
  fi
}

export SNAPSHOT=rds:backup READ_EXIT=0
check "restores, reads and removes the copy" 0 1
READ_EXIT=1 check "removes the copy if reading fails" 1 1
SNAPSHOT=None check "stops if there is no backup" 1 0

exit $failures
