#!/usr/bin/env bash
set -euo pipefail
bash /usr/local/lib/learnops/setup-package-lab.sh standard
echo 'The source file is /etc/apt/sources.list.d/learnops.sources; keep its URI, suite, and Signed-By fields.'
echo 'learnops-agent 1.0, learnops-retired, and learnops-obsolete start installed. learnops-tool and its runtime are absent.'
printf '%s\n' '1. Install the supplied /opt/package-materials/learnops-lab.gpg key at /etc/apt/keyrings/learnops-lab.gpg, set Enabled to yes in the supplied learnops.sources, and refresh the signed repository index'
printf '%s\n' '2. Install learnops-tool version 2.0 and its learnops-runtime version 1.0 dependency with their packaged files intact'
printf '%s\n' '3. Upgrade the installed learnops-agent from version 1.0 to version 2.0 with its packaged files intact'
printf '%s\n' '4. Save the installed learnops-tool package name and version as one line in ~/workspace/tool-package.txt using the format learnops-tool 2.0'
printf '%s\n' '5. Remove learnops-retired while keeping /etc/learnops-retired.conf unchanged'
printf '%s\n' '6. Purge learnops-obsolete so its executable and /etc/learnops-obsolete.conf are removed'
