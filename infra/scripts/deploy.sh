#!/usr/bin/env bash
# Deploys an image that is already in the registry: deploy.sh IMAGE
#
# 1. Run the database migrations with the new image. If they fail, nothing else changes.
# 2. Replace the running containers. ECS returns to the old version if the new one is unhealthy.
#
# The old version keeps running during both steps, so a migration must not break it. Remove a
# column, for example, only one deployment after the code has stopped using it.
set -euo pipefail
shopt -s inherit_errexit

NAME=${NAME:-e-commerce}
SERVICES=${SERVICES:-api worker}
image=${1:?Usage: deploy.sh IMAGE}

# Copies the latest settings, which Terraform manages, and only changes the image.
register() {
  local definition
  definition=$(aws ecs describe-task-definition --task-definition "$NAME-$1" --query taskDefinition --output json |
    jq --arg image "$image" '
      .containerDefinitions[0].image = $image
      | {family, taskRoleArn, executionRoleArn, networkMode, containerDefinitions, volumes,
         requiresCompatibilities, cpu, memory, runtimePlatform}
      | with_entries(select(.value != null))')
  aws ecs register-task-definition --cli-input-json "$definition" \
    --query taskDefinition.taskDefinitionArn --output text
}

migrate() {
  local definition network result task exit_code
  definition=$(register migrate)
  # Same network as the API, so the migrations can reach the database.
  network=$(aws ecs describe-services --cluster "$NAME" --services api \
    --query 'services[0].networkConfiguration' --output json)

  echo "Running migrations: $definition"
  result=$(aws ecs run-task --cluster "$NAME" --launch-type FARGATE \
    --task-definition "$definition" --network-configuration "$network" --output json)
  task=$(jq --raw-output '.tasks[0].taskArn // empty' <<<"$result")
  if [[ -z $task ]]; then
    echo "The migration task did not start: $(jq --compact-output .failures <<<"$result")" >&2
    return 1
  fi

  aws ecs wait tasks-stopped --cluster "$NAME" --tasks "$task"
  result=$(aws ecs describe-tasks --cluster "$NAME" --tasks "$task" --output json)
  exit_code=$(jq --raw-output '.tasks[0].containers[0].exitCode' <<<"$result")
  if [[ $exit_code != 0 ]]; then
    echo "Migrations failed: $(jq --raw-output '.tasks[0].stoppedReason' <<<"$result")" >&2
    echo "Details are in the CloudWatch log group /ecs/$NAME" >&2
    return 1
  fi
}

update() {
  local service=$1 definition running
  definition=$(register "$service")
  echo "Updating $service: $definition"
  aws ecs update-service --cluster "$NAME" --service "$service" --task-definition "$definition" \
    --query service.serviceName --output text
  aws ecs wait services-stable --cluster "$NAME" --services "$service"

  # After an automatic rollback the service is stable too, but with the old version.
  running=$(aws ecs describe-services --cluster "$NAME" --services "$service" \
    --query 'services[0].taskDefinition' --output text)
  if [[ $running != "$definition" ]]; then
    echo "$service was unhealthy and went back to $running" >&2
    return 1
  fi
}

migrate
for service in $SERVICES; do
  update "$service"
done
echo "Deployed $image"
