#!/bin/sh
set -eu
: "${REDIS_PASSWORD:?REDIS_PASSWORD is required}"
if [ "${#REDIS_PASSWORD}" -lt 32 ]; then
  echo "REDIS_PASSWORD must contain at least 32 characters" >&2
  exit 1
fi
# Hash before writing ACL syntax, avoiding password escaping and process arguments.
password_hash=$(printf '%s' "$REDIS_PASSWORD" | sha256sum | cut -d ' ' -f 1)
umask 077
printf 'user default off
user learnops on #%s ~gh_token:* ~oauth_state:* -@all +ping +get +set +del +getdel +client|setinfo +client|setname
' "$password_hash" > /tmp/learnops-users.acl
chown redis:redis /tmp/learnops-users.acl
unset REDIS_PASSWORD
exec /usr/local/bin/docker-entrypoint.sh redis-server \
  --aclfile /tmp/learnops-users.acl --maxmemory 256mb \
  --maxmemory-policy allkeys-lru --save "" --appendonly no
