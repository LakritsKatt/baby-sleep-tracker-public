resource "google_artifact_registry_repository" "bst" {
  location      = var.region
  repository_id = "bst"
  description   = "Docker images for API & Frontend"
  format        = "DOCKER"
}
