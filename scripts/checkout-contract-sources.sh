#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
LOCK="$ROOT/contracts/sources.lock.json"
mkdir -p "$ROOT/source-repos"

rows="$(node -e '
  const lock=require(process.argv[1]);
  for (const [key, repo] of Object.entries(lock.repositories)) {
    if (!/^[0-9a-f]{40}$/.test(repo.ref || "")) throw new Error(key + ": ref must be a full commit SHA");
    if (!repo.fullName || !repo.checkoutPath || !Array.isArray(repo.sourcePaths)) throw new Error(key + ": incomplete source lock row");
    const dirs=[...new Set(repo.sourcePaths.filter(p=>p.includes("/")).map(p=>p.split("/")[0]))];
    console.log([key,repo.fullName,repo.ref,repo.checkoutPath,dirs.join(" "),repo.sourcePaths.join(" ")].join("\t"));
  }
' "$LOCK")"

if [[ -z "$rows" ]]; then
  echo "::error::No six-repository source pins were produced." >&2
  exit 1
fi

while IFS=$'\t' read -r key full_name sha checkout_path sparse_dirs source_paths; do
  target="$ROOT/$checkout_path"
  mkdir -p "$(dirname "$target")"
  if [[ ! -d "$target/.git" ]]; then
    git init "$target"
    git -C "$target" remote add origin "https://github.com/$full_name.git"
  fi

  git -C "$target" merge --abort >/dev/null 2>&1 || true
  git -C "$target" reset --hard >/dev/null 2>&1 || true
  git -C "$target" clean -fd >/dev/null 2>&1 || true
  git -C "$target" fetch --filter=blob:none --depth=1 origin "$sha"
  git -C "$target" sparse-checkout init --cone
  if [[ -n "$sparse_dirs" ]]; then
    read -r -a directories <<< "$sparse_dirs"
    git -C "$target" sparse-checkout set "${directories[@]}"
  fi
  git -C "$target" checkout --detach FETCH_HEAD

  actual="$(git -C "$target" rev-parse HEAD)"
  if [[ "$actual" != "$sha" ]]; then
    echo "::error::$key checkout $actual does not match immutable pin $sha" >&2
    exit 1
  fi

  read -r -a source_files <<< "$source_paths"
  for source_file in "${source_files[@]}"; do
    if [[ ! -f "$target/$source_file" && ! -d "$target/$source_file" ]]; then
      echo "::error::$key pinned source path missing: $source_file" >&2
      exit 1
    fi
  done
  echo "$key: checked out $full_name@$sha"
done <<< "$rows"
