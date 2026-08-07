#!/bin/bash
# Lesson 2: Linux Permissions — Lab Setup

set -e
echo "Setting up Linux Permissions lab..."

# Create users and groups
useradd -m -s /bin/bash developer 2>/dev/null || true
groupadd -f developers
usermod -a -G developers learner 2>/dev/null || true

# Create lab directory
mkdir -p /home/learner/workspace/permissions-lab

# Task 1: script.sh (not executable yet)
cat > /home/learner/workspace/permissions-lab/script.sh << 'EOF'
#!/bin/bash
echo "Hello from the deployment script!"
echo "Backing up database..."
echo "Backup complete."
EOF
chmod 644 /home/learner/workspace/permissions-lab/script.sh

# Task 2: report.txt (needs 640)
echo "Q3 2026 Sales Report - CONFIDENTIAL" > /home/learner/workspace/permissions-lab/report.txt
chmod 600 /home/learner/workspace/permissions-lab/report.txt

# Task 3: shared directory (starts at 777, needs 770)
mkdir -p /home/learner/workspace/permissions-lab/shared
echo "Team shared data" > /home/learner/workspace/permissions-lab/shared/notes.txt
chmod 777 /home/learner/workspace/permissions-lab/shared

# Task 4: secrets.env (world-readable initially, needs 600)
cat > /home/learner/workspace/permissions-lab/secrets.env << 'EOF'
DB_PASSWORD=super_secret_password_123
API_KEY=sk-abcdef1234567890
JWT_SECRET=my_jwt_secret_key
EOF
chmod 644 /home/learner/workspace/permissions-lab/secrets.env

# Task 5: webroot (777 initially, needs 755)
mkdir -p /home/learner/workspace/permissions-lab/webroot/html
echo "<h1>My Website</h1>" > /home/learner/workspace/permissions-lab/webroot/html/index.html
chmod 777 /home/learner/workspace/permissions-lab/webroot

# Everything owned by learner
chown -R learner:learner /home/learner/workspace/permissions-lab

echo "Permissions lab ready."
echo ""
echo "Your tasks:"
echo "1. Make script.sh executable (chmod 755)"
echo "2. Set report.txt permissions to 640 (owner rw, group r, others none)"
echo "3. Fix shared/ directory permissions to 770 (owner and group full access, others none)"
echo "4. Secure secrets.env — only owner can read (chmod 600)"
echo "5. Fix webroot permissions — should be 755, not 777"
