#!/usr/bin/env bash
set -euo pipefail
bash /usr/local/lib/learnops/setup-package-lab.sh challenge
echo 'The source file is /etc/apt/sources.list.d/learnops.sources; keep its URI, suite, and Signed-By fields.'
printf '%s\n' '1. Install the supplied /opt/package-materials/learnops-lab.gpg key at /etc/apt/keyrings/learnops-lab.gpg, set Enabled to yes in the supplied learnops.sources, and refresh the signed repository index'
printf '%s\n' '2. Repair learnops-report so version 2.0 is fully installed with learnops-runtime 1.0 and learnops-agent 2.0, preserving their packaged files'
printf '%s\n' '3. Purge learnops-retired so its executable and /etc/learnops-retired.conf are removed'
