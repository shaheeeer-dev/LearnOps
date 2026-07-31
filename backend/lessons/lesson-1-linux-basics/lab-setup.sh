#!/bin/bash
# Lesson 1: Linux Basics — Lab Setup Script
# Runs as root inside the container to prepare the environment

set -e

echo "Setting up Linux Basics lab environment..."

# Create users
useradd -m -s /bin/bash developer 2>/dev/null || true
groupadd -f devteam

# Create workspace
mkdir -p /home/learner/workspace
mkdir -p /home/learner/workspace/practice

# Create sample files
cat > /home/learner/workspace/practice/notes.txt << 'EOF'
Linux Basics Notes
==================

Topics:
- Linux filesystem
- Navigation
- File operations
- Search commands
- Working with logs

Practice using Linux commands to complete the lab.
EOF

cat > /home/learner/workspace/practice/errors.log << 'EOF'
2026-07-16 10:00:01 INFO Application started
2026-07-16 10:01:15 ERROR Database connection failed
2026-07-16 10:01:20 ERROR Retrying database connection
2026-07-16 10:01:25 WARNING Slow response detected
2026-07-16 10:01:30 ERROR User authentication failed
2026-07-16 10:01:35 INFO Service restarted
2026-07-16 10:02:00 DEBUG Loading configuration
2026-07-16 10:02:05 ERROR Disk usage exceeded threshold
2026-07-16 10:02:10 INFO Server listening on port 8080
EOF

# Create sample log files in /var/log for find task
mkdir -p /var/log/demo

touch /var/log/demo/application.log
touch /var/log/demo/nginx.log
touch /var/log/demo/system.log
touch /var/log/demo/auth.log

echo "Application started successfully" > /var/log/demo/application.log
echo "Nginx access log" > /var/log/demo/nginx.log
echo "System log" > /var/log/demo/system.log
echo "Authentication log" > /var/log/demo/auth.log

# Set proper ownership
chown -R learner:learner /home/learner/workspace

echo "Lab setup complete. Files ready in /home/learner/workspace/"
echo ""
echo "Your tasks:"
echo "1. Navigate to /var/log and list its contents"
echo "2. Create a directory structure: ~/workspace/project/src and ~/workspace/project/docs"
echo "3. Create a file, write content to it, and copy it to another location"
echo "4. Find all .log files in /var/log"
echo "5. Search for the word 'error' in /home/learner/workspace/practice/errors.log (case-insensitive)"