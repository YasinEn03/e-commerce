# Orders wait here until the worker processes them.
resource "aws_sqs_queue" "orders" {
  name = "${var.name}-orders"
  # The time to process a message before it is handed out again.
  visibility_timeout_seconds = 60
  receive_wait_time_seconds  = 20

  redrive_policy = jsonencode({
    deadLetterTargetArn = aws_sqs_queue.failed_orders.arn
    maxReceiveCount     = 5
  })
}

# Messages that failed five times, so somebody can look at them.
resource "aws_sqs_queue" "failed_orders" {
  name                      = "${var.name}-orders-failed"
  message_retention_seconds = 14 * 24 * 60 * 60
}
