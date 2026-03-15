resource "google_service_account" "sa_api" {
  account_id   = "${local.name_prefix}-api"
  display_name = "API Cloud Run service account"
}

resource "google_service_account" "sa_frontend" {
  account_id   = "${local.name_prefix}-frontend"
  display_name = "Frontend Cloud Run service account"
}

# Allow these SAs to access secrets
resource "google_project_iam_member" "api_secret_accessor" {
  project = var.project_id
  role    = "roles/secretmanager.secretAccessor"
  member  = "serviceAccount:${google_service_account.sa_api.email}"
}

resource "google_project_iam_member" "frontend_secret_accessor" {
  project = var.project_id
  role    = "roles/secretmanager.secretAccessor"
  member  = "serviceAccount:${google_service_account.sa_frontend.email}"
}

# Allow API SA to connect to Cloud SQL
resource "google_project_iam_member" "api_cloudsql_client" {
  project = var.project_id
  role    = "roles/cloudsql.client"
  member  = "serviceAccount:${google_service_account.sa_api.email}"
}
