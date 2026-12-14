#!/bin/sh
set -eu

CERT_MANAGER_VERSION="${CERT_MANAGER_VERSION:-v1.21.3}"
MANIFEST_URL="https://github.com/cert-manager/cert-manager/releases/download/${CERT_MANAGER_VERSION}/cert-manager.yaml"

if ! command -v kubectl >/dev/null 2>&1; then
    echo "kubectl is required" >&2
    exit 1
fi

echo "Installing cert-manager ${CERT_MANAGER_VERSION}..."
kubectl apply -f "${MANIFEST_URL}"

for deployment in cert-manager cert-manager-cainjector cert-manager-webhook; do
    kubectl -n cert-manager rollout status "deployment/${deployment}" --timeout=180s
done

echo "cert-manager is ready. Apply 05-letsencrypt-issuer.yaml and 04-project-ingress.acme.yaml after setting the issuer email and domain."
