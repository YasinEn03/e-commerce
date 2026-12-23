variable "region" {
  type    = string
  default = "eu-central-1"
}

variable "name" {
  description = "Prefix for the names of all resources."
  type        = string
  default     = "e-commerce"
}

variable "backup_days" {
  description = "How long database backups are kept. AWS free plans may only allow 1."
  type        = number
  default     = 7
}

variable "protect_database" {
  description = "Blocks deleting the database and takes a last backup. Turn on once the data matters."
  type        = bool
  default     = false
}
