# Credentials come from the default AWS chain: AWS_PROFILE, env vars, SSO, …
provider "aws" {
  region = var.region

  default_tags {
    tags = {
      Project     = "trading-assist"
      Environment = local.environment
      ManagedBy   = "terraform"
    }
  }
}
