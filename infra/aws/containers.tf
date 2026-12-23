locals {
  api_port = 3000

  environment = {
    NODE_ENV        = "production"
    PORT            = tostring(local.api_port)
    DB_HOST         = aws_db_instance.main.address
    DB_PORT         = tostring(aws_db_instance.main.port)
    DB_NAME         = aws_db_instance.main.db_name
    DB_USERNAME     = aws_db_instance.main.username
    DB_SSL          = "true"
    OIDC_ISSUER     = local.login_issuer
    OIDC_JWKS_URI   = "${local.login_issuer}/.well-known/jwks.json"
    OIDC_AUDIENCE   = aws_cognito_user_pool_client.api.id
    ORDER_QUEUE_URL = aws_sqs_queue.orders.url
    AWS_REGION      = var.region
  }

  # All containers use the same image and settings, only the command differs.
  commands = {
    api     = ["node", "dist/main.js"]
    worker  = ["node", "dist/worker.js"]
    migrate = ["node", "node_modules/typeorm/cli.js", "migration:run", "-d", "dist/database/data-source.js"]
  }
}

resource "aws_ecr_repository" "api" {
  name = "${var.name}-api"
  # A tag always means the same version.
  image_tag_mutability = "IMMUTABLE"
  force_delete         = true

  image_scanning_configuration {
    scan_on_push = true
  }
}

resource "aws_ecr_lifecycle_policy" "api" {
  repository = aws_ecr_repository.api.name
  policy = jsonencode({
    rules = [{
      rulePriority = 1
      description  = "Keep the last 10 images"
      selection    = { tagStatus = "any", countType = "imageCountMoreThan", countNumber = 10 }
      action       = { type = "expire" }
    }]
  })
}

resource "aws_cloudwatch_log_group" "main" {
  name              = "/ecs/${var.name}"
  retention_in_days = 14
}

resource "aws_ecs_cluster" "main" {
  name = var.name
}

data "aws_iam_policy_document" "ecs_tasks" {
  statement {
    actions = ["sts:AssumeRole"]
    principals {
      type        = "Service"
      identifiers = ["ecs-tasks.amazonaws.com"]
    }
  }
}

# Used by AWS to start a container: load the image, read the password, write logs.
# This is not available to the programs inside the containers.
resource "aws_iam_role" "start_containers" {
  name               = "${var.name}-start-containers"
  assume_role_policy = data.aws_iam_policy_document.ecs_tasks.json
}

resource "aws_iam_role_policy_attachment" "start_containers" {
  role       = aws_iam_role.start_containers.name
  policy_arn = "arn:aws:iam::aws:policy/service-role/AmazonECSTaskExecutionRolePolicy"
}

data "aws_iam_policy_document" "read_database_password" {
  statement {
    actions   = ["secretsmanager:GetSecretValue"]
    resources = [aws_secretsmanager_secret.database_password.arn]
  }
}

resource "aws_iam_role_policy" "read_database_password" {
  name   = "read-database-password"
  role   = aws_iam_role.start_containers.id
  policy = data.aws_iam_policy_document.read_database_password.json
}

# The only program that talks to AWS itself is the worker, and only to this queue.
resource "aws_iam_role" "worker" {
  name               = "${var.name}-worker"
  assume_role_policy = data.aws_iam_policy_document.ecs_tasks.json
}

data "aws_iam_policy_document" "use_order_queue" {
  statement {
    actions   = ["sqs:SendMessage", "sqs:ReceiveMessage", "sqs:DeleteMessage"]
    resources = [aws_sqs_queue.orders.arn]
  }
}

resource "aws_iam_role_policy" "use_order_queue" {
  name   = "use-order-queue"
  role   = aws_iam_role.worker.id
  policy = data.aws_iam_policy_document.use_order_queue.json
}

resource "aws_ecs_task_definition" "main" {
  for_each = local.commands

  family                   = "${var.name}-${each.key}"
  requires_compatibilities = ["FARGATE"]
  network_mode             = "awsvpc"
  cpu                      = 256
  memory                   = 512
  execution_role_arn       = aws_iam_role.start_containers.arn
  task_role_arn            = each.key == "worker" ? aws_iam_role.worker.arn : null

  # ARM costs less than x86.
  runtime_platform {
    operating_system_family = "LINUX"
    cpu_architecture        = "ARM64"
  }

  container_definitions = jsonencode([{
    name = each.key
    # The deployment replaces "none" with the real version.
    image                  = "${aws_ecr_repository.api.repository_url}:none"
    command                = each.value
    essential              = true
    readonlyRootFilesystem = true
    portMappings           = each.key == "api" ? [{ containerPort = local.api_port }] : []
    environment            = [for key, value in local.environment : { name = key, value = value }]
    secrets = [{
      name      = "DB_PASSWORD"
      valueFrom = aws_secretsmanager_secret.database_password.arn
    }]
    logConfiguration = {
      logDriver = "awslogs"
      options = {
        awslogs-group         = aws_cloudwatch_log_group.main.name
        awslogs-region        = var.region
        awslogs-stream-prefix = each.key
      }
    }
  }])
}

resource "aws_ecs_service" "api" {
  name            = "api"
  cluster         = aws_ecs_cluster.main.id
  task_definition = aws_ecs_task_definition.main["api"].arn
  launch_type     = "FARGATE"
  desired_count   = 1

  # Start the new version first, stop the old one only when the new one is healthy.
  deployment_minimum_healthy_percent = 100
  deployment_maximum_percent         = 200
  health_check_grace_period_seconds  = 30

  deployment_circuit_breaker {
    enable   = true
    rollback = true
  }

  network_configuration {
    subnets          = aws_subnet.public[*].id
    security_groups  = [aws_security_group.api.id]
    assign_public_ip = true
  }

  load_balancer {
    target_group_arn = aws_lb_target_group.api.arn
    container_name   = "api"
    container_port   = local.api_port
  }

  lifecycle {
    # Changed by the deployment and by autoscaling, not by Terraform.
    ignore_changes = [task_definition, desired_count]
  }

  depends_on = [aws_lb_listener.http, aws_iam_role_policy.read_database_password]
}

resource "aws_ecs_service" "worker" {
  name            = "worker"
  cluster         = aws_ecs_cluster.main.id
  task_definition = aws_ecs_task_definition.main["worker"].arn
  launch_type     = "FARGATE"
  desired_count   = 1

  deployment_minimum_healthy_percent = 100
  deployment_maximum_percent         = 200

  deployment_circuit_breaker {
    enable   = true
    rollback = true
  }

  network_configuration {
    subnets          = aws_subnet.public[*].id
    security_groups  = [aws_security_group.api.id]
    assign_public_ip = true
  }

  lifecycle {
    ignore_changes = [task_definition, desired_count]
  }

  depends_on = [aws_iam_role_policy.read_database_password, aws_iam_role_policy.use_order_queue]
}
