#!/usr/bin/env bash
# Gera o build e publica a pasta dist/ na branch gh-pages (GitHub Pages).
set -euo pipefail
npm run build
touch dist/.nojekyll
cd dist
git init -q -b gh-pages
git add -A
git commit -q -m "Deploy $(date -u +%Y-%m-%dT%H:%MZ)"
git push -f "$(git -C .. remote get-url origin)" gh-pages
rm -rf .git
