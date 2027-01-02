#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
LOCK="$ROOT/contracts/sources.lock.json"
[[ -f "$LOCK" ]] || { echo "::error::Missing canonical source lock: $LOCK" >&2; exit 1; }

while IFS=$'\t' read -r key full_name sha checkout_path; do
  [[ -n "$key" && -n "$full_name" && -n "$sha" && -n "$checkout_path" ]] || {
    echo "::error::Malformed source-lock row for $key" >&2
    exit 1
  }
  [[ "$sha" =~ ^[0-9a-f]{40}$ ]] || {
    echo "::error::$key does not have a full immutable SHA" >&2
    exit 1
  }

  target="$ROOT/$checkout_path"
  mkdir -p "$(dirname "$target")"
  if [[ ! -d "$target/.git" ]]; then
    git init "$target"
  fi
  git -C "$target" remote remove origin >/dev/null 2>&1 || true
  git -C "$target" remote add origin "https://github.com/$full_name.git"
  git -C "$target" reset --hard >/dev/null 2>&1 || true
  git -C "$target" clean -fd >/dev/null 2>&1 || true
  git -C "$target" fetch --filter=blob:none --depth=1 origin "$sha"
  git -C "$target" sparse-checkout init --no-cone
  mapfile -t source_paths < <(node -e '
    const lock = require(process.argv[1]);
    const key = process.argv[2];
    const entry = lock.repositories[key];
    if (!entry || !Array.isArray(entry.sourcePaths) || entry.sourcePaths.length === 0) {
      throw new Error(key + ": sourcePaths must be a non-empty array");
    }
    for (const path of entry.sourcePaths) console.log(path);
  ' "$LOCK" "$key")
  git -C "$target" sparse-checkout set --no-cone "${source_paths[@]}"
  git -C "$target" checkout --detach FETCH_HEAD

  actual="$(git -C "$target" rev-parse HEAD)"
  [[ "$actual" == "$sha" ]] || {
    echo "::error::$key checkout mismatch: expected $sha, got $actual" >&2
    exit 1
  }
  for source_path in "${source_paths[@]}"; do
    [[ -e "$target/$source_path" ]] || {
      echo "::error::$key pinned source path is missing: $source_path" >&2
      exit 1
    }
  done
  echo "$key: verified $full_name@$sha (${#source_paths[@]} required paths)"
done < <(node -e '
  const lock = require(process.argv[1]);
  for (const [key, entry] of Object.entries(lock.repositories)) {
    console.log([key, entry.fullName, entry.ref, entry.checkoutPath].join("\t"));
  }
' "$LOCK")
