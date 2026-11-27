variable "name_prefix" {
  description = "Prefix of every repository name, e.g. trading-assist/dev."
  type        = string
}

variable "app_names" {
  description = "Container services that get a repository."
  type        = list(string)
}

variable "images_to_keep" {
  description = "How many images each repository keeps."
  type        = number
  default     = 20
}
