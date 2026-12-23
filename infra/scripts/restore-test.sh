#!/usr/bin/env bash
# Proves that the backups work: restores the latest one into a second, temporary database, reads the
# products from it and deletes it again. The real database is only read, never changed.
#
# Costs a few cents. Needs the AWS CLI, logged in as an admin, and jq.
set -euo pipefail
shopt -s inherit_errexit

NAME=${NAME:-e-commerce}
copy="$NAME-restore-test"

snapshot=$(aws rds describe-db-snapshots --db-instance-identifier "$NAME" --snapshot-type automated \
  --query "sort_by(DBSnapshots[?Status=='available'], &SnapshotCreateTime)[-1].DBSnapshotIdentifier" --output text)
if [[ -z $snapshot || $snapshot == None ]]; then
  echo "No backup found. AWS creates the first one within a day." >&2
  exit 1
fi

database=$(aws rds describe-db-instances --db-instance-identifier "$NAME" --query 'DBInstances[0]' --output json)
subnets=$(jq --raw-output .DBSubnetGroup.DBSubnetGroupName <<<"$database")
security_group=$(jq --raw-output '.VpcSecurityGroups[0].VpcSecurityGroupId' <<<"$database")

echo "Restoring $snapshot"
started=$SECONDS
aws rds restore-db-instance-from-db-snapshot --db-instance-identifier "$copy" \
  --db-snapshot-identifier "$snapshot" --db-instance-class db.t4g.micro --no-publicly-accessible \
  --db-subnet-group-name "$subnets" --vpc-security-group-ids "$security_group" >/dev/null
# From here on the copy exists and costs money, so delete it whatever happens.
trap 'echo "Deleting $copy"; aws rds delete-db-instance --db-instance-identifier "$copy" --skip-final-snapshot --delete-automated-backups >/dev/null' EXIT

aws rds wait db-instance-available --db-instance-identifier "$copy"
minutes=$(((SECONDS - started + 59) / 60))
host=$(aws rds describe-db-instances --db-instance-identifier "$copy" --query 'DBInstances[0].Endpoint.Address' --output text)

# The database can only be reached from inside the network, so a container reads from it.
query='const {Client}=require("pg");const e=process.env;(async()=>{const c=new Client({host:e.DB_HOST,port:+e.DB_PORT,user:e.DB_USERNAME,password:e.DB_PASSWORD,database:e.DB_NAME,ssl:true});await c.connect();const r=await c.query("SELECT count(*) FROM product");console.log("Products in the backup: "+r.rows[0].count);await c.end()})().catch(e=>{console.error(e.message);process.exit(1)})'
overrides=$(jq --null-input --arg host "$host" --arg query "$query" \
  '{containerOverrides: [{name: "api", command: ["node", "-e", $query], environment: [{name: "DB_HOST", value: $host}]}]}')
service=$(aws ecs describe-services --cluster "$NAME" --services api --query 'services[0]' --output json)

task=$(aws ecs run-task --cluster "$NAME" --launch-type FARGATE --overrides "$overrides" \
  --task-definition "$(jq --raw-output .taskDefinition <<<"$service")" \
  --network-configuration "$(jq .networkConfiguration <<<"$service")" \
  --query 'tasks[0].taskArn' --output text)
if [[ -z $task || $task == None ]]; then
  echo "The container that reads the backup did not start" >&2
  exit 1
fi
aws ecs wait tasks-stopped --cluster "$NAME" --tasks "$task"
exit_code=$(aws ecs describe-tasks --cluster "$NAME" --tasks "$task" --query 'tasks[0].containers[0].exitCode' --output text)

aws logs get-log-events --log-group-name "/ecs/$NAME" --log-stream-name "api/api/${task##*/}" \
  --query 'events[].message' --output text
if [[ $exit_code != 0 ]]; then
  echo "The backup was restored but could not be read" >&2
  exit 1
fi
echo "The backup works. The database was available again after $minutes minutes."
