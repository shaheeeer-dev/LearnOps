#!/bin/bash
set -e
# Lesson 2 Challenge: Permission Cleanup — environment setup

echo "Setting up Permissions Challenge environment..."

BASE="/home/learner/workspace/permissions-challenge"
mkdir -p "${BASE}"

# Create files with insecure permissions/ownership
cat > "${BASE}/script.sh" <<'EOF'
#!/bin/bash
echo "hello"
EOF
chmod 644 "${BASE}/script.sh"

echo "sensitive=TOPSECRET" > "${BASE}/secrets.env"
chmod 644 "${BASE}/secrets.env"

echo "Report content" > "${BASE}/report.txt"
chmod 666 "${BASE}/report.txt"
chown root:root "${BASE}/report.txt"

mkdir -p "${BASE}/webroot"
chmod 777 "${BASE}/webroot"

chown -R learner:learner /home/learner/workspace/permissions-challenge || true

echo "Challenge: Fix permissions in ${BASE} as described in the lesson." 
echo "Tasks: make script executable, secure secrets.env (600), set report.txt to 640 and owner learner:developers, fix webroot to 755." 
#!/bin/bash
# Lesson 2 Challenge: Secure the Python Application — setup

set -e

echo "Setting up Python Application challenge..."

# Create users
useradd -m -s /bin/bash appuser 2>/dev/null || true
useradd -r -s /usr/sbin/nologin www-data 2>/dev/null || true
groupadd -f webteam 2>/dev/null || true
usermod -a -G webteam www-data 2>/dev/null || true

APP="/home/learner/workspace/challenge-app"
mkdir -p "${APP}/logs"

cat > "${APP}/app.py" << 'EOF'
#!/usr/bin/env python3
print("Application running")
EOF

cat > "${APP}/config.txt" << 'EOF'
PORT=8080
DEBUG=false
EOF

cat > "${APP}/secrets.env" << 'EOF'
DB_PASSWORD=super_secret
API_KEY=sk-challenge-key
EOF

# Intentionally wrong permissions — learner must fix
chmod 777 "${APP}"
chmod 666 "${APP}/app.py" "${APP}/config.txt" "${APP}/secrets.env"
chmod 777 "${APP}/logs"
chown -R root:root "${APP}"

chown -R learner:learner /home/learner/workspace/challenge-app

echo ""
echo "Challenge: Secure the Python Application"
echo "Directory: ${APP}"
echo "Fix permissions so appuser and www-data have correct access. No hints."
