output "bucket" {
  description = "Bucket the deployer uploads releases to."
  value       = aws_s3_bucket.site.bucket
}

output "distribution_id" {
  description = "CloudFront distribution whose cache is cleared on each run."
  value       = aws_cloudfront_distribution.site.id
}

output "url" {
  description = "Public URL of the site."
  value       = "https://${aws_cloudfront_distribution.site.domain_name}"
}
