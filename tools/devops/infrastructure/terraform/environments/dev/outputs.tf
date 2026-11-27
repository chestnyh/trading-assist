# These names are the contract read by the deploy tool
# (src/adapters/provisioning/terraform). Rename them only together.

output "registry_url" {
  description = "Registry host container images are pushed to."
  value       = module.ecr.registry_url
}

output "repositories" {
  description = "Repository URL per container-service element."
  value       = module.ecr.repository_urls
}

output "static_sites" {
  description = "Hosting per static-site element."
  value = {
    for name, site in module.static_site : name => {
      bucket          = site.bucket
      distribution_id = site.distribution_id
      url             = site.url
    }
  }
}
