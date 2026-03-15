#!/usr/bin/env bash
set -euo pipefail

PROJECT="baby-sleep-tracker-477616"
REGION="europe-west2"
AR_BASE="${REGION}-docker.pkg.dev/${PROJECT}/bst"

TAG="$(git rev-parse --short HEAD)"
echo "Deploy tag: ${TAG}"

echo "== Authenticate with Artifact Registry =="
gcloud auth configure-docker "${REGION}-docker.pkg.dev" --quiet

echo "== Build & push backend =="
docker build -t "${AR_BASE}/api:${TAG}" backend
docker tag "${AR_BASE}/api:${TAG}" "${AR_BASE}/api:latest"
docker push "${AR_BASE}/api:${TAG}"
docker push "${AR_BASE}/api:latest"

echo "== Build & push frontend =="
docker build -t "${AR_BASE}/web:${TAG}" frontend
docker tag "${AR_BASE}/web:${TAG}" "${AR_BASE}/web:latest"
docker push "${AR_BASE}/web:${TAG}"
docker push "${AR_BASE}/web:latest"

echo "== Update Terraform tfvars =="
TFVARS="infra/terraform.tfvars"

# Use git commit SHA for versioning to force Cloud Run to pull new images
sed -i "s#^api_image *=.*#api_image = \"${AR_BASE}/api:${TAG}\"#" "${TFVARS}"
sed -i "s#^frontend_image *=.*#frontend_image = \"${AR_BASE}/web:${TAG}\"#" "${TFVARS}"

echo "== Terraform apply =="
cd infra
terraform apply -auto-approve

echo "Done. Services should now be running ${TAG}."
echo ""
echo "Frontend URL: $(terraform output -raw frontend_url)"
echo "Backend URL:  $(terraform output -raw api_url)"
