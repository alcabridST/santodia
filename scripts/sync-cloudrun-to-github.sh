#!/usr/bin/env bash
set -euo pipefail

PROJECT_ID="${PROJECT_ID:-gen-lang-client-0465419458}"
REGION="${REGION:-us-east1}"
SERVICE_NAME="${SERVICE_NAME:-santodia}"
BRANCH="${BRANCH:-main}"
REPO_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"

DRY_RUN=0
NO_PUSH=0

for arg in "$@"; do
  case "$arg" in
    --dry-run)
      DRY_RUN=1
      ;;
    --no-push)
      NO_PUSH=1
      ;;
    -h|--help)
      echo "Uso: $0 [--dry-run] [--no-push]"
      exit 0
      ;;
    *)
      echo "Argumento inválido: $arg" >&2
      echo "Uso: $0 [--dry-run] [--no-push]" >&2
      exit 2
      ;;
  esac
done

BILLING_ARGS=()
if [ -n "${CLOUDSDK_AUTH_ACCESS_TOKEN:-}${CLOUDSDK_AUTH_ACCESS_TOKEN_FILE:-}" ]; then
  BILLING_ARGS=(--billing-project="${PROJECT_ID}")
fi

if [ "${DRY_RUN}" -eq 0 ]; then
  if [ -n "$(git -C "${REPO_DIR}" status --porcelain)" ]; then
    echo "ERRO: O repositório em ${REPO_DIR} possui alterações locais não commitadas. Abortando." >&2
    git -C "${REPO_DIR}" status --short >&2
    exit 1
  fi
  git -C "${REPO_DIR}" pull --ff-only origin "${BRANCH}"
fi

SERVICE_JSON="$(gcloud run services describe "${SERVICE_NAME}" \
  --project="${PROJECT_ID}" "${BILLING_ARGS[@]}" \
  --region="${REGION}" \
  --format="json(status.latestReadyRevisionName,spec.template.metadata.annotations)" \
  --quiet)"

PARSED_INFO="$(python3 - "${SERVICE_JSON}" <<'PY'
import json, sys

data = json.loads(sys.argv[1])
revision = (data.get("status") or {}).get("latestReadyRevisionName") or ""
annotations = ((data.get("spec") or {}).get("template") or {}).get("metadata", {}).get("annotations") or {}
raw_sources = annotations.get("run.googleapis.com/sources") or "{}"
sources_map = json.loads(raw_sources)
source_uri = ""
for val in sources_map.values():
    if isinstance(val, str) and val.startswith("gs://"):
        source_uri = val.split("#", 1)[0]
        break

if not revision or not source_uri:
    raise SystemExit(f"Não foi possível obter revisão/source URI do Cloud Run (revision={revision!r}, source_uri={source_uri!r}).")

print(revision)
print(source_uri)
PY
)"

REVISION="$(echo "${PARSED_INFO}" | sed -n '1p')"
SOURCE_URI="$(echo "${PARSED_INFO}" | sed -n '2p')"

TMP_DIR="$(mktemp -d)"
trap 'rm -rf "${TMP_DIR}"' EXIT

mkdir -p "${TMP_DIR}/src"
gcloud storage cp "${SOURCE_URI}" "${TMP_DIR}/source.tar.gz" \
  --project="${PROJECT_ID}" "${BILLING_ARGS[@]}" --quiet
tar -xzf "${TMP_DIR}/source.tar.gz" -C "${TMP_DIR}/src"

SYNC_OUT="$(python3 - "${TMP_DIR}/src" "${REPO_DIR}" "${DRY_RUN}" <<'PY'
import hashlib, os, shutil, sys

src_root, dst_root, dry_flag = sys.argv[1], sys.argv[2], sys.argv[3] == "1"

EXCLUDED_DIRS = {".git", ".github", "node_modules", "scripts", "tests", "coverage", ".cache", ".turbo"}
EXCLUDED_FILES = {".gitignore", ".gcloudignore", ".DS_Store", "package-lock.json"}

def is_excluded_file(name):
    if name in EXCLUDED_FILES:
        return True
    if name == ".env" or name.startswith(".env."):
        return True
    if name.startswith("gha-creds-") and name.endswith(".json"):
        return True
    if name.endswith((".log", ".map", ".tsbuildinfo")):
        return True
    return False

def sha256(path):
    h = hashlib.sha256()
    with open(path, "rb") as f:
        for chunk in iter(lambda: f.read(65536), b""):
            h.update(chunk)
    return h.hexdigest()

changed = []
for dirpath, dirnames, filenames in os.walk(src_root):
    dirnames[:] = sorted(d for d in dirnames if d not in EXCLUDED_DIRS)
    for fname in sorted(filenames):
        if is_excluded_file(fname):
            continue
        src_path = os.path.join(dirpath, fname)
        if not os.path.isfile(src_path):
            continue
        rel = os.path.relpath(src_path, src_root)
        dst_path = os.path.join(dst_root, rel)
        if os.path.isfile(dst_path) and sha256(src_path) == sha256(dst_path):
            continue
        action = "M" if os.path.exists(dst_path) else "A"
        changed.append((action, rel))
        if not dry_flag:
            os.makedirs(os.path.dirname(dst_path), exist_ok=True)
            shutil.copy2(src_path, dst_path)

if not changed:
    print("NO_CHANGES")
else:
    for action, rel in changed:
        print(f"{action} {rel}")
PY
)"

if [ "${SYNC_OUT}" = "NO_CHANGES" ]; then
  echo "Sem alterações entre Cloud Run (${REVISION}) e GitHub (${BRANCH})."
  exit 0
fi

if [ "${DRY_RUN}" -eq 1 ]; then
  echo "[dry-run] Diferenças encontradas em relação ao Cloud Run (${REVISION}):"
  echo "${SYNC_OUT}"
  exit 0
fi

for js_file in "server.js" "lib/catalog.js" "lib/sheetsMirror.js"; do
  if [ -f "${REPO_DIR}/${js_file}" ]; then
    node --check "${REPO_DIR}/${js_file}"
  fi
done

STATUS_OUT="$(git -C "${REPO_DIR}" status --porcelain)"
if [ -z "${STATUS_OUT}" ]; then
  echo "Sem alterações entre Cloud Run (${REVISION}) e GitHub (${BRANCH})."
  exit 0
fi

if echo "${STATUS_OUT}" | grep -E '(^|[[:space:]/])(\.env($|\.)|node_modules(/|$)|gha-creds-.*\.json$)' >/dev/null; then
  echo "ERRO DE SEGURANÇA: Arquivo sensível (.env/node_modules/gha-creds) detectado no status do git. Abortando." >&2
  echo "${STATUS_OUT}" >&2
  exit 1
fi

if [ -z "$(git -C "${REPO_DIR}" config user.name || true)" ]; then
  git -C "${REPO_DIR}" config user.name "alcabridST"
fi
if [ -z "$(git -C "${REPO_DIR}" config user.email || true)" ]; then
  git -C "${REPO_DIR}" config user.email "alessandro.alcarde@gmail.com"
fi

git -C "${REPO_DIR}" add -A
git -C "${REPO_DIR}" commit -m "chore(sync): sincroniza revisão ${REVISION} do Cloud Run [skip ci]"
COMMIT_SHA="$(git -C "${REPO_DIR}" rev-parse --short HEAD)"

if [ "${NO_PUSH}" -eq 0 ]; then
  git -C "${REPO_DIR}" push origin "${BRANCH}"
fi

echo "Sincronização concluída! Revisão: ${REVISION} | Commit: ${COMMIT_SHA}"
echo "Arquivos alterados:"
echo "${SYNC_OUT}"
