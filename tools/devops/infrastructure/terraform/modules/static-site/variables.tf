variable "name" {
  description = "Name of the site, used for the bucket prefix and the distribution comment."
  type        = string
}

variable "price_class" {
  description = "CloudFront price class; PriceClass_100 serves from North America and Europe only."
  type        = string
  default     = "PriceClass_100"
}
