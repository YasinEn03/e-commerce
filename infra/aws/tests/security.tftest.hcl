# Checks the plan without an AWS account: "terraform test"

mock_provider "aws" {
  mock_data "aws_availability_zones" {
    defaults = { names = ["eu-central-1a", "eu-central-1b", "eu-central-1c"] }
  }
  mock_data "aws_iam_policy_document" {
    defaults = { json = "{}" }
  }
}

variables {
  alert_email = "test@example.com"
}

run "only_cloudfront_is_public" {
  command = plan

  assert {
    condition     = aws_lb.main.internal
    error_message = "The load balancer must not have a public address."
  }
  assert {
    condition     = !aws_db_instance.main.publicly_accessible && aws_db_instance.main.storage_encrypted
    error_message = "The database must be private and encrypted."
  }
  assert {
    condition = alltrue([
      for rule in [
        aws_vpc_security_group_ingress_rule.load_balancer_from_cloudfront,
        aws_vpc_security_group_ingress_rule.api_from_load_balancer,
        aws_vpc_security_group_ingress_rule.database_from_api,
      ] : rule.cidr_ipv4 == null && rule.cidr_ipv6 == null
    ])
    error_message = "Nothing may be opened for IP ranges, only for CloudFront and our own services."
  }
  assert {
    condition     = aws_cloudfront_distribution.main.default_cache_behavior[0].viewer_protocol_policy == "https-only"
    error_message = "Tokens must never be sent unencrypted."
  }
}

run "protecting_the_database_keeps_a_last_backup" {
  command = plan

  variables {
    protect_database = true
  }

  assert {
    condition     = aws_db_instance.main.deletion_protection && !aws_db_instance.main.skip_final_snapshot
    error_message = "A protected database must not be deleted without a last backup."
  }
}
