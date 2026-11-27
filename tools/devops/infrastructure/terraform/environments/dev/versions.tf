terraform {
  required_version = ">= 1.10"

  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "~> 6.0"
    }
  }

  # Settings are in backend.hcl: terraform init -backend-config=backend.hcl
  backend "s3" {}
}
