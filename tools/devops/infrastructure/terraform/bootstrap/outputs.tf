output "state_bucket_name" {
  description = "Put this into environments/<env>/backend.hcl."
  value       = aws_s3_bucket.state.bucket
}
