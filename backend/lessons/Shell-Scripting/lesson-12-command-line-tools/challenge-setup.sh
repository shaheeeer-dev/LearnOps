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
printf '%s\n' '1. Create executable plan.sh that parses environment, replicas, and verbose options, validates every service before output, and prints the specified plan without deploying anything'
printf '%s\n' '2. Create executable dispatch.sh supporting status NAME and plan with an optional -e environment and exactly one NAME using separate subcommand grammars'
printf '%s\n' '3. Create executable required.sh that requires exactly one nonempty -o destination and at least one operand, rejects repeated -o, and prints the destination and items without writing files'
