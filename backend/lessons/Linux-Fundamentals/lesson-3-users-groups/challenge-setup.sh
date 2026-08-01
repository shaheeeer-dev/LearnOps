#!/bin/bash
set -e
# Lesson 3 Challenge: Users & Groups — environment setup

echo "Setting up Users & Groups Challenge environment..."

BASE="/home/learner/workspace/users-challenge"
mkdir -p "${BASE}"

# Ensure no test users exist
userdel -r staging 2>/dev/null || true
groupdel ops 2>/dev/null || true
userdel -r svcuser 2>/dev/null || true

echo "Challenge: Create user 'staging' with home directory, create group 'ops' and add staging to it, create system user 'svcuser' with no login shell, and grant sudo to 'staging' or add sudoers.d entry for staging." 

chown -R learner:learner /home/learner/workspace || true
