#!/bin/sh
# Run against a disposable CI/local Compose stack, after services are healthy.
set -eu
for service in postgres redis; do
  container=$(docker compose ps -q "$service")
  [ -n "$container" ] || { echo "$service is not running" >&2; exit 1; }
  # Inspect actual host bindings: exposed container ports alone are not public.
  # Compose's `port` output varies by version for ports without a binding.
  published=$(docker inspect --format '{{range $port, $bindings := .NetworkSettings.Ports}}{{range $bindings}}{{println .HostIp .HostPort}}{{end}}{{end}}' "$container")
  [ -z "$published" ] || { echo "$service unexpectedly publishes a host port" >&2; exit 1; }
done
docker compose exec -T redis sh -eu -c '
  anonymous=$(redis-cli ping 2>&1)
  case "$anonymous" in *NOAUTH*) ;; *) echo "Anonymous access was not rejected" >&2; exit 1;; esac
  export REDISCLI_AUTH="$REDIS_PASSWORD"
  [ "$(redis-cli --user learnops ping)" = PONG ]
  forbidden=$(redis-cli --user learnops CONFIG GET dir 2>&1)
  case "$forbidden" in *NOPERM*) ;; *) echo "Admin command was not rejected" >&2; exit 1;; esac
  forbidden=$(redis-cli --user learnops GET unrelated:key 2>&1)
  case "$forbidden" in *NOPERM*) ;; *) echo "Unrelated namespace was not rejected" >&2; exit 1;; esac
  key="oauth_state:acl-test-$$"
  [ "$(redis-cli --user learnops SET "$key" test-value EX 30)" = OK ]
  [ "$(redis-cli --user learnops GETDEL "$key")" = test-value ]
  [ -z "$(redis-cli --user learnops GET "$key")" ]
'
echo 'Private ports, Redis authentication, ACL restrictions and GETDEL checks passed.'
