# Random password so we don't hardcode secrets in TF
resource "random_password" "db_password" {
  length  = 24
  special = true
}

resource "google_sql_database_instance" "pg" {
  name             = "${local.name_prefix}-pg"
  region           = var.region
  database_version = "POSTGRES_15"

  depends_on = [
    google_service_networking_connection.psa_connection
  ]

  settings {
    tier                        = var.sql_tier
    availability_type           = "ZONAL"
    deletion_protection_enabled = true

    ip_configuration {
      ipv4_enabled    = true # enabling public ip for testing
      private_network = "projects/${var.project_id}/global/networks/default" # CHANGE if custom VPC
    }

    backup_configuration {
      enabled                        = true
      point_in_time_recovery_enabled = true
    }

    # Optional: performance/compat flags later
    # database_flags { name = "max_connections" value = "100" }
  }
}

resource "google_sql_database" "appdb" {
  name     = var.db_name
  instance = google_sql_database_instance.pg.name
}

resource "google_sql_user" "appuser" {
  name     = "appuser"
  instance = google_sql_database_instance.pg.name
  password = random_password.db_password.result
}
