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
printf '%s\n' '1. Create executable manifest.sh that accepts no arguments, reads stdin records into an indexed array preserving blank and unterminated records, prints the count, and prints zero-based index=<value> records'
printf '%s\n' '2. Create executable counts.sh that counts service names supplied as arguments with associative storage and prints name=count in first-seen order; names must start with a lowercase ASCII letter followed only by lowercase letters, digits, underscores, or hyphens; reject any invalid value with stderr invalid name and exit 2 without partial stdout'
printf '%s\n' '3. Create executable tags.sh that accepts any arguments, lowercases each and replaces every literal space with an underscore, retains values starting with prod_ followed by at least one character, and prints the retained count then values in input order, preserving duplicates'
