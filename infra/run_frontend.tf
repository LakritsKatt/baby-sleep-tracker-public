resource "google_cloud_run_v2_service" "frontend" {
  name     = "${local.name_prefix}-frontend"
  location = var.region
  ingress  = "INGRESS_TRAFFIC_ALL"
  
  deletion_protection = false  # KEEP FALSE while developing
  
  # Disable IAM authentication - allow public access
  invoker_iam_disabled = false

  template {
    service_account = google_service_account.sa_frontend.email
    containers {
      image = var.frontend_image
      ports { container_port = 8080 }
      # typical SPA needs no secrets; add if you need runtime config
    }
    scaling {
      min_instance_count = 0
      max_instance_count = 1
    }

    max_instance_request_concurrency = 40
  }
}

# Allow public access to the frontend
resource "google_cloud_run_v2_service_iam_member" "frontend_public" {
  project  = var.project_id
  name     = google_cloud_run_v2_service.frontend.name
  location = google_cloud_run_v2_service.frontend.location
  role     = "roles/run.invoker"
  member   = "allUsers"
  
  depends_on = [google_cloud_run_v2_service.frontend]
}
