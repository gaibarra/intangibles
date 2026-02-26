#!/usr/bin/env bash
set -euo pipefail

API_BASE_URL="${API_BASE_URL:-http://127.0.0.1:8000/api}"
INSTITUTION_NAME="${1:-}"
ANSWERS_FILE="${2:-}"
VERSION="${3:-v1}"

if [[ -z "${INSTITUTION_NAME}" || -z "${ANSWERS_FILE}" ]]; then
  echo "Uso: $0 <institution_name> <answers_json_file> [version]"
  echo "Ejemplo: $0 \"Institución Real\" ./examples/answers_template.json v1"
  exit 1
fi

if [[ ! -f "${ANSWERS_FILE}" ]]; then
  echo "Error: no existe el archivo de respuestas: ${ANSWERS_FILE}"
  exit 1
fi

TMP_REQUEST_JSON="$(mktemp)"
TMP_ANALYZE_RESP="$(mktemp)"
TMP_SUMMARY_RESP="$(mktemp)"
trap 'rm -f "$TMP_REQUEST_JSON" "$TMP_ANALYZE_RESP" "$TMP_SUMMARY_RESP"' EXIT

python3 - <<'PY' "${INSTITUTION_NAME}" "${VERSION}" "${ANSWERS_FILE}" "${TMP_REQUEST_JSON}"
import json
import sys
from pathlib import Path

institution_name = sys.argv[1]
version = sys.argv[2]
answers_path = Path(sys.argv[3])
out_path = Path(sys.argv[4])

answers_json = json.loads(answers_path.read_text(encoding="utf-8"))
request_body = {
    "institution_name": institution_name,
    "version": version,
    "answers_json": answers_json,
}
out_path.write_text(json.dumps(request_body, ensure_ascii=False), encoding="utf-8")
PY

echo "[1/2] POST ${API_BASE_URL}/intangibles/analyze/"
ANALYZE_CODE=$(curl -sS -o "${TMP_ANALYZE_RESP}" -w "%{http_code}" \
  -X POST "${API_BASE_URL}/intangibles/analyze/" \
  -H "Content-Type: application/json" \
  --data-binary "@${TMP_REQUEST_JSON}")

if [[ "${ANALYZE_CODE}" != "200" ]]; then
  echo "Analyze falló con HTTP ${ANALYZE_CODE}"
  cat "${TMP_ANALYZE_RESP}"
  exit 2
fi

echo "Analyze OK (HTTP ${ANALYZE_CODE})"
python3 -m json.tool "${TMP_ANALYZE_RESP}" || cat "${TMP_ANALYZE_RESP}"

ENCODED_NAME=$(python3 - <<'PY' "${INSTITUTION_NAME}"
import sys
import urllib.parse
print(urllib.parse.quote(sys.argv[1]))
PY
)

echo "[2/2] GET ${API_BASE_URL}/intangibles/summary/?institution_name=${ENCODED_NAME}"
SUMMARY_CODE=$(curl -sS -o "${TMP_SUMMARY_RESP}" -w "%{http_code}" \
  "${API_BASE_URL}/intangibles/summary/?institution_name=${ENCODED_NAME}")

if [[ "${SUMMARY_CODE}" != "200" ]]; then
  echo "Summary falló con HTTP ${SUMMARY_CODE}"
  cat "${TMP_SUMMARY_RESP}"
  exit 3
fi

echo "Summary OK (HTTP ${SUMMARY_CODE})"
python3 -m json.tool "${TMP_SUMMARY_RESP}" || cat "${TMP_SUMMARY_RESP}"

echo "Smoke test backend completado correctamente"
