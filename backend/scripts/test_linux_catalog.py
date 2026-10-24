#!/usr/bin/env python3
"""Test lesson catalog migration using disposable PostgreSQL, never the live DB."""
from pathlib import Path
import subprocess
import sys
import time

ROOT = Path(__file__).resolve().parents[2]


def run(args, input=None, check=True):
    result = subprocess.run(args, input=input, text=True, capture_output=True, timeout=90)
    if check and result.returncode:
        raise RuntimeError(f"Command failed ({result.returncode}): {args}\n{result.stdout}\n{result.stderr}")
    return result


container = run(['docker', 'run', '-d', '--rm', '--network=none', '-e',
                 'POSTGRES_HOST_AUTH_METHOD=trust', 'postgres:16-alpine']).stdout.strip()


def sql(text, database='postgres'):
    return run(['docker', 'exec', '-i', container, 'psql', '-h', '127.0.0.1', '-U', 'postgres', '-d', database,
                '-v', 'ON_ERROR_STOP=1', '-At'], input=text).stdout.strip()


try:
    # The official image starts a temporary socket-only server during initdb.
    # Wait for the final TCP server, and use the same connection for all SQL.
    deadline = time.monotonic() + 60
    while time.monotonic() < deadline:
        ready = run(['docker', 'exec', '-e', 'PGCONNECT_TIMEOUT=2', container,
                     'psql', '-h', '127.0.0.1', '-U', 'postgres', '-d', 'postgres',
                     '-At', '-c', 'SELECT 1'], check=False)
        if ready.returncode == 0 and ready.stdout.strip() == '1':
            break
        time.sleep(0.5)
    else:
        raise AssertionError(f'PostgreSQL TCP server did not start: {ready.stderr}')
    schema = (ROOT / 'database/schema.sql').read_text()
    seeds = (ROOT / 'database/seeds.sql').read_text()
    legacy = seeds.replace('lesson-4-linux-permissions', 'lesson-2-linux-permissions').replace('lesson-6-users-groups', 'lesson-3-users-groups')
    sql(schema)
    sql(legacy)
    sql("UPDATE lessons SET title='Introduction to Bash', description='Legacy outline' WHERE slug='lesson-1-bash-basics'")
    sql("DELETE FROM lessons WHERE slug IN ('lesson-2-files-directories-links','lesson-3-reading-editing-finding','lesson-5-advanced-permissions','lesson-7-package-management','lesson-8-processes-terminal-sessions','lesson-9-boot-process-systemd','lesson-10-logs-log-rotation','lesson-11-disks-filesystems-mounting','lesson-12-storage-administration','lesson-2-variables-quoting-expansion','lesson-3-input-output-arguments','lesson-4-conditions-decisions','lesson-5-arithmetic-loops','lesson-6-functions-organization','lesson-7-strings-arrays-patterns','lesson-8-pipes-redirection-data-flow','lesson-9-finding-files-processing-text','lesson-10-sed-stream-editing','lesson-11-awk-text-reports','lesson-12-command-line-tools'); "
        "INSERT INTO lesson_prerequisites VALUES ('22222222-2222-2222-2222-222222222222','11111111-1111-1111-1111-111111111111'); "
        "INSERT INTO users(id,email) VALUES ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa','test@example.invalid'); "
        "INSERT INTO lesson_progress(user_id,lesson_id,status,score) VALUES "
        "('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa','22222222-2222-2222-2222-222222222222','completed',100);")
    source = (ROOT / 'backend/src/config/database.ts').read_text()
    migration = source.split('await pool.query(`', 1)[1].split('`);', 1)[0]
    sql("INSERT INTO lesson_prerequisites VALUES ('33333333-3333-3333-3333-333333333333','22222222-2222-2222-2222-222222222222') ON CONFLICT DO NOTHING")
    sql(migration)
    sql(migration)
    assert sql("SELECT l.slug || ':' || p.status || ':' || p.score FROM lesson_progress p JOIN lessons l ON l.id=p.lesson_id") == 'lesson-4-linux-permissions:completed:100'
    assert sql("SELECT count(*) FROM lessons WHERE slug IN ('lesson-2-linux-permissions','lesson-3-users-groups')") == '0'
    query = "SELECT l.slug || '>' || p.slug FROM lesson_prerequisites e JOIN lessons l ON l.id=e.lesson_id JOIN lessons p ON p.id=e.prerequisite_lesson_id ORDER BY l.slug,p.slug"
    expected = '\n'.join(sorted(['lesson-12-storage-administration>lesson-11-disks-filesystems-mounting', 'lesson-11-disks-filesystems-mounting>lesson-10-logs-log-rotation', 'lesson-12-command-line-tools>lesson-11-awk-text-reports', 'lesson-11-awk-text-reports>lesson-10-sed-stream-editing', 'lesson-10-sed-stream-editing>lesson-9-finding-files-processing-text', 'lesson-9-finding-files-processing-text>lesson-8-pipes-redirection-data-flow', 'lesson-8-pipes-redirection-data-flow>lesson-7-strings-arrays-patterns', 'lesson-7-strings-arrays-patterns>lesson-6-functions-organization', 'lesson-6-functions-organization>lesson-5-arithmetic-loops', 'lesson-5-arithmetic-loops>lesson-4-conditions-decisions', 'lesson-4-conditions-decisions>lesson-3-input-output-arguments', 'lesson-3-input-output-arguments>lesson-2-variables-quoting-expansion', 'lesson-2-variables-quoting-expansion>lesson-1-bash-basics', 'lesson-2-files-directories-links>lesson-1-linux-basics', 'lesson-3-reading-editing-finding>lesson-2-files-directories-links', 'lesson-4-linux-permissions>lesson-3-reading-editing-finding', 'lesson-5-advanced-permissions>lesson-4-linux-permissions', 'lesson-6-users-groups>lesson-5-advanced-permissions', 'lesson-7-package-management>lesson-6-users-groups', 'lesson-8-processes-terminal-sessions>lesson-7-package-management', 'lesson-9-boot-process-systemd>lesson-8-processes-terminal-sessions', 'lesson-10-logs-log-rotation>lesson-9-boot-process-systemd']))
    assert sql(query) == expected
    sql('CREATE DATABASE fresh')
    sql(schema, 'fresh')
    sql(seeds, 'fresh')
    sql(migration, 'fresh')
    assert sql(query, 'fresh') == expected
    assert sql('SELECT count(*) FROM lessons', 'fresh') == '24'
    for database in ['postgres', 'fresh']:
        assert sql("SELECT title || ':' || estimated_time_minutes FROM lessons WHERE slug='lesson-6-users-groups'", database) == 'Users, Groups & Sudo:80'
        assert sql("SELECT id FROM lessons WHERE slug='lesson-6-users-groups'", database) == '33333333-3333-3333-3333-333333333333'

    for database in ['postgres', 'fresh']:
        assert sql("SELECT title || ':' || estimated_time_minutes FROM lessons WHERE slug='lesson-7-package-management'", database) == 'Package Management:70'

    for database in ['postgres', 'fresh']:
        assert sql("SELECT title || ':' || estimated_time_minutes FROM lessons WHERE slug='lesson-8-processes-terminal-sessions'", database) == 'Processes & Terminal Sessions:75'

    for database in ['postgres', 'fresh']:
        assert sql("SELECT title || ':' || estimated_time_minutes FROM lessons WHERE slug='lesson-9-boot-process-systemd'", database) == 'Boot Process & Systemd:85'

    for database in ['postgres', 'fresh']:
        assert sql("SELECT title || ':' || estimated_time_minutes FROM lessons WHERE slug='lesson-10-logs-log-rotation'", database) == 'Logs & Log Rotation:85'
        assert sql("SELECT id FROM lessons WHERE slug='lesson-10-logs-log-rotation'", database) == 'b1010101-1010-4010-8010-101010101010'

    for database in ['postgres', 'fresh']:
        assert sql("SELECT id || ':' || title || ':' || estimated_time_minutes FROM lessons WHERE slug='lesson-1-bash-basics'", database) == '44444444-4444-4444-4444-444444444444:Bash & Your First Script:60'
        assert 'exit status' in sql("SELECT description FROM lessons WHERE slug='lesson-1-bash-basics'", database)

    for database in ['postgres', 'fresh']:
        assert sql("SELECT id || ':' || title FROM lessons WHERE slug='lesson-2-variables-quoting-expansion'", database) == 'c2020202-2020-4020-8020-202020202020:Variables, Quoting & Expansion'

    for database in ['postgres', 'fresh']:
        assert sql("SELECT id || ':' || title FROM lessons WHERE slug='lesson-3-input-output-arguments'", database) == 'd3030303-3030-4030-8030-303030303030:Input, Output & Script Arguments'

    for database in ['postgres', 'fresh']:
        assert sql("SELECT id || ':' || title FROM lessons WHERE slug='lesson-4-conditions-decisions'", database) == 'e4040404-4040-4040-8040-404040404040:Conditions & Decision Making'

    for database in ['postgres', 'fresh']:
        assert sql("SELECT id || ':' || title FROM lessons WHERE slug='lesson-5-arithmetic-loops'", database) == 'f5050505-5050-4050-8050-505050505050:Arithmetic & Loops'

    for database in ['postgres', 'fresh']:
        assert sql("SELECT id || ':' || title FROM lessons WHERE slug='lesson-6-functions-organization'", database) == 'a6060606-6060-4060-8060-606060606060:Functions & Script Organization'

    for database in ['postgres', 'fresh']:
        assert sql("SELECT id || ':' || title FROM lessons WHERE slug='lesson-7-strings-arrays-patterns'", database) == 'b7070707-7070-4070-8070-707070707070:Strings, Arrays & Pattern Matching'

    for database in ['postgres', 'fresh']:
        assert sql("SELECT id || ':' || title FROM lessons WHERE slug='lesson-8-pipes-redirection-data-flow'", database) == 'c8080808-8080-4080-8080-808080808080:Pipes, Redirection & Data Flow'

    for database in ['postgres', 'fresh']:
        assert sql("SELECT id || ':' || title FROM lessons WHERE slug='lesson-9-finding-files-processing-text'", database) == 'd9090909-9090-4090-8090-909090909090:Finding Files & Processing Text'

    for database in ['postgres', 'fresh']:
        assert sql("SELECT id || ':' || title FROM lessons WHERE slug='lesson-10-sed-stream-editing'", database) == 'ea101010-1010-4010-8010-101010101010:sed & Stream Editing'

    for database in ['postgres', 'fresh']:
        assert sql("SELECT id || ':' || title FROM lessons WHERE slug='lesson-11-awk-text-reports'", database) == 'eb111111-1111-4111-8111-111111111111:awk & Text Reports'

    for database in ['postgres', 'fresh']:
        assert sql("SELECT id || ':' || title FROM lessons WHERE slug='lesson-12-command-line-tools'", database) == 'ec121212-1212-4121-8121-121212121212:Building Command-Line Tools'

    # Old lab-written scores must not count as evidence of passing a quiz.
    assert sql("SELECT quiz_passed FROM lesson_progress") == 'f'
    quiz_source = (ROOT / 'backend/src/routes/progress.ts').read_text()
    quiz_sql = quiz_source.split('`INSERT INTO lesson_progress', 1)[1].split('`,', 1)[0]
    quiz_sql = 'INSERT INTO lesson_progress' + quiz_sql
    def submit_quiz(lesson_id, score):
        sql(quiz_sql.replace('$1', "'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'").replace('$2', "'" + lesson_id + "'").replace('$3', str(score)))
    completed = "SELECT count(*) FROM lesson_progress WHERE status='completed' AND quiz_passed=TRUE"
    submit_quiz('22222222-2222-2222-2222-222222222222', 70)
    assert sql(completed) == '0'
    submit_quiz('22222222-2222-2222-2222-222222222222', 80)
    assert sql(completed) == '1'
    submit_quiz('22222222-2222-2222-2222-222222222222', 20)
    assert sql(completed) == '1'
    submit_quiz('11111111-1111-1111-1111-111111111111', 100)
    assert sql(completed) == '1'  # Quiz alone does not complete the lab.
    print('PASS prerequisite eligibility requires both quiz and lab; failed retakes preserve prior passes.')
    print('PASS migration preserves progress, updates prerequisites, is repeatable, and matches fresh installs.')
except Exception:
    logs = run(['docker', 'logs', '--tail=100', container], check=False)
    print(logs.stdout + logs.stderr, file=sys.stderr)
    raise
finally:
    run(['docker', 'rm', '-f', container], check=False)
