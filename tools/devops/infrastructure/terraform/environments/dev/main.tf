locals {
  environment = "dev"

  # Elements come from the same config the deploy tool uses, so they're listed once.
  config             = jsondecode(file("${path.module}/../../../../config/${local.environment}.json"))
  container_services = [for element in local.config.elements : element.name if element.kind == "container-service"]
  static_sites       = [for element in local.config.elements : element.name if element.kind == "static-site"]
}

module "ecr" {
  source = "../../modules/ecr"

  name_prefix = "trading-assist/${local.environment}"
  app_names   = local.container_services
}

module "static_site" {
  source   = "../../modules/static-site"
  for_each = toset(local.static_sites)

  name = "trading-assist-${local.environment}-${each.key}"
}
