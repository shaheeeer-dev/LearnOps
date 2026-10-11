#!/usr/bin/env bash
set -euo pipefail
mkdir -p /home/learner/workspace /opt/string-practice
chown learner:learner /home/learner/workspace
printf '%s\n' 'web api' '' '*.log' 'path\here' > /opt/string-practice/records.txt
printf '%s' 'final fragment' > /opt/string-practice/unterminated.txt
: > /opt/string-practice/empty.txt
: > /opt/string-practice/alpha.log
: > /opt/string-practice/beta.log
cat > /opt/string-practice/broken-manifest.sh <<'BROKEN'
#!/bin/bash
cd /opt/string-practice || exit 1
items=($(cat records.txt))
printf 'count=%s\n' "${#items[@]}"
printf '<%s>\n' "${items[@]}"
BROKEN
chmod 755 /opt/string-practice/broken-manifest.sh
printf '%s\n' 'Strings, Arrays & Pattern Matching — Independent Practice'
printf '%s\n' 'Create executable ordinary scripts in ~/workspace with #!/bin/bash and LF endings. Use Bash arrays and expansion. No walkthrough is provided.'
printf '%s\n' 'Use ASCII input, preserve spaces and empty values, and print each requested record with a newline. Read the lesson or challenge for exact error statuses.'
printf '%s\n' 'No prompts, file changes, directory changes, or background work.'
printf '%s\n' '1. Create executable text.sh that accepts one ASCII argument and prints its length, first three characters, lowercase form, uppercase form, and original with every literal space replaced by an underscore'
printf '%s\n' '2. Create executable parts.sh that accepts one argument and prints text after the first slash, after the last slash, before the last dot, and before the first dot; absent separators leave the corresponding value unchanged'
printf '%s\n' '3. Create executable list.sh that stores all arguments in an indexed array, appends complete, prints the element count, and prints zero-based index=<value> records'
printf '%s\n' '4. Create executable lookup.sh using an associative map frontend=8080, worker=9090, cache=6379, and admin with an empty value; print the value for its one key or stderr unknown key with exit 1 for an unknown or empty key'
printf '%s\n' '5. Create executable match.sh that takes a basic shell pattern followed by any number of candidates and prints matching candidates unchanged in input order; require at least the pattern argument'
printf '%s\n' '6. Create executable release.sh that parses one full NAME-vMAJOR.MINOR.PATCH string and prints the four captured fields on separate lines; invalid releases print invalid release on stderr and exit 1'
