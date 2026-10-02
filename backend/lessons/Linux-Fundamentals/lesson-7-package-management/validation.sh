#!/usr/bin/env bash
set -u
export LC_ALL=C
PASS=0
FAIL=0
check_task() {
  local id="$1" description="$2" hint="$3"
  shift 3
  if "$@"; then
    printf 'TASK:%s:%s:PASS:Correct\n' "$id" "$description"
    PASS=$((PASS + 1))
  else
    printf 'TASK:%s:%s:FAIL:%s\n' "$id" "$description" "$hint"
    FAIL=$((FAIL + 1))
  fi
}
regular_file() { [[ -f "$1" && ! -L "$1" ]]; }
installed() {
  local package=$1 version=$2 report
  [[ $(dpkg-query -W -f='${Status} ${Version}' "$package" 2>/dev/null) == "install ok installed $version" ]] || return 1
  regular_file "/usr/bin/$package" && [[ -x "/usr/bin/$package" ]] || return 1
  report=$(dpkg --verify "$package" 2>/dev/null) || return 1
  [[ -z "$report" ]]
}
repository_ready() {
  local source=/etc/apt/sources.list.d/learnops.sources key=/etc/apt/keyrings/learnops-lab.gpg cached
  regular_file "$source" && regular_file "$key" || return 1
  cmp -s "$key" /opt/package-materials/learnops-lab.gpg || return 1
  # Accept comments, whitespace and field order while requiring the supplied signed source.
  cmp -s <(sed -e 's/[[:space:]]//g' -e '/^#/d' -e '/^$/d' "$source" | sort) \
    <(sed -e 's/[[:space:]]//g' /lesson/expected/learnops.sources | sort) || return 1
  runuser -u _apt -- test -r "$key" || return 1
  [[ $(apt-cache policy learnops-tool 2>/dev/null | awk '/Candidate:/ {print $2}') == 2.0 ]] || return 1
  # Check the refreshed on-disk signed metadata without refreshing it on the learner's behalf.
  for cached in /var/lib/apt/lists/*InRelease; do
    if [[ -f "$cached" ]] && cmp -s "$cached" /opt/learnops-repo/InRelease; then
      gpgv --keyring "$key" "$cached" >/dev/null 2>&1 && return 0
    fi
  done
  return 1
}
tool_installed() { installed learnops-tool 2.0 && installed learnops-runtime 1.0; }
agent_upgraded() { installed learnops-agent 2.0; }
inventory_saved() {
  installed learnops-tool 2.0 && regular_file /home/learner/workspace/tool-package.txt &&
    cmp -s /home/learner/workspace/tool-package.txt <(printf 'learnops-tool 2.0\n')
}
retired_removed() {
  [[ $(dpkg-query -W -f='${Status}' learnops-retired 2>/dev/null) == 'deinstall ok config-files' ]] &&
    [[ ! -e /usr/bin/learnops-retired && ! -L /usr/bin/learnops-retired ]] &&
    regular_file /etc/learnops-retired.conf && cmp -s /etc/learnops-retired.conf /lesson/expected/retired.conf
}
purged() {
  local package=$1 state
  state=$(dpkg-query -W -f='${Status}' "$package" 2>/dev/null) || state=''
  [[ -z "$state" || "$state" == 'unknown ok not-installed' || "$state" == 'purge ok not-installed' ]] &&
    [[ ! -e "/usr/bin/$package" && ! -L "/usr/bin/$package" ]] &&
    [[ ! -e "/etc/$package.conf" && ! -L "/etc/$package.conf" ]]
}
obsolete_purged() { purged learnops-obsolete; }
report_repaired() { installed learnops-report 2.0 && installed learnops-runtime 1.0 && installed learnops-agent 2.0; }
retired_purged() { purged learnops-retired; }

check_task T1 'Install the supplied /opt/package-materials/learnops-lab.gpg key at /etc/apt/keyrings/learnops-lab.gpg, set Enabled to yes in the supplied learnops.sources, and refresh the signed repository index' 'Install the supplied key with mode 644, enable the supplied source, then run sudo apt update without bypassing signatures.' repository_ready
check_task T2 'Install learnops-tool version 2.0 and its learnops-runtime version 1.0 dependency with their packaged files intact' 'Use APT to install learnops-tool 2.0 with its runtime; files must match the installed packages.' tool_installed
check_task T3 'Upgrade the installed learnops-agent from version 1.0 to version 2.0 with its packaged files intact' 'Use apt install --only-upgrade learnops-agent and inspect its installed version.' agent_upgraded
check_task T4 'Save the installed learnops-tool package name and version as one line in ~/workspace/tool-package.txt using the format learnops-tool 2.0' 'Use dpkg-query to write exactly the package name and version on one line.' inventory_saved
check_task T5 'Remove learnops-retired while keeping /etc/learnops-retired.conf unchanged' 'Use apt remove rather than purge and keep the existing configuration unchanged.' retired_removed
check_task T6 'Purge learnops-obsolete so its executable and /etc/learnops-obsolete.conf are removed' 'Use apt purge so both package state and its configuration are removed.' obsolete_purged

printf '\nResults: %s passed, %s failed\n' "$PASS" "$FAIL"
if (( FAIL == 0 )); then
  echo 'LAB_STATUS:COMPLETE'
  exit 0
fi
echo 'LAB_STATUS:INCOMPLETE'
exit 1
