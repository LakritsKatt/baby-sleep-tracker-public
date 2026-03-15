resource "google_cloud_run_v2_service" "api" {
  name     = "${local.name_prefix}-api-v2"
  location = var.region
  ingress  = "INGRESS_TRAFFIC_ALL"
  
  deletion_protection = false  # KEEP FALSE while developing
  
  # Disable IAM authentication - allow public access
  invoker_iam_disabled = false

  template {
    service_account = google_service_account.sa_api.email
    
    # Cloud SQL Proxy connection
    annotations = {
      "run.googleapis.com/cloudsql-instances" = google_sql_database_instance.pg.connection_name
    }
    
    containers {
      image = var.api_image

      # Environment configuration
      env {
        name  = "ENVIRONMENT"
        value = "production"
      }
      env {
        name  = "DEBUG"
        value = "false"
      }
      env {
        name  = "TIMEZONE"
        value = var.timezone
      }
      
      # CORS configuration
      env {
        name  = "CORS_ORIGINS"
        value = jsonencode(var.cors_origins)
      }

      # Database configuration via SQLAlchemy URL
      env {
        name = "DATABASE_URL"
        value_source {
          secret_key_ref {
            secret  = google_secret_manager_secret.database_url.id
            version = "latest"
          }
        }
      }

      # JWT Secret for authentication
      env {
        name = "JWT_SECRET"
        value_source {
          secret_key_ref {
            secret  = google_secret_manager_secret.jwt_secret.id
            version = "latest"
          }
        }
      }

      # Email settings for password reset
      env {
        name  = "MAIL_SERVER"
        value = var.mail_server
      }
      env {
        name  = "MAIL_PORT"
        value = tostring(var.mail_port)
      }
      env {
        name  = "MAIL_USERNAME"
        value = var.mail_username
      }
      env {
        name  = "MAIL_FROM"
        value = var.mail_from
      }
      env {
        name  = "MAIL_FROM_NAME"
        value = var.mail_from_name
      }
      env {
        name  = "MAIL_STARTTLS"
        value = tostring(var.mail_starttls)
      }
      env {
        name  = "MAIL_SSL_TLS"
        value = tostring(var.mail_ssl_tls)
      }
      env {
        name  = "FRONTEND_BASE_URL"
        value = var.frontend_base_url
      }
      env {
        name  = "PASSWORD_RESET_EXPIRE_MINUTES"
        value = tostring(var.password_reset_expire_minutes)
      }
      env {
        name = "MAIL_PASSWORD"
        value_source {
          secret_key_ref {
            secret  = google_secret_manager_secret.mail_password.id
            version = "latest"
          }
        }
      }

      # Port 8080 is default; change only if your container differs.
      ports { container_port = 8080 }
    }

    # Note: VPC connector is NOT needed when using Cloud SQL Proxy with unix socket
    # The annotation "run.googleapis.com/cloudsql-instances" handles the connection

    scaling {
      min_instance_count = 0
      max_instance_count = 1
    }

    max_instance_request_concurrency = 40
  }
}

# Allow public access to the API
resource "google_cloud_run_v2_service_iam_member" "api_public" {
  project  = var.project_id
  name     = google_cloud_run_v2_service.api.name
  location = google_cloud_run_v2_service.api.location
  role     = "roles/run.invoker"
  member   = "allUsers"
  
  depends_on = [google_cloud_run_v2_service.api]
}
