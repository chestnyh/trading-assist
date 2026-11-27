output "registry_url" {
  description = "Registry host, e.g. 123456789012.dkr.ecr.eu-central-1.amazonaws.com."
  value       = "${data.aws_caller_identity.current.account_id}.dkr.ecr.${data.aws_region.current.region}.amazonaws.com"
}

output "repository_urls" {
  description = "Repository URL per app name."
  value       = { for app, repo in aws_ecr_repository.app : app => repo.repository_url }
}
