output "url" {
  description = "Public address of the API."
  value       = "https://${aws_cloudfront_distribution.main.domain_name}"
}

output "user_pool_id" {
  value = aws_cognito_user_pool.main.id
}

output "user_pool_client_id" {
  value = aws_cognito_user_pool_client.api.id
}
