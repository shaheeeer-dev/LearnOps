# Database, Redis and OAuth token security

## Compose isolation

PostgreSQL and Redis have no host port mappings. They join only `data-network`, marked `internal: true`; only the backend bridges that network to the application network. The frontend cannot directly join the data network. Host/Docker administrators still have access: this is not protection against host compromise.

Compose requires independent `POSTGRES_PASSWORD`, `REDIS_PASSWORD`, and `OAUTH_TOKEN_ENCRYPTION_KEY` values. Generate each with `openssl rand -hex 32`; keep them in an untracked restricted `.env` or your deployment secret store. There are no database/cache password fallbacks. Redis requires at least 32 password characters. The backend uses separate PostgreSQL and Redis password fields rather than interpolating credentials into URLs.

Redis disables the default user. The `learnops` ACL user can use only GET, SET, DEL, GETDEL, PING and client naming/metadata commands, and only the `gh_token:*` and `oauth_state:*` key namespaces. ACL files contain a password hash, not plaintext, and are generated on container start. Redis persistence is disabled. The authenticated health check validates this user's access.

## Token encryption

The backend requires `OAUTH_TOKEN_ENCRYPTION_KEY` at startup: exactly 32 random bytes encoded as 64 hex characters. Keep it separate from Redis and from `JWT_SECRET`; all backend instances must share it.

GitHub token values are encrypted with AES-256-GCM, a fresh random nonce per write, and the Redis key as authenticated additional data. This detects tampering and prevents ciphertext from being reassigned to another account. The existing eight-hour expiration is preserved. The key is never sent to Redis. OAuth state records remain short-lived non-token JSON records.

Old plaintext, malformed ciphertext, tampered values, and values encrypted with another key are not accepted. Users must sign in with GitHub again to replace them. Existing plaintext entries expire within their original eight-hour TTL; remove them during migration if immediate removal is required. Do not flush Redis indiscriminately, because that would also invalidate ongoing OAuth flows.

Changing the encryption key invalidates previously stored GitHub tokens. Coordinate changes across every backend instance and ask users to sign in again. This protects cache values from Redis-only exposure; a compromised backend with the key can still decrypt them.

## Existing installations: preserve the database

1. Back up the PostgreSQL database and record your current deployment settings.
2. Generate and configure the new secrets. **Changing `POSTGRES_PASSWORD` in Compose does not change the password in an existing database volume.**
3. With the existing PostgreSQL container still running, open `docker compose exec postgres psql -U learnops_user -d learnops`. Run `\password learnops_user` and enter the new value at the prompts. This avoids placing it in shell history. Exit with `\q` and immediately update/recreate the backend with the matching secret. Schedule this coordinated change for a maintenance window.
4. Recreate PostgreSQL, Redis and the backend using the updated Compose file (`docker compose up -d --build`). Redis recreation removes the in-memory plaintext cache and active OAuth flows. Users may need to restart sign-in.
5. Run `sh scripts/check-data-security.sh` on a disposable test stack first, then verify `/api/health` and a normal GitHub sign-in/progress sync.

Do not delete the PostgreSQL volume or use `docker compose down -v` as a password migration shortcut.

## Managed production services

Compose changes do not alter hosted databases or Redis services. Set the encryption key in the actual backend host's secret settings **before deploying the backend code**. Configure private provider networking/firewalls and unique credentials separately. Use the provider's Redis ACL username/password and `rediss://` transport; do not assume the Compose username exists on a managed Redis service. Leave `REDIS_USERNAME`/`REDIS_PASSWORD` unset if a managed URL already supplies them, or set them to the matching provider credentials.

The application uses GETDEL, requiring Redis 6.2 or newer (Compose uses Redis 7). Custom provider ACLs need the documented namespaces and commands. Production database TLS certificate verification remains a separate existing issue.

ACL behavior follows the [Redis ACL reference](https://redis.io/docs/latest/operate/oss_and_stack/management/security/acl/).
