############################################
# Optional Serverless VPC Access Connector #
############################################

# Toggle this to true only when you actually need Cloud Run -> VPC private egress
# (e.g. Cloud SQL *private IP only* or calling private RFC1918 services).
variable "enable_serverless_vpc_connector" {
  type    = bool
  default = false
}

# Serverless VPC Access Connector for Cloud Run -> VPC (private IP to Cloud SQL)
resource "google_vpc_access_connector" "svless" {
  count  = var.enable_serverless_vpc_connector ? 1 : 0

  name   = "${local.name_prefix}-vpc-${var.region}"
  region = var.region

  network       = "default" # CHANGE if you use a custom VPC
  ip_cidr_range = "10.8.0.0/28"

  min_instances = 2
  max_instances = 3   # should be enough for now

  machine_type  = "e2-micro"
}

#########################################
# Private Service Access (Cloud SQL etc) #
#########################################

# Allocate a private IP range for Google managed services
resource "google_compute_global_address" "psa_range" {
  name          = "bst-psa-range"
  purpose       = "VPC_PEERING"
  address_type  = "INTERNAL"
  prefix_length = 16
  network       = "default"
}

# Create the private services access connection
resource "google_service_networking_connection" "psa_connection" {
  network                 = "default"
  service                 = "servicenetworking.googleapis.com"
  reserved_peering_ranges = [google_compute_global_address.psa_range.name]
}
