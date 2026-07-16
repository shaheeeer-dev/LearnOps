#!/bin/bash
# Lesson 1 Challenge: The Mystery Server — environment setup

set -e

echo "Setting up Mystery Server challenge environment..."

BASE="/home/learner/workspace/challenge-server"
mkdir -p "${BASE}/etc/nginx" "${BASE}/etc/myapp" "${BASE}/var/log/nginx" "${BASE}/var/log/webapp"

# Config files (some recently modified)
cat > "${BASE}/etc/nginx/nginx.conf" << 'EOF'
user www-data;
worker_processes auto;
error_log /var/log/nginx/error.log;
EOF

cat > "${BASE}/etc/myapp/config.json" << 'EOF'
{"app": "webapp", "port": 8080}
EOF

cat > "${BASE}/etc/myapp/config.yaml" << 'EOF'
database:
  host: localhost
  port: 5432
EOF

# Log files with varying sizes
for i in $(seq 1 500); do echo "2026-07-16 INFO Request $i processed" >> "${BASE}/var/log/webapp/access.log"; done
for i in $(seq 1 200); do echo "2026-07-16 ERROR Database timeout on request $i" >> "${BASE}/var/log/webapp/error.log"; done
echo "2026-07-16 FATAL Out of memory" >> "${BASE}/var/log/webapp/app.log"
for i in $(seq 1 50); do echo "2026-07-16 error connection refused" >> "${BASE}/var/log/nginx/error.log"; done

# Hidden config elsewhere
mkdir -p "${BASE}/opt/deploy"
echo "version: 1" > "${BASE}/opt/deploy/config.yaml"

chown -R learner:learner /home/learner/workspace/challenge-server

echo ""
echo "Challenge: Mystery Server"
echo "Explore ${BASE} and create ~/workspace/server-audit.txt with your findings."
echo "No hints — use find, grep, ls, and other basics commands."
