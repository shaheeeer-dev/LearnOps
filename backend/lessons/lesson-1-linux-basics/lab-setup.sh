#!/bin/bash
# Lesson 1: Linux Basics — Lab Setup Script
# Runs as root inside the container to prepare the environment

set -e

echo "Setting up Linux Basics lab environment..."

# Create users
useradd -m -s /bin/bash developer 2>/dev/null || true
groupadd -f devteam

# Create directory structure for tasks
mkdir -p /home/learner/workspace/practice
mkdir -p /home/learner/workspace/logs
mkdir -p /var/log/myapp 2>/dev/null || true

# Create sample files
cat > /home/learner/workspace/practice/notes.txt << 'EOF'
DevOps Learning Notes
=====================
Topic: Linux Basics

Key concepts:
- Filesystem hierarchy
- Navigation commands
- File operations
- Log analysis

Remember: /var/log is where all logs live!
EOF

cat > /home/learner/workspace/practice/errors.log << 'EOF'
2026-07-16 10:00:01 INFO  Application started
2026-07-16 10:01:15 ERROR Database connection failed: timeout after 30s
2026-07-16 10:01:20 ERROR Retrying database connection (attempt 1/3)
2026-07-16 10:01:25 ERROR Retrying database connection (attempt 2/3)
2026-07-16 10:01:30 ERROR Retrying database connection (attempt 3/3)
2026-07-16 10:01:35 FATAL Cannot connect to database. Shutting down.
2026-07-16 10:02:00 INFO  Application restarted
2026-07-16 10:02:05 DEBUG Loading configuration from /etc/myapp/config.yaml
2026-07-16 10:02:06 INFO  Configuration loaded successfully
2026-07-16 10:02:07 INFO  Server listening on port 8080
EOF

cat > /home/learner/workspace/practice/config.yaml << 'EOF'
app:
  name: myapp
  port: 8080
  debug: false

database:
  host: localhost
  port: 5432
  name: production_db
  max_connections: 100

logging:
  level: info
  file: /var/log/myapp/app.log
EOF

# Create some more files for find tasks
mkdir -p /home/learner/workspace/project/src
mkdir -p /home/learner/workspace/project/docs
touch /home/learner/workspace/project/src/main.py
touch /home/learner/workspace/project/src/utils.py
touch /home/learner/workspace/project/docs/README.md

# Set proper ownership
chown -R learner:learner /home/learner/workspace

echo "Lab setup complete. Files ready in /home/learner/workspace/"
echo ""
echo "Your tasks:"
echo "1. Navigate to /home/learner/workspace/practice"
echo "2. Create a directory: /home/learner/workspace/myproject/src"
echo "3. Copy notes.txt to /home/learner/workspace/myproject/"
echo "4. Find all .log files in /home/learner/workspace"
echo "5. Search for 'ERROR' in errors.log and count the matches"
