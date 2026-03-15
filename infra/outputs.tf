output "api_url" {
  value = google_cloud_run_v2_service.api.uri
}

output "frontend_url" {
  value = google_cloud_run_v2_service.frontend.uri
}

output "cloudsql_connection_name" {
  value = google_sql_database_instance.pg.connection_name
}

output "artifact_registry_repo" {
  value = google_artifact_registry_repository.bst.name
}
