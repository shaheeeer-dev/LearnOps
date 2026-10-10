#!/usr/bin/env bash
set -euo pipefail
mkdir -p /home/learner/workspace '/opt/function-practice/other directory'
chown learner:learner /home/learner/workspace
cat > /opt/function-practice/leaky-helper.sh <<'LIBRARY'
#!/bin/bash
leaky_preview() {
    label=$1
    printf '%s\n' "$label"
}
LIBRARY
chmod 644 /opt/function-practice/leaky-helper.sh
printf '%s\n' 'Functions & Script Organization — Independent Practice'
printf '%s\n' 'Create ordinary readable files with #!/bin/bash and LF endings in ~/workspace. The application needs execute permission; the library does not.'
printf '%s\n' 'Sourcing must be quiet and leave the caller running. Preserve caller label and current directory. No prompts, file changes, or background work.'
printf '%s\n' 'All requested output lines end with a newline; leave the other stream empty. Read the lesson and challenge contract for exact errors and dispatch behavior.'
printf '%s\n' '1. Define greet_name in functions.sh to accept one nonempty argument and print Hello, VALUE! with status 0; invalid input prints invalid name on stderr and returns 2'
printf '%s\n' '2. Define quiet is_port in functions.sh to return 0 for one canonical decimal port from 1 through 65535 and 1 for all other input'
printf '%s\n' '3. Define sum_values in functions.sh to print the total of canonical decimal arguments from 0 through 99, including 0 for no arguments; invalid input prints invalid number on stderr and returns 2 with no stdout'
printf '%s\n' '4. Define render_tag in functions.sh to print its one argument followed by _tag using local label and preserving the caller label; wrong count prints invalid arguments on stderr and returns 2'
printf '%s\n' '5. Create executable app.sh with main and a direct-execution guard, load sibling functions.sh inside main, dispatch greet, port, sum, and tag with remaining arguments unchanged, and preserve each result; unknown or missing command prints usage error on stderr and returns 2'
