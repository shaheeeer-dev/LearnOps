#!/usr/bin/env python3
"""Exercise real Linux labs in disposable containers; never run setup on the host.
Requires Docker and the image built from backend/docker/Dockerfile.lab.
"""
import json
import os
from pathlib import Path
import subprocess

ROOT = Path(__file__).resolve().parents[1]
IMAGE = os.environ.get('LAB_IMAGE', 'learnops-lab:latest')


def docker(*args, check=True, input=None):
    result = subprocess.run(['docker', *args], text=True, capture_output=True, timeout=90, input=input)
    if check and result.returncode:
        raise AssertionError(f'Docker command failed: {args}\n{result.stdout}\n{result.stderr}')
    return result


class Lab:
    def __init__(self, slug):
        self.directory = ROOT / 'lessons' / 'Linux-Fundamentals' / slug
        self.metadata = json.loads((self.directory / 'metadata.json').read_text())
        self.id = None
        self.checks = 0

    def __enter__(self):
        flags = ['--cap-drop=ALL', '--cap-add=CHOWN', '--cap-add=DAC_OVERRIDE',
                 '--cap-add=FOWNER', '--cap-add=SETUID', '--cap-add=SETGID']
        if self.metadata.get('requiresSudo'):
            flags += ['--cap-add=AUDIT_WRITE']
        else:
            flags += ['--security-opt=no-new-privileges:true']
        self.id = docker('run', '-d', '-it', '--hostname=lab', '--add-host=lab:127.0.0.1', '--network=none', '--memory=512m', '--cpus=1',
                         '--pids-limit=256', '--user=learner', '--workdir=/home/learner/workspace',
                         '--label=learnops.test=linux-labs', *flags, IMAGE, '/bin/bash', '-i').stdout.strip()
        try:
            if self.metadata.get('requiresSudo'):
                docker('cp', str(ROOT / 'docker/configure-lab-sudo.sh'), f'{self.id}:/lesson/configure-lab-sudo.sh')
                docker('exec', '--user=root', self.id, 'bash', '/lesson/configure-lab-sudo.sh', self.metadata['labCredentials']['password'])
                self.check_sudo_password()
            for name in ('lab-setup.sh', 'validation.sh'):
                docker('cp', str(self.directory / name), f'{self.id}:/lesson/{name}')
            docker('exec', '--user=root', self.id, 'bash', '/lesson/lab-setup.sh')
            self.expect([], 'fresh setup')
            return self
        except BaseException:
            self.__exit__(None, None, None)
            raise

    def __exit__(self, *_):
        if self.id:
            docker('rm', '-f', self.id)

    def solve(self, script):
        # Learner permissions, environment and capabilities match the terminal.
        env = ['--env=HOME=/home/learner']
        if self.metadata.get('requiresSudo'):
            env += ['--env=LEARNOPS_TEST_PASSWORD=' + self.metadata['labCredentials']['password']]
            script = 'printf "%s\\n" "$LEARNOPS_TEST_PASSWORD" | sudo -S -p "" -v\n' + script + '\n:'
        result = docker('exec', '--user=learner', *env, self.id, 'bash', '-euc', script)
        assert 'unable to resolve host' not in result.stderr, result.stderr
        assert 'unable to send audit message' not in result.stderr, result.stderr

    def check_sudo_password(self):
        command = ['exec', '-i', '--user=learner', self.id, 'sudo', '-k', '-S', '-p', 'LAB_PASSWORD: ', '/usr/bin/whoami']
        wrong = docker(*command, input='wrong\nwrong\nwrong\n', check=False)
        assert wrong.returncode != 0 and not wrong.stdout.strip(), wrong
        assert 'LAB_PASSWORD: ' in wrong.stderr, wrong.stderr
        correct = docker(*command, input=self.metadata['labCredentials']['password'] + '\n')
        assert correct.stdout.strip() == 'root', correct.stdout
        assert correct.stderr == 'LAB_PASSWORD: ', correct.stderr
        no_password = docker('exec', '--user=learner', self.id, 'sudo', '-k', '-n', '/usr/bin/whoami', check=False)
        assert no_password.returncode != 0, 'Sudo must not be passwordless'
        print('PASS sudo requests a password, rejects wrong input, and accepts the displayed password without warnings', flush=True)

    def expect(self, passed, label):
        result = docker('exec', '--user=root', self.id, 'bash', '/lesson/validation.sh', check=False)
        rows = [line.split(':', 4) for line in result.stdout.splitlines() if line.startswith('TASK:')]
        assert len(rows) == len(self.metadata['labTasks']) == 5, result.stdout
        assert [row[1] for row in rows] == [f'T{i}' for i in range(1, 6)], result.stdout
        assert [row[2] for row in rows] == self.metadata['labTasks'], 'Metadata/validator task mismatch'
        actual = [i for i, row in enumerate(rows, 1) if row[3] == 'PASS']
        assert actual == passed, f'{label}: expected {passed}, got {actual}\n{result.stdout}\n{result.stderr}'
        assert result.returncode == (0 if len(passed) == 5 else 1), result.stdout
        assert ('LAB_STATUS:COMPLETE' in result.stdout) == (len(passed) == 5), result.stdout
        assert not result.stderr.strip(), result.stderr
        self.checks += 1
        print(f"PASS {self.metadata['title']}: {label}", flush=True)


def basics():
    with Lab('lesson-1-linux-basics') as lab:
        lab.solve('mkdir -p project/src project/docs; touch project/src/notes.txt project/docs/notes.txt')
        lab.expect([2], 'empty files do not count as written/copied answers')
        lab.solve('cd /var/log/demo; pwd > ~/workspace/location.txt; ls -1 > ~/workspace/log-list.txt')
        lab.expect([1, 2], 'saved navigation answer')
        lab.solve('echo "Linux practice" > project/src/notes.txt; echo wrong > project/docs/notes.txt')
        lab.expect([1, 2], 'different copy rejected')
        lab.solve('cp project/src/notes.txt project/docs/notes.txt; find /var/log/demo -name "*.log" > log-files.txt; grep error practice/errors.log > error-lines.txt')
        lab.expect([1, 2, 3], 'directory matches and case-sensitive grep rejected')
        lab.solve('find /var/log/demo -type f -name "*.log" > log-files.txt; grep -i error practice/errors.log > error-lines.txt')
        lab.expect([1, 2, 3, 4, 5], 'complete solution')
        lab.solve('sort -r log-files.txt -o log-files.txt; sort -r log-list.txt -o log-list.txt')
        lab.expect([1, 2, 3, 4, 5], 'equivalent unordered file listings accepted')
        lab.solve('echo /var/log/demo/missing.log >> log-files.txt; echo extra >> error-lines.txt')
        lab.expect([1, 2, 3], 'extra output rejected')
        lab.solve(': > practice/errors.log; : > error-lines.txt')
        lab.expect([1, 2, 3], 'emptying the source cannot turn an empty answer into a pass')


def permissions():
    with Lab('lesson-2-linux-permissions') as lab:
        lab.solve('chmod 645 permissions-lab/script.sh')
        lab.expect([], 'other execute bit is not owner execute')
        lab.solve('chmod u+x permissions-lab/script.sh')
        lab.expect([1], 'symbolic owner execute accepted')
        lab.solve('cd permissions-lab; chmod 640 report.txt; chmod 770 shared; chmod 600 secrets.env; chmod 755 webroot')
        lab.expect([1, 2, 3, 4, 5], 'numeric solution')
        lab.solve('cd permissions-lab; chmod 600 script.sh; chmod u+x script.sh; chmod u=rw,g=r,o= report.txt; chmod u=rwx,g=rwx,o= shared; chmod u=rw,go= secrets.env; chmod u=rwx,g=rx,o=rx webroot')
        lab.expect([1, 2, 3, 4, 5], 'equivalent symbolic solution')
        lab.solve('cd permissions-lab; rm report.txt; mkdir report.txt; chmod 640 report.txt; mv webroot saved-webroot; touch webroot; chmod 755 webroot')
        lab.expect([1, 3, 4], 'wrong object types rejected')
        lab.solve('cd permissions-lab; rm script.sh; ln -s /bin/bash script.sh')
        lab.expect([3, 4], 'symlink replacement rejected')


def users():
    with Lab('lesson-3-users-groups') as lab:
        lab.solve('sudo useradd -m -s /bin/bash deploy')
        lab.expect([1], 'creating deploy does not satisfy account lock task')
        lab.solve('sudo groupadd webteam-extra; sudo usermod -aG webteam-extra deploy; sudo groupadd webteam')
        lab.expect([1], 'similar group name does not count')
        lab.solve('sudo usermod -aG webteam deploy; sudo touch /etc/sudoers.d/deploy; sudo chmod 440 /etc/sudoers.d/deploy')
        lab.expect([1, 2], 'empty sudoers filename does not grant permission')
        lab.solve("printf '%s\\n' 'deploy ALL=(ALL) NOPASSWD: ALL' | sudo tee /etc/sudoers.d/deploy >/dev/null")
        lab.expect([1, 2], 'unrestricted sudo rejected')
        lab.solve("printf '%s\\n' 'deploy ALL=(root) NOPASSWD: /usr/bin/whoami' | sudo tee /etc/sudoers.d/deploy >/dev/null; sudo useradd -s /usr/sbin/nologin appuser")
        lab.expect([1, 2, 3], 'regular user with nologin is not a system user')
        lab.solve('sudo userdel appuser; sudo useradd -r -s /usr/sbin/nologin appuser; sudo usermod -L contractor')
        lab.expect([1, 2, 3, 4], 'lock alone is insufficient')
        lab.solve('sudo usermod -U returning')
        lab.expect([1, 2, 3, 4, 5], 'complete solution')
        lab.solve('sudo usermod -aG sudo deploy')
        lab.expect([1, 2, 4, 5], 'extra effective sudo permission rejected')
        lab.solve('sudo gpasswd -d deploy sudo; sudo usermod -s /bin/false appuser')
        lab.expect([1, 2, 3, 4, 5], 'alternative non-login shell accepted')
        lab.solve('sudo passwd -u contractor; sudo passwd -l returning')
        lab.expect([1, 2, 3, 4], 'resetting account states makes task incomplete again')
        lab.solve('sudo passwd -l contractor; sudo passwd -u returning')
        lab.expect([1, 2, 3, 4, 5], 'passwd lock/unlock alternative accepted')


if __name__ == '__main__':
    basics()
    permissions()
    users()
    print('All three Linux lab lifecycle tests passed.')
