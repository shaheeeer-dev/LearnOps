#!/bin/bash
# Lesson 3: Users & Groups — Lab Setup

set -e
echo "Setting up Users & Groups lab..."

# Ensure sudoers.d exists
mkdir -p /etc/sudoers.d

# Create initial state for tasks
groupadd -f webteam
groupadd -f sysadmin

echo "Users & Groups lab ready."
echo ""
echo "Your tasks:"
echo "1. Create user 'deploy' with home directory: useradd -m -s /bin/bash deploy"
echo "2. Create group 'webteam' and add deploy to it"
echo "3. Create system user 'appuser' with no login shell"
echo "4. Lock user 'deploy' then unlock them"
echo "5. Add deploy to sudo group for restarting nginx only"
