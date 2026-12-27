#!/usr/bin/env bash
set -e

SERVICE_NAME="accessiq"
REGION="asia-south1" # Mumbai, India (Lowest latency & GovTech data compliance)
# Google Cloud project for AccessIQ. It must be given explicitly: the active gcloud project is
# never used, because on a shared machine it may belong to a different product.
#   PROJECT_ID=<your-accessiq-project> ./deploy-cloudrun.sh
if [ -z "${PROJECT_ID}" ]; then
  echo "❌ Set PROJECT_ID to the AccessIQ Google Cloud project, e.g. PROJECT_ID=<your-accessiq-project> ./deploy-cloudrun.sh" >&2
  exit 1
fi
case "$(printf '%s' "${PROJECT_ID}" | tr '[:upper:]' '[:lower:]')" in
  *trisphere*)
    echo "❌ ${PROJECT_ID} is not an AccessIQ project. AccessIQ must not be deployed into TriSphere." >&2
    exit 1
    ;;
esac

# Auth secrets are required (the server refuses to start without them). Export them before running:
#   export AUTH_PASSWORD_HASH="$(npm run hash-password -w server --silent)"
#   export AUTH_SECRET="$(openssl rand -hex 32)"
if [ -z "${AUTH_PASSWORD_HASH}" ] || [ -z "${AUTH_SECRET}" ]; then
  echo "❌ AUTH_PASSWORD_HASH and AUTH_SECRET must be set in the environment before deploying." >&2
  exit 1
fi

echo "========================================================"
echo "🚀 Deploying AccessIQ to Google Cloud Run"
echo "========================================================"
echo "Project ID  : ${PROJECT_ID}"
echo "Service Name: ${SERVICE_NAME}"
echo "Region      : ${REGION}"
echo "========================================================"

# 1. Enable required Google Cloud APIs if not already enabled
echo "Enabling Cloud Run and Cloud Build APIs..."
gcloud services enable run.googleapis.com cloudbuild.googleapis.com artifactregistry.googleapis.com --project="${PROJECT_ID}"

# 2. Deploy from source code (Google Cloud Build will package the Dockerfile)
echo "Deploying container image to Cloud Run..."
gcloud run deploy "${SERVICE_NAME}" \
  --source . \
  --project="${PROJECT_ID}" \
  --region="${REGION}" \
  --platform managed \
  --allow-unauthenticated \
  --memory 2Gi \
  --cpu 1 \
  --timeout 300 \
  --set-env-vars DATABASE_URL="file:/app/data/accessiq.db",AUTH_PASSWORD_HASH="${AUTH_PASSWORD_HASH}",AUTH_SECRET="${AUTH_SECRET}" \
  --min-instances 0 \
  --max-instances 5

echo ""
echo "========================================================"
echo "✅ AccessIQ successfully deployed to Google Cloud Run!"
echo "========================================================"
gcloud run services describe "${SERVICE_NAME}" --project="${PROJECT_ID}" --region="${REGION}" --format="value(status.url)"
