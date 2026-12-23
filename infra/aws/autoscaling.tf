variable "max_api_containers" {
  description = "Upper limit, which also limits the costs."
  type        = number
  default     = 4
}

variable "max_worker_containers" {
  type    = number
  default = 3
}

resource "aws_appautoscaling_target" "main" {
  for_each = {
    api    = { service = aws_ecs_service.api.name, max = var.max_api_containers }
    worker = { service = aws_ecs_service.worker.name, max = var.max_worker_containers }
  }

  service_namespace  = "ecs"
  scalable_dimension = "ecs:service:DesiredCount"
  resource_id        = "service/${aws_ecs_cluster.main.name}/${each.value.service}"
  min_capacity       = 1
  max_capacity       = each.value.max
}

# Adds API containers when the existing ones use more than 60 % of their processor on average.
resource "aws_appautoscaling_policy" "api" {
  name               = "processor"
  policy_type        = "TargetTrackingScaling"
  service_namespace  = aws_appautoscaling_target.main["api"].service_namespace
  scalable_dimension = aws_appautoscaling_target.main["api"].scalable_dimension
  resource_id        = aws_appautoscaling_target.main["api"].resource_id

  target_tracking_scaling_policy_configuration {
    target_value       = 60
    scale_out_cooldown = 60
    scale_in_cooldown  = 300

    predefined_metric_specification {
      predefined_metric_type = "ECSServiceAverageCPUUtilization"
    }
  }
}

# Workers mostly wait for others, so their processor says little. The waiting orders matter.
resource "aws_appautoscaling_policy" "worker" {
  name               = "waiting-orders"
  policy_type        = "TargetTrackingScaling"
  service_namespace  = aws_appautoscaling_target.main["worker"].service_namespace
  scalable_dimension = aws_appautoscaling_target.main["worker"].scalable_dimension
  resource_id        = aws_appautoscaling_target.main["worker"].resource_id

  target_tracking_scaling_policy_configuration {
    target_value       = 50
    scale_out_cooldown = 60
    scale_in_cooldown  = 300

    customized_metric_specification {
      namespace   = "AWS/SQS"
      metric_name = "ApproximateNumberOfMessagesVisible"
      statistic   = "Average"
      dimensions {
        name  = "QueueName"
        value = aws_sqs_queue.orders.name
      }
    }
  }
}
