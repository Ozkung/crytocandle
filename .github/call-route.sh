#!/bin/bash
# Usage: call-route.sh <path-and-query>   (needs APP_URL and CRON_SECRET)
# Prints the JSON response; on failure prints status + body so the cause is visible.
set -uo pipefail
url="${APP_URL%/}$1"
secret="$(printf '%s' "$CRON_SECRET" | tr -d '[:space:]')"

for attempt in 1 2 3 4; do
  body=$(curl -sS --max-time 90 -o - -w '\n%{http_code}' -H "Authorization: Bearer $secret" "$url")
  code="${body##*$'\n'}"; body="${body%$'\n'*}"
  if [ "$code" = "200" ]; then printf '%s\n' "$body"; exit 0; fi

  echo "::warning::HTTP $code from $url (attempt $attempt)" >&2
  printf '%s\n' "$body" | head -c 500 >&2; echo >&2
  case "$code" in
    401|403)
      if printf '%s' "$body" | grep -qi '<html\|vercel authentication\|sso'; then
        echo "::error::Blocked by Vercel Deployment Protection, not by the app. Disable it for production or add a Protection Bypass for Automation." >&2
      else
        echo "::error::The app rejected CRON_SECRET. Check it is identical on GitHub and Vercel (Production) and that you redeployed after setting it." >&2
      fi
      exit 1 ;;
  esac
  sleep 15
done
exit 1
