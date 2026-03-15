# Store DATABASE_URL as a complete connection string for FastAPI
resource "google_secret_manager_secret" "database_url" {
  secret_id = "${local.name_prefix}-DATABASE_URL"
  replication {
    auto {}
  }
}

resource "google_secret_manager_secret_version" "database_url_v" {
  secret      = google_secret_manager_secret.database_url.id
  # Cloud Run uses Cloud SQL Proxy with unix socket
  # Use asyncpg driver for async SQLAlchemy (psycopg2 is not async)
  secret_data = "postgresql+asyncpg://${google_sql_user.appuser.name}:${random_password.db_password.result}@/${var.db_name}?host=/cloudsql/${google_sql_database_instance.pg.connection_name}"
}

# SMTP password for password-reset emails
resource "google_secret_manager_secret" "mail_password" {
  secret_id = "${local.name_prefix}-MAIL_PASSWORD"
  replication {
    auto {}
  }
}

resource "google_secret_manager_secret_version" "mail_password_v" {
  secret      = google_secret_manager_secret.mail_password.id
  secret_data = var.mail_password
}

# JWT Secret for authentication
resource "random_password" "jwt_secret" {
  length  = 64
  special = true
}

resource "google_secret_manager_secret" "jwt_secret" {
  secret_id = "${local.name_prefix}-JWT_SECRET"
  replication {
    auto {}
  }
}

resource "google_secret_manager_secret_version" "jwt_secret_v" {
  secret      = google_secret_manager_secret.jwt_secret.id
  secret_data = random_password.jwt_secret.result
}
