#!/usr/bin/env bash
# Build and publish the frontend to https://inovx-ops.pages.dev/
set -euo pipefail

# Pinned on purpose: after `wrangler login` switches accounts, wrangler keeps
# using the PREVIOUS account id in its API calls and fails, while `whoami`
# cheerfully reports the new one. Omitting --branch=main deploys to a preview
# URL and leaves the live site on the old build, with no error to say so.
export CLOUDFLARE_ACCOUNT_ID=27bc57e5e6aa38e92394b3029cdddf92

npm run build

npx wrangler pages deploy dist \
  --project-name=inovx-ops \
  --branch=main \
  --commit-dirty=true
