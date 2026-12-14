#!/usr/bin/env bash
#
# Writes the rules the web server applies to a release, as dist/.htaccess.
#
#   scripts/server-rules.sh <build directory>                    # a public release
#   scripts/server-rules.sh <build directory> <accounts file>    # behind a password
#
# Called by .github/workflows/publish.yml, once per publish, so the rules travel
# with the release and a swap can never leave the site without them. They are
# not in public/ because they are only true of a site served from the root of
# its own domain by Apache: the GitHub Pages preview is neither.
#
# Three rules:
#
# 1. Plain HTTP is sent to HTTPS, permanently. Infomaniak terminates TLS in
#    front of Apache and says which scheme the visitor used in
#    X-Forwarded-Proto, so that header is what is tested.
#
# 2. An address that does not exist answers with the site's own 404 page
#    (src/pages/404.astro) rather than the server's.
#
# 3. With an accounts file, everything asks for a password — over HTTPS only.
#    Apache checks the password before it applies the redirect, so asking on
#    both schemes makes a browser send the password in clear and only then be
#    told to move. A request over plain HTTP is therefore let through the
#    password check, and the redirect in rule 1 is all it ever receives: both
#    rules test the same header, so no page is served without one or the other.
#
# Tried on the hosting on 2026-12-14 before being written here; the smoke check
# in publish.yml asserts each of them on every publish.
set -euo pipefail

if [ $# -lt 1 ] || [ $# -gt 2 ]; then
  echo "usage: $0 <build directory> [<accounts file on the server>]" >&2
  exit 64
fi

build="${1%/}"
accounts="${2:-}"

if [ ! -f "${build}/404.html" ]; then
  echo "${build}/404.html does not exist, and the server would be pointed at it." >&2
  echo "Build the site first: the page is src/pages/404.astro." >&2
  exit 66
fi

{
  echo '# Written by scripts/server-rules.sh when the release was published.'
  echo '# Edit the script, not this file: the next release replaces it.'
  echo
  echo 'RewriteEngine On'
  echo 'RewriteCond %{HTTP:X-Forwarded-Proto} !https'
  echo 'RewriteRule ^ https://%{HTTP_HOST}%{REQUEST_URI} [R=301,L]'
  echo
  echo 'ErrorDocument 404 /404.html'

  if [ -n "$accounts" ]; then
    echo
    echo 'AuthType Basic'
    echo 'AuthName "UGAB Suisse - preproduction"'
    echo "AuthUserFile ${accounts}"
    echo '<RequireAny>'
    echo "  Require expr \"%{HTTP:X-Forwarded-Proto} != 'https'\""
    echo '  Require valid-user'
    echo '</RequireAny>'
  fi
} > "${build}/.htaccess"
