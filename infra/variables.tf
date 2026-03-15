variable "project_id" {
  type        = string
  description = "GCP project id"
}

variable "region" {
  type        = string
  description = "Default region for regional resources"
  default     = "europe-west2" # London
}

variable "sql_tier" {
  type        = string
  description = "Cloud SQL machine tier"
  default     = "db-f1-micro"  # cheap starter
}

variable "db_name" {
  type        = string
  default     = "appdb"
}

variable "api_image" {
  type        = string
  description = "Deployed API image (Artifact Registry URL with tag)"
  default     = "" # e.g. "europe-west2-docker.pkg.dev/PROJECT/bst/api:latest"
}

variable "frontend_image" {
  type        = string
  description = "Deployed Frontend image (Artifact Registry URL with tag)"
  default     = ""
}

variable "cors_origins" {
  type = list(string)
}

variable "timezone" {
  type        = string
  description = "Application timezone"
  default     = "UTC"
}

variable "mail_server" {
  type    = string
  default = "smtp.gmail.com"
}

variable "mail_port" {
  type    = number
  default = 587
}

variable "mail_username" {
  type    = string
  default = ""
}

variable "mail_from" {
  type    = string
  default = ""
}

variable "mail_from_name" {
  type    = string
  default = "Baby Sleep Tracker"
}

variable "mail_starttls" {
  type    = bool
  default = true
}

variable "mail_ssl_tls" {
  type    = bool
  default = false
}

variable "mail_password" {
  type      = string
  sensitive = true
  default   = ""
}

variable "frontend_base_url" {
  type    = string
  default = ""
}

variable "password_reset_expire_minutes" {
  type    = number
  default = 60
}
