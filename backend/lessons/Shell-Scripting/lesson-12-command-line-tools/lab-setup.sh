#!/usr/bin/env bash
set -euo pipefail
mkdir -p /home/learner/workspace /opt/cli-practice
chown learner:learner /home/learner/workspace
printf 'alpha\n\nlast' > '/opt/cli-practice/input notes.txt'
: > /opt/cli-practice/empty.txt
: > /opt/cli-practice/alpha.log
: > /opt/cli-practice/beta.log
cat > /opt/cli-practice/broken-wrapper.sh <<'BROKEN'
#!/bin/bash
for value in $@; do printf '<%s>\n' "$value"; done
BROKEN
chmod 755 /opt/cli-practice/broken-wrapper.sh
printf '%s\n' 'Building Command-Line Tools'
printf '%s\n' 'Create ordinary executable Bash scripts in ~/workspace with #!/bin/bash and LF endings. Use getopts for short options. All invocation errors produce no stdout, exactly invalid arguments followed by a newline on stderr, and exit 2. Validate before output or reading stdin. Success exits 0 with empty stderr. Arguments are ASCII without NUL, CR, or LF. Report records end with a newline. Options precede operands; parsing stops at the first non-option or --. Support clustered flags and attached option values. Repeated flags are idempotent, and repeated value options use the last value unless explicitly forbidden. Validate every supplied value even if a later option overrides it. No prompts, file modifications, or background work.'
printf '%s\n' 'Read the lesson and challenge for exact formats and grammars. No walkthrough is provided.'
printf '%s\n' '1. Create executable flags.sh that parses -v and -n with getopts, rejects operands, and prints verbose=N then dry_run=N with zero defaults'
printf '%s\n' '2. Create executable options.sh that parses -e environment and -r replicas with getopts, validates every supplied value, rejects operands, and prints environment=VALUE then replicas=N'
printf '%s\n' '3. Create executable operands.sh that parses -p prefix with getopts and prints prefix=<operand> for each required operand while preserving argument boundaries'
printf '%s\n' '4. Create executable help.sh that accepts exactly one of -h, --help, or --version and prints the exact informational output specified in the lesson'
printf '%s\n' '5. Create executable repeat.sh that parses -n count with getopts and prints its exactly one text operand count times, validating the count from 1 through 3'
printf '%s\n' '6. Create executable input.sh that parses -f source with getopts and no operands, copying stdin for - or a readable regular file otherwise without changing bytes'
