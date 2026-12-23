# Run once per AWS account, before anything that costs money:
# a budget alert, and the bucket in which Terraform remembers what it created.

terraform {
  required_version = ">= 1.11"
  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "~> 6.75"
    }
  }
}

variable "region" {
  type    = string
  default = "eu-central-1"
}

variable "alert_email" {
  description = "Receives the budget alerts."
  type        = string
}

variable "monthly_budget_usd" {
  type    = number
  default = 20
}

provider "aws" {
  region = var.region
}

data "aws_caller_identity" "current" {}

# An alert only informs you. It does not stop anything.
resource "aws_budgets_budget" "monthly" {
  name         = "monthly"
  budget_type  = "COST"
  limit_amount = tostring(var.monthly_budget_usd)
  limit_unit   = "USD"
  time_unit    = "MONTHLY"

  dynamic "notification" {
    for_each = {
      half     = { type = "ACTUAL", threshold = 50 }
      full     = { type = "ACTUAL", threshold = 100 }
      forecast = { type = "FORECASTED", threshold = 100 }
    }
    content {
      notification_type          = notification.value.type
      threshold                  = notification.value.threshold
      threshold_type             = "PERCENTAGE"
      comparison_operator        = "GREATER_THAN"
      subscriber_email_addresses = [var.alert_email]
    }
  }
}

resource "aws_s3_bucket" "state" {
  # Bucket names are unique worldwide, so the account number is part of it.
  bucket = "e-commerce-terraform-${data.aws_caller_identity.current.account_id}"
}

# Keeps old versions, in case the state gets damaged.
resource "aws_s3_bucket_versioning" "state" {
  bucket = aws_s3_bucket.state.id
  versioning_configuration {
    status = "Enabled"
  }
}

resource "aws_s3_bucket_public_access_block" "state" {
  bucket                  = aws_s3_bucket.state.id
  block_public_acls       = true
  block_public_policy     = true
  ignore_public_acls      = true
  restrict_public_buckets = true
}

output "state_bucket" {
  value = aws_s3_bucket.state.id
}
