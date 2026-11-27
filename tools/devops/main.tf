resource "aws_s3_bucket" "learning" {
  bucket = "terraform-learning-chestnykh-oleksii"

  tags = {
    Name        = "Terraform Learning"
    Environment = "Development"
    ManagedBy   = "Terraform"
    "Manual Change" = "true"
  }
}

resource "aws_s3_bucket_public_access_block" "learning" {
  bucket = aws_s3_bucket.learning.id

  block_public_acls       = true
  block_public_policy     = true
  ignore_public_acls      = true
  restrict_public_buckets = true
}