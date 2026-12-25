#!/bin/sh
set -eu

export DOMAIN_NAME="${DOMAIN_NAME:-_}"
CERT_FILE="/etc/letsencrypt/live/${DOMAIN_NAME}/fullchain.pem"

if [ "${DOMAIN_NAME}" != "_" ] && [ -f "${CERT_FILE}" ]; then
  echo "TLS certificate found for ${DOMAIN_NAME}; rendering HTTPS Nginx config."
  TEMPLATE="/etc/nginx/templates/ssl.conf.template"
else
  echo "No TLS certificate found for ${DOMAIN_NAME}; rendering HTTP bootstrap config."
  TEMPLATE="/etc/nginx/templates/http.conf.template"
fi

envsubst '${DOMAIN_NAME}' < "${TEMPLATE}" > /etc/nginx/conf.d/default.conf

(
  while :; do
    sleep 6h
    if [ "${DOMAIN_NAME}" != "_" ] && [ -f "${CERT_FILE}" ]; then
      envsubst '${DOMAIN_NAME}' < /etc/nginx/templates/ssl.conf.template > /etc/nginx/conf.d/default.conf
    fi
    nginx -s reload >/dev/null 2>&1 || true
  done
) &

exec nginx -g 'daemon off;'
