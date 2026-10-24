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
    def __init__(self, slug, challenge=False, course="Linux-Fundamentals"):
        self.directory = ROOT / 'lessons' / course / slug
        self.metadata = json.loads((self.directory / 'metadata.json').read_text())
        self.challenge = challenge
        self.tasks = (json.loads((self.directory / "scenarios.json").read_text())["challengeLab"]["tasks"]
                      if challenge else self.metadata["labTasks"])
        self.id = None
        self.checks = 0

    def __enter__(self):
        flags = ['--cap-drop=ALL', '--cap-add=CHOWN', '--cap-add=DAC_OVERRIDE',
                 '--cap-add=FOWNER', '--cap-add=SETUID', '--cap-add=SETGID']
        if self.metadata['slug'] == 'lesson-5-advanced-permissions':
            flags += ['--cap-add=FSETID']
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
            names = ('challenge-setup.sh', 'challenge-validation.sh') if self.challenge else ('lab-setup.sh', 'validation.sh')
            for name in names:
                docker('cp', str(self.directory / name), f'{self.id}:/lesson/{name}')
            docker('exec', '--user=root', self.id, 'bash', '/lesson/' + names[0])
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
        result = docker('exec', '--user=root', self.id, 'bash', '/lesson/' + ('challenge-validation.sh' if self.challenge else 'validation.sh'), check=False)
        rows = [line.split(':', 4) for line in result.stdout.splitlines() if line.startswith('TASK:')]
        count = len(self.tasks)
        prefix = 'C' if self.challenge else 'T'
        status = 'CHALLENGE' if self.challenge else 'LAB'
        assert len(rows) == count, result.stdout
        assert [row[1] for row in rows] == [f'{prefix}{i}' for i in range(1, count + 1)], result.stdout
        assert [row[2] for row in rows] == self.tasks, 'Metadata/validator task mismatch'
        actual = [i for i, row in enumerate(rows, 1) if row[3] == 'PASS']
        assert actual == passed, f'{label}: expected {passed}, got {actual}\n{result.stdout}\n{result.stderr}'
        assert result.returncode == (0 if len(passed) == count else 1), result.stdout
        assert (f'{status}_STATUS:COMPLETE' in result.stdout) == (len(passed) == count), result.stdout
        assert not result.stderr.strip(), result.stderr
        self.checks += 1
        print(f"PASS {self.metadata['title']}: {label}", flush=True)


def basics():
    with Lab('lesson-1-linux-basics') as lab:
        lab.solve('man -w ls; MANPAGER=cat man ls >/dev/null; ls --help >/dev/null; help cd >/dev/null')
        lab.expect([], 'help exercises do not precomplete answers')
        lab.solve('touch config-location.txt parent-location.txt visible-list.txt all-list.txt home-location.txt')
        lab.expect([], 'empty answer files rejected')
        lab.solve('cd /opt/linux-practice/etc; pwd > ~/workspace/config-location.txt; cd ..; pwd > ~/workspace/parent-location.txt')
        lab.expect([1, 2], 'absolute and relative navigation answers')
        lab.solve('ls -1 /opt/linux-practice/home/demo > visible-list.txt; ls -1a /opt/linux-practice/home/demo > all-list.txt')
        lab.expect([1, 2, 3], 'dot and dot-dot excluded from hidden listing')
        lab.solve('ls -1A /opt/linux-practice/home/demo > all-list.txt; cd ~; pwd > ~/workspace/home-location.txt')
        lab.expect([1, 2, 3, 4, 5], 'complete solution')
        lab.solve('sort -r visible-list.txt -o visible-list.txt; sort -r all-list.txt -o all-list.txt')
        lab.expect([1, 2, 3, 4, 5], 'listing order does not matter')
        lab.solve('echo Documents >> visible-list.txt; echo / >> home-location.txt')
        lab.expect([1, 2, 4], 'duplicate listing and extra path rejected')
        lab.solve('rm config-location.txt; ln -s /lesson/expected/config-location.txt config-location.txt; echo wrong > parent-location.txt; ls -1 /opt/linux-practice/home/demo > all-list.txt')
        lab.expect([], 'symlink answers, wrong paths and missing hidden entries rejected')

    with Lab('lesson-1-linux-basics', challenge=True) as lab:
        lab.solve('touch challenge-configs.txt challenge-home.txt challenge-location.txt')
        lab.expect([], 'empty challenge answers rejected')
        lab.solve('ls -1 /opt/navigation-review/etc > challenge-configs.txt; ls -1 /opt/navigation-review/home/demo > challenge-home.txt')
        lab.expect([1], 'challenge needs actual hidden entries')
        lab.solve('ls -1A /opt/navigation-review/home/demo > challenge-home.txt; cd /opt/navigation-review/etc; cd ../var/log; pwd > ~/workspace/challenge-location.txt')
        lab.expect([1, 2, 3], 'complete challenge solution')
        lab.solve('echo invented.conf >> challenge-configs.txt; echo wrong > challenge-location.txt')
        lab.expect([2], 'invented findings rejected')


def files_and_links():
    with Lab('lesson-2-files-directories-links') as lab:
        lab.solve('mkdir -p project/src project/docs; touch project/src/notes.txt')
        lab.expect([1], 'create directories and empty notes')
        lab.solve('ln -s ../../reference/plan.txt project/docs/plan.txt')
        lab.expect([1], 'symlink is not an independent copy')
        lab.solve('rm project/docs/plan.txt; cp reference/plan.txt project/docs/plan.txt; cp inbox/draft.txt project/src/release.txt')
        lab.expect([1, 2], 'copying does not satisfy moving')
        lab.solve('rm project/src/release.txt; mv inbox/draft.txt project/src/release.txt; rm cleanup/obsolete.txt; rmdir cleanup/empty-dir')
        lab.expect([1, 2, 3, 4], 'move and selective cleanup')
        lab.solve('cp project/docs/plan.txt project/docs/plan-hard.txt; ln -s missing.txt project/docs/plan-soft.txt')
        lab.expect([1, 2, 3, 4], 'copy and dangling symlink rejected as correct links')
        lab.solve('rm project/docs/plan-hard.txt project/docs/plan-soft.txt; ln project/docs/plan.txt project/docs/plan-hard.txt; ln -s plan.txt project/docs/plan-soft.txt')
        lab.expect([1, 2, 3, 4, 5], 'real hard link and relative symlink accepted')
        lab.solve('touch -r reference/timestamp.txt project/src/release.txt')
        lab.expect([1, 2, 3, 4, 5, 6], 'reference timestamp solution')
        lab.expect([1, 2, 3, 4, 5, 6], 'repeated validation preserves correct result')
        lab.solve('echo changed > cleanup/keep.txt; echo changed > project/docs/plan-hard.txt')
        lab.expect([1, 3, 6], 'shared inode edits affect both names and protected content is checked')
        lab.solve('echo changed > project/src/release.txt; touch -r reference/timestamp.txt project/src/release.txt')
        lab.expect([1], 'correct timestamp with wrong content rejected')

    with Lab('lesson-2-files-directories-links', challenge=True) as lab:
        lab.solve('cd link-review; ln source.txt backup.txt')
        lab.expect([], 'challenge hard link is not a backup copy')
        lab.solve('cd link-review; rm backup.txt; cp source.txt backup.txt; cp source.txt archive.txt')
        lab.expect([1], 'archive copy does not satisfy hard link task')
        lab.solve('cd link-review; rm archive.txt; ln source.txt archive.txt; rm source.txt')
        lab.expect([1, 2], 'hard link survives removal and old symbolic link is broken')
        lab.solve('cd link-review; rm current.txt; ln -s archive.txt current.txt')
        lab.expect([1, 2, 3], 'repaired symbolic link completes challenge')
        lab.solve('cd link-review; rm current.txt; cp archive.txt current.txt')
        lab.expect([1, 2], 'regular file cannot stand in for symbolic link')


def reading_editing_finding():
    with Lab('lesson-3-reading-editing-finding') as lab:
        lab.solve('nano --version; vim --version; less --version; locate --version')
        lab.solve('touch first-lines.txt last-lines.txt config-files.txt errors.txt config.diff report.txt indexed-file.txt')
        lab.expect([], 'empty output files fail all tasks')
        lab.solve('head -n 3 /opt/reading-reference/app.log > first-lines.txt; tail -n 2 /opt/reading-reference/app.log > last-lines.txt')
        lab.expect([1], 'correct head and tail output')
        lab.solve("printf 'mode=production\\nport=8080\\ndebug=true\\n' > app.conf")
        lab.expect([1], 'partial edit fails')
        lab.solve('cp /opt/reading-reference/new.conf app.conf; find /opt/reading-reference -name "*.conf" > config-files.txt; grep error /opt/reading-reference/app.log > errors.txt')
        lab.expect([1, 2], 'directory matches and case-sensitive grep fail')
        lab.solve('find /opt/reading-reference -type f -name "*.conf" > config-files.txt; grep -i error /opt/reading-reference/app.log > errors.txt')
        lab.expect([1, 2, 3, 4], 'current file search and case-insensitive lines')
        lab.solve('diff -u /opt/reading-reference/new.conf /opt/reading-reference/old.conf > config.diff || test $? -eq 1')
        lab.expect([1, 2, 3, 4], 'reversed comparison fails')
        lab.solve('diff -u /opt/reading-reference/old.conf /opt/reading-reference/new.conf > config.diff || test $? -eq 1')
        lab.solve('cat /opt/reading-reference/header.txt > report.txt; cat /opt/reading-reference/footer.txt >> report.txt; locate -d /lesson/reading.db service.conf > indexed-file.txt')
        lab.expect([1, 2, 3, 4, 5, 6, 7], 'complete standard solution')
        lab.solve("touch new-unindexed.txt; test -z \"$(locate -d /lesson/reading.db new-unindexed.txt || true)\"; sort -r config-files.txt -o config-files.txt")
        lab.expect([1, 2, 3, 4, 5, 6, 7], 'listing order is irrelevant and index is a snapshot')
        lab.solve('cat /opt/reading-reference/footer.txt >> report.txt; grep -in error /opt/reading-reference/app.log > errors.txt')
        lab.expect([1, 2, 3, 5, 7], 'duplicate append and line-number prefixes fail')
        lab.solve('rm first-lines.txt; ln -s /lesson/expected/first-lines.txt first-lines.txt')
        lab.expect([2, 3, 5, 7], 'symlink to expected answer rejected')

    with Lab('lesson-3-reading-editing-finding', challenge=True) as lab:
        lab.solve('cp /opt/reading-review/expected.conf review/service.conf; grep error /opt/reading-review/events.log > review/errors.txt; find /opt/reading-review -name "*.txt" > review/text-files.txt')
        lab.expect([1], 'challenge requires all error cases and regular files')
        lab.solve('grep -i error /opt/reading-review/events.log > review/errors.txt; find /opt/reading-review -type f -name "*.txt" > review/text-files.txt')
        lab.expect([1, 2, 3], 'complete challenge solution')
        lab.solve('echo extra >> review/service.conf; echo invented >> review/text-files.txt')
        lab.expect([2], 'extra settings and invented paths fail')


def permissions():
    with Lab('lesson-4-linux-permissions') as lab:
        lab.solve('cd permissions-lab; chmod u+x script.sh')
        lab.expect([], 'owner execute alone leaves unwanted other access')
        lab.solve('cd permissions-lab; chmod u=rwx,g=r,o= script.sh; chmod 640 report.txt; chmod 600 secrets.env')
        lab.expect([1, 2], 'exact symbolic and numeric modes accepted')
        lab.solve('cd permissions-lab; sudo chgrp webteam shared')
        lab.expect([1, 2], 'shared directory needs both group and permissions')
        lab.solve('cd permissions-lab; chmod 770 shared; sudo chown deploy:webteam release')
        lab.expect([1, 2, 3], 'top-level ownership alone is insufficient')
        lab.solve('cd permissions-lab; sudo chown -R deploy:webteam release; chmod -R 750 webroot')
        lab.expect([1, 2, 3, 4], 'recursive executable mode on data files rejected')
        lab.solve('cd permissions-lab; chmod 600 webroot/readme.txt webroot/html/index.html; chmod -R u=rwX,g=rX,o= webroot; umask 027; umask > mask.txt')
        lab.expect([1, 2, 3, 4, 5], 'conditional execute works but saved mask alone is insufficient')
        lab.solve('cd permissions-lab; umask 022; touch private.txt; mkdir private-dir')
        lab.expect([1, 2, 3, 4, 5], 'wrong creation defaults rejected')
        lab.solve('cd permissions-lab; rm private.txt; rmdir private-dir; umask 027; umask > mask.txt; touch private.txt; mkdir private-dir')
        lab.expect([1, 2, 3, 4, 5, 6], 'complete solution with fresh umask objects')
        lab.expect([1, 2, 3, 4, 5, 6], 'validation preserves completed state')
        lab.solve('cd permissions-lab; sudo sh -c "echo changed > release/config/app.conf"; echo changed > webroot/readme.txt; echo changed > report.txt')
        lab.expect([1, 3, 6], 'correct modes and owners do not excuse altered contents')
        lab.solve('cd permissions-lab; rm script.sh private.txt; ln -s /bin/bash script.sh; mkdir private.txt; chmod 640 private.txt')
        lab.expect([3], 'symlink replacements and wrong object types rejected')

    with Lab('lesson-4-linux-permissions', challenge=True) as lab:
        lab.solve('cd permission-review; chmod 640 service.conf; chmod 750 app app/run.sh; chmod 600 app/secrets.env')
        lab.expect([], 'challenge needs correct ownership as well as modes')
        lab.solve('cd permission-review; sudo chown root:webteam service.conf; sudo chown -R deploy:webteam app')
        lab.expect([1, 2], 'challenge ownership and modes accepted')
        lab.solve('cd permission-review; umask 077; umask > mask.txt; touch notes.txt; mkdir notes')
        lab.expect([1, 2, 3], 'complete challenge solution')
        lab.solve('cd permission-review; sudo chmod 640 app/secrets.env; chmod 644 notes.txt')
        lab.expect([1], 'excess access fails previously completed tasks')


def advanced_permissions():
    with Lab('lesson-5-advanced-permissions') as lab:
        lab.solve('cd advanced-lab; chmod 644 report.txt')
        lab.expect([], 'world-readable mode is not a named ACL')
        lab.solve('cd advanced-lab; chmod 600 report.txt; setfacl -m u:reviewer:r-- report.txt; setfacl -m m::rw- edit.txt')
        lab.expect([1, 2], 'named access and mask repair')
        lab.solve('cd advanced-lab; sudo -u reviewer test -r report.txt; sudo -u reviewer test -w edit.txt')
        lab.solve('cd advanced-lab; setfacl -m d:u::rwx,d:u:reviewer:r-x,d:g::---,d:m::r-x,d:o::--- drafts')
        lab.expect([1, 2], 'default ACL without a new child remains incomplete')
        lab.solve('cd advanced-lab; touch drafts/new.txt; sudo chgrp webteam team; touch team/new.txt')
        lab.expect([1, 2, 3], 'default inheritance works; group assignment alone is insufficient')
        lab.solve('cd advanced-lab; sudo chmod 2770 team')
        lab.expect([1, 2, 3], 'setgid does not repair an existing child group')
        lab.solve('cd advanced-lab; rm team/new.txt; touch team/new.txt; sudo chmod 1777 dropbox; chmod u-s tool; chattr +d cache.txt')
        lab.expect([1, 2, 3, 4, 5, 6, 7], 'complete standard solution')
        lab.expect([1, 2, 3, 4, 5, 6, 7], 'repeated validation preserves state')
        lab.solve('cd advanced-lab; if rm dropbox/teammate.txt 2>/dev/null; then exit 1; fi; sudo -u reviewer test -r drafts/new.txt')
        lab.solve('cd advanced-lab; chmod g-w edit.txt; echo changed > cache.txt; chmod 770 team')
        lab.expect([1, 3, 5, 6], 'mask regression, lost setgid and changed contents fail')
        lab.solve('cd advanced-lab; rm report.txt; ln -s edit.txt report.txt; rm tool; mkdir tool; chmod 755 tool')
        lab.expect([3, 5], 'symlinks and directories cannot replace regular files')

    with Lab('lesson-5-advanced-permissions', challenge=True) as lab:
        lab.solve('cd advanced-review; setfacl -m u:reviewer:rw-,m::r-- review.txt; sudo chgrp webteam shared; sudo chmod 2770 shared; touch shared/new.txt')
        lab.expect([], 'challenge rejects restricted mask and missing sticky bit')
        lab.solve('cd advanced-review; setfacl -m m::rw- review.txt; sudo chmod 3770 shared; chattr -d archive.txt')
        lab.expect([1, 2, 3], 'complete challenge solution')
        lab.solve('cd advanced-review; echo changed > archive.txt; setfacl -m o::r-- review.txt')
        lab.expect([2], 'excess access and changed content rejected')


def users():
    with Lab('lesson-6-users-groups') as lab:
        lab.solve('sudo useradd -M -s /bin/bash deploy')
        lab.expect([], 'account record without actual home rejected')
        lab.solve('sudo mkdir /home/deploy; sudo chown deploy:deploy /home/deploy')
        lab.expect([1], 'home exists with correct owner and shell')
        lab.solve('sudo groupadd webteam; sudo usermod -aG webteam deploy')
        lab.expect([1], 'supplementary membership cannot replace primary group requirement')
        lab.solve('sudo usermod -g webteam deploy; sudo usermod -aG reviewers deploy')
        lab.expect([1, 2], 'primary and supplementary membership both correct')
        lab.solve('sudo -u deploy id; sudo -u deploy test "$(sudo -u deploy id -gn)" = webteam')
        lab.solve('sudo touch /etc/sudoers.d/deploy; sudo chmod 440 /etc/sudoers.d/deploy')
        lab.expect([1, 2], 'empty sudoers filename grants nothing')
        lab.solve("printf '%s\n' 'deploy ALL=(ALL) NOPASSWD: ALL' | sudo tee /etc/sudoers.d/deploy >/dev/null")
        lab.expect([1, 2], 'unrestricted sudo rejected')
        lab.solve("printf '%s\n' 'deploy ALL=(root) NOPASSWD: /usr/bin/whoami' | sudo tee /etc/sudoers.d/deploy >/dev/null; sudo useradd -M -s /usr/sbin/nologin appuser")
        lab.expect([1, 2, 3], 'regular UID with nologin is not a system account')
        lab.solve('test "$(sudo -u deploy sudo -n /usr/bin/whoami)" = root; if sudo -u deploy sudo -n /usr/bin/id 2>/dev/null; then exit 1; fi')
        lab.solve('sudo userdel appuser; sudo useradd -r -M -s /usr/sbin/nologin appuser; sudo usermod -L contractor')
        lab.expect([1, 2, 3, 4], 'password lock alone is insufficient')
        lab.solve('sudo usermod -U returning')
        lab.expect([1, 2, 3, 4, 5], 'password unlock leaves expired account untouched')
        lab.solve('sudo chage -M 90 -W 7 returning')
        lab.expect([1, 2, 3, 4, 5], 'correct password aging still needs expiration cleared')
        lab.solve('sudo chage -E -1 returning; sudo chage -l returning; sudo groupmod -n ops legacyops')
        lab.expect([1, 2, 3, 4, 5, 6, 7], 'aging and group rename accepted')
        lab.solve('sudo userdel retired')
        lab.expect([1, 2, 3, 4, 5, 6, 7], 'unused group must also be removed')
        lab.solve('sudo groupdel retiredteam')
        lab.expect(list(range(1, 9)), 'complete standard solution')
        lab.expect(list(range(1, 9)), 'repeated validation preserves results')
        lab.solve('sudo usermod -aG sudo deploy')
        lab.expect([1, 2, 4, 5, 6, 7, 8], 'additional effective sudo permission rejected')
        lab.solve('sudo gpasswd -d deploy sudo; sudo usermod -s /bin/false appuser')
        lab.expect(list(range(1, 9)), 'alternative non-login shell accepted')
        lab.solve('sudo mkdir /home/appuser; sudo passwd -u contractor; sudo passwd -l returning; sudo chage -W 5 returning')
        lab.expect([1, 2, 3, 7, 8], 'home creation and password-policy regressions rejected')
        lab.solve('sudo rmdir /home/appuser; sudo passwd -l contractor; sudo passwd -u returning; sudo chage -W 7 returning')
        lab.expect(list(range(1, 9)), 'alternative password commands restore completion')
        lab.solve('sudo sh -c "echo changed > /home/retired/handover.txt"; sudo groupmod -g 8765 ops')
        lab.expect([1, 2, 3, 4, 5, 6], 'retained data damage and changed GID rejected')
        lab.solve('sudo usermod -G webteam deploy; sudo chmod 644 /etc/sudoers.d/deploy')
        lab.expect([1, 4, 5, 6], 'lost supplementary membership and unsafe sudo file mode rejected')

    with Lab('lesson-6-users-groups', challenge=True) as lab:
        lab.solve('sudo groupadd ops; sudo useradd -m -s /bin/bash staging; sudo usermod -aG ops,auditors staging')
        lab.expect([], 'challenge distinguishes primary from supplementary groups')
        lab.solve('sudo usermod -g ops staging; sudo useradd -M -s /usr/sbin/nologin svcuser')
        lab.expect([1], 'challenge rejects regular account disguised with nologin')
        lab.solve('sudo userdel svcuser; sudo useradd -r -M -s /usr/sbin/nologin svcuser; sudo touch /etc/sudoers.d/staging; sudo chmod 440 /etc/sudoers.d/staging')
        lab.expect([1, 2], 'challenge rejects empty sudoers file')
        lab.solve("printf '%s\n' 'staging ALL=(ALL) NOPASSWD: ALL' | sudo tee /etc/sudoers.d/staging >/dev/null")
        lab.expect([1, 2], 'challenge rejects unrestricted sudo')
        lab.solve("printf '%s\n' 'staging ALL=(root) NOPASSWD: /usr/bin/whoami' | sudo tee /etc/sudoers.d/staging >/dev/null; sudo usermod -U returning; sudo chage -M 60 -W 10 returning")
        lab.expect([1, 2, 3], 'challenge password unlock does not clear account expiration')
        lab.solve('sudo chage -E -1 returning; test "$(sudo -u staging sudo -n /usr/bin/whoami)" = root; if sudo -u staging sudo -n /usr/bin/id 2>/dev/null; then exit 1; fi')
        lab.expect([1, 2, 3, 4], 'complete challenge solution and actual restricted command execution')
        lab.expect([1, 2, 3, 4], 'repeat challenge validation')
        lab.solve('sudo usermod -aG sudo staging; sudo usermod -s /bin/bash svcuser; sudo chage -E 2000-01-01 returning')
        lab.expect([1], 'challenge catches broader sudo, login shell, and renewed expiration')



def packages():
    with Lab('lesson-7-package-management') as lab:
        lab.solve("sudo sed -i 's/Enabled: no/Enabled: yes/' /etc/apt/sources.list.d/learnops.sources; if sudo apt-get update > /tmp/update.log 2>&1; then exit 1; fi")
        lab.expect([], 'repository without its trusted key is rejected')
        lab.solve('sudo install -m 644 /opt/package-materials/learnops-lab.gpg /etc/apt/keyrings/learnops-lab.gpg')
        lab.expect([], 'source and key alone do not refresh the index')
        lab.solve('sudo apt-get update; apt-cache policy learnops-tool; apt-cache depends learnops-tool')
        lab.expect([1], 'signed local repository refreshed without network')
        lab.solve('sudo apt-get install -y learnops-tool=1.0')
        lab.expect([1], 'older installed version does not satisfy requested version')
        lab.solve('sudo apt-get install -y learnops-tool=2.0; test "$(learnops-tool)" = "learnops-tool 2.0"; test "$(learnops-runtime)" = "learnops-runtime 1.0"; dpkg -S /usr/bin/learnops-tool; dpkg -L learnops-tool')
        lab.expect([1, 2], 'real installation resolves dependency and commands execute')
        lab.solve('sudo apt-get install --only-upgrade -y learnops-agent; test "$(learnops-agent)" = "learnops-agent 2.0"')
        lab.expect([1, 2, 3], 'existing package upgraded')
        lab.solve("printf 'learnops-tool 1.0\n' > tool-package.txt")
        lab.expect([1, 2, 3], 'stale inventory rejected')
        lab.solve("dpkg-query -W -f='${Package} ${Version}\\n' learnops-tool > tool-package.txt")
        lab.expect([1, 2, 3, 4], 'installed name and version saved')
        lab.solve('sudo rm /usr/bin/learnops-retired')
        lab.expect([1, 2, 3, 4], 'deleting an executable does not remove its package')
        lab.solve('sudo apt-get remove -y learnops-retired learnops-obsolete')
        lab.expect([1, 2, 3, 4, 5], 'remove preserves configuration and is not purge')
        lab.solve('sudo apt-get purge -y learnops-obsolete; sudo apt-get check; audit=$(sudo dpkg --audit); test -z "$audit"')
        lab.expect([1, 2, 3, 4, 5, 6], 'complete standard solution')
        lab.expect([1, 2, 3, 4, 5, 6], 'repeated validation preserves results')
        lab.solve("printf 'extra\n' >> tool-package.txt; sudo sh -c 'echo changed >> /usr/bin/learnops-tool'; sudo sh -c 'echo changed >> /etc/learnops-retired.conf'")
        lab.expect([1, 3, 6], 'modified package content, extra inventory, and changed config rejected')
        lab.solve("echo 'Trusted: yes' | sudo tee -a /etc/apt/sources.list.d/learnops.sources >/dev/null")
        lab.expect([3, 6], 'signature bypass is not an accepted source configuration')

    with Lab('lesson-7-package-management', challenge=True) as lab:
        lab.solve('audit=$(sudo dpkg --audit); test -n "$audit"; test "$(dpkg-query -W -f=\'${Status}\' learnops-report)" = "install ok unpacked"; if sudo dpkg --configure -a > /tmp/configure.log 2>&1; then exit 1; fi')
        lab.expect([], 'configure alone cannot fetch missing dependencies')
        lab.solve("sudo install -m 644 /opt/package-materials/learnops-lab.gpg /etc/apt/keyrings/learnops-lab.gpg; sudo sed -i 's/Enabled: no/Enabled: yes/' /etc/apt/sources.list.d/learnops.sources; sudo apt-get update")
        lab.expect([1], 'challenge repository ready but package remains broken')
        lab.solve('sudo apt-get --fix-broken install -y; sudo apt-get check; audit=$(sudo dpkg --audit); test -z "$audit"; test "$(learnops-report)" = "learnops-report 2.0"; test "$(learnops-agent)" = "learnops-agent 2.0"')
        lab.expect([1, 2], 'real dependency repair configures report and upgrades agent')
        lab.solve('sudo apt-get remove -y learnops-retired')
        lab.expect([1, 2], 'challenge removal alone leaves configuration')
        lab.solve('sudo apt-get purge -y learnops-retired')
        lab.expect([1, 2, 3], 'complete challenge solution')
        lab.expect([1, 2, 3], 'repeat challenge validation')
        lab.solve('sudo apt-get remove -y learnops-report')
        lab.expect([1, 3], 'removing the broken application is not the requested repair')
        lab.solve('sudo chmod 600 /etc/apt/keyrings/learnops-lab.gpg')
        lab.expect([3], 'key unreadable to APT is rejected even with cached indexes')



def processes():
    with Lab('lesson-8-processes-terminal-sessions') as lab:
        lab.solve('ps -ef; pstree -p; top -b -n 1 >/dev/null; pgrep -a -u learner -x lo-observer')
        lab.solve("printf '1 1\n' > process-ids.txt; touch nice.pid detached.pid detached.log")
        lab.expect([], 'invented IDs and empty answer files rejected')
        lab.solve('ps -C lo-observer -o pid=,ppid= > process-ids.txt')
        lab.expect([1], 'live PID and parent recorded')
        lab.solve('kill -CONT "$(pgrep -u learner -x lo-paused)"')
        lab.expect([1, 2], 'original stopped worker resumed')
        lab.solve('kill -STOP "$(pgrep -u learner -x lo-retired)"')
        lab.expect([1, 2], 'stopped is not terminated')
        lab.solve('kill -CONT "$(pgrep -u learner -x lo-retired)"; pkill -TERM -u learner -x lo-retired; sleep 0.1')
        lab.expect([1, 2, 3], 'targeted TERM leaves keeper alive')
        lab.solve('renice -n 5 -p "$(pgrep -u learner -x lo-batch)"')
        lab.expect([1, 2, 3], 'wrong niceness rejected')
        lab.solve('renice -n 10 -p "$(pgrep -u learner -x lo-batch)"; nice -n 5 /opt/process-lab/lo-nice 7200 </dev/null >/dev/null 2>&1 & echo $! > nice.pid; sleep 0.1')
        lab.expect([1, 2, 3, 4, 5], 'renice and nice adjust actual process priority')
        lab.solve('/opt/process-lab/lo-detached 7200 > detached.log 2>&1 < /dev/null & echo $! > detached.pid; sleep 0.1')
        lab.expect([1, 2, 3, 4, 5], 'backgrounding and log file do not imply hangup protection')
        lab.solve('kill -TERM "$(cat detached.pid)"; nohup /opt/process-lab/lo-detached 7200 > detached.log 2>&1 < /dev/null & echo $! > detached.pid; sleep 0.1')
        lab.expect([1, 2, 3, 4, 5, 6], 'nohup process has ignored hangup and correct streams')
        lab.solve('kill -HUP "$(cat detached.pid)"; sleep 0.1; kill -0 "$(cat detached.pid)"')
        lab.expect([1, 2, 3, 4, 5, 6], 'nohup survives an actual hangup signal')
        lab.solve("tmux new-session -d -s study 'exec sleep 7200'")
        lab.expect([1, 2, 3, 4, 5, 6], 'session name alone does not satisfy required pane process')
        lab.solve("tmux kill-session -t study; tmux new-session -d -s study 'exec /opt/process-lab/lo-session 7200'; sleep 0.1")
        lab.expect([1, 2, 3, 4, 5, 6, 7], 'complete standard solution')
        process_terminal_checks(lab)
        lab.expect([1, 2, 3, 4, 5, 6, 7], 'PTY job-control checks leave completed tasks intact')
        lab.solve('kill -STOP "$(cat nice.pid)"; kill -TERM "$(cat detached.pid)"; tmux kill-session -t study; sleep 0.1')
        lab.expect([1, 2, 3, 4], 'stopped, dead, and destroyed session regressions rejected')
        lab.solve('pkill -TERM -u learner -x lo-keeper; sleep 0.1; echo 0 >> process-ids.txt; kill -STOP "$(pgrep -u learner -x lo-paused)"')
        lab.expect([4], 'extra ID fields, collateral termination, and restopped worker rejected')

    with Lab('lesson-8-processes-terminal-sessions', challenge=True) as lab:
        lab.solve('pkill -TERM -u learner -x lo-stale; sleep 0.1; renice -n 12 -p "$(pgrep -u learner -x lo-paused)"')
        lab.expect([1], 'correct priority without resuming remains incomplete')
        lab.solve('kill -CONT "$(pgrep -u learner -x lo-paused)"')
        lab.expect([1, 2], 'resumed process at requested niceness')
        lab.solve('nohup nice -n 5 /opt/process-lab/lo-review 7200 > review.log 2>&1 < /dev/null & echo $! > review.pid; sleep 0.1')
        lab.expect([1, 2], 'challenge rejects wrong background priority')
        lab.solve('renice -n 8 -p "$(cat review.pid)"; kill -HUP "$(cat review.pid)"; sleep 0.1')
        lab.expect([1, 2, 3], 'challenge checks priority and actual hangup survival')
        lab.solve("tmux new-session -d -s review 'exec /opt/process-lab/lo-session 7200'; sleep 0.1")
        lab.expect([1, 2, 3, 4], 'complete challenge solution')
        lab.expect([1, 2, 3, 4], 'repeated validation does not alter processes')
        lab.solve('kill -TERM "$(cat review.pid)"; sleep 0.1; rm review.pid; ln -s /dev/null review.pid; tmux kill-session -t review')
        lab.expect([1, 2], 'symlink PID answer and destroyed session rejected')
        lab.solve('pkill -TERM -u learner -x lo-paused; /opt/process-lab/lo-paused 7200 </dev/null >/dev/null 2>&1 & sleep 0.1')
        lab.expect([1], 'replacement process does not count as resuming the original')


def process_terminal_checks(lab):
    """Exercise real Ctrl+Z, bg/fg, Ctrl+C, and tmux detach through a PTY."""
    import pty
    import select
    import time
    master, slave = pty.openpty()
    terminal = subprocess.Popen(['docker', 'exec', '-it', '--user=learner',
                                 '--env=TERM=xterm-256color', '--env=PS1=LAB8> ', lab.id,
                                 'bash', '--noprofile', '--norc', '-i'],
                                stdin=slave, stdout=slave, stderr=slave, close_fds=True)
    os.close(slave)
    pending = bytearray()

    def until(marker, timeout=8):
        deadline = time.monotonic() + timeout
        while marker not in pending:
            if time.monotonic() >= deadline:
                raise AssertionError(f'PTY timeout waiting for {marker!r}: {bytes(pending)!r}')
            ready, _, _ = select.select([master], [], [], 0.1)
            if ready:
                pending.extend(os.read(master, 65536))
        end = pending.index(marker) + len(marker)
        result = bytes(pending[:end])
        del pending[:end]
        return result

    def command(text):
        os.write(master, text.encode() + b'\n')
        return until(b'LAB8> ')

    try:
        until(b'LAB8> ')
        command('sleep 7200 &')
        assert b'Running' in command('jobs -l')
        os.write(master, b'fg %1\n')
        until(b'sleep 7200')
        os.write(master, b'\x1a')
        assert b'Stopped' in until(b'LAB8> ')
        assert b'Stopped' in command('jobs -l')
        command('bg %1')
        assert b'Running' in command('jobs -l')
        os.write(master, b'fg %1\n')
        until(b'sleep 7200')
        os.write(master, b'\x03')
        until(b'LAB8> ')
        assert b'sleep 7200' not in command('jobs -l')
        os.write(master, b'tmux attach-session -t study\n')
        deadline = time.monotonic() + 5
        while True:
            attached = docker('exec', '--user=learner', lab.id, 'tmux', 'display-message', '-p', '-t', '=study:', '#{session_attached}').stdout.strip()
            if attached == '1':
                break
            assert time.monotonic() < deadline, 'tmux did not attach'
            time.sleep(0.05)
        lab.expect([1, 2, 3, 4, 5, 6], 'attached tmux session must be detached to complete task')
        os.write(master, b'\x02d')
        until(b'LAB8> ')
        os.write(master, b'exit\n')
        terminal.wait(timeout=5)
        assert terminal.returncode == 0
        print('PASS real PTY foreground/background transitions, Ctrl+Z, Ctrl+C, tmux attach and detach', flush=True)
    finally:
        os.close(master)
        if terminal.poll() is None:
            terminal.terminate()
            terminal.wait(timeout=5)



def systemd_boot():
    root = 'ROOT="$HOME/workspace/system-root"\n'
    worker = '"$ROOT/etc/systemd/system/learnops-worker.service"'
    reporter = '"$ROOT/etc/systemd/system/learnops-reporter.service.d/override.conf"'
    with Lab('lesson-9-boot-process-systemd') as lab:
        lab.solve(root + 'systemctl --root="$ROOT" enable learnops-worker.service')
        lab.expect([], 'enabling the broken worker does not repair it')
        lab.solve(root + f"sed -i 's@User=root@User=learner@;s@missing-worker 60@sleep 7200@;s@Restart=no@Restart=on-failure@;s@WantedBy=graphical.target@WantedBy=multi-user.target@' {worker}")
        lab.expect([1], 'repair is separate from correct enablement')
        lab.solve(root + 'systemctl --root="$ROOT" disable learnops-worker.service\nsystemctl --root="$ROOT" enable learnops-worker.service')
        lab.expect([1, 2], 'worker verified and enabled for the correct target')
        lab.solve(root + 'systemctl --root="$ROOT" disable learnops-retired.service')
        lab.expect([1, 2, 3], 'retired service disabled with vendor unit preserved')
        lab.solve(root + 'systemctl --root="$ROOT" mask learnops-debug.service')
        lab.expect([1, 2, 3, 4], 'debug service actually masked')
        lab.solve(root + 'systemctl --root="$ROOT" set-default multi-user.target')
        lab.expect([1, 2, 3, 4, 5], 'default target changed without starting a service')
        lab.solve(root + f'''mkdir -p "$ROOT/etc/systemd/system/learnops-reporter.service.d"
printf '[Service]\\nExecStart=/usr/bin/sleep 900\\nRestart=on-failure\\n' > {reporter}
''')
        lab.expect([1, 2, 3, 4, 5], 'drop-in missing the ExecStart reset is rejected')
        # Check the actual systemd parser independently of our task assertions.
        result = docker('exec', '--user=learner', lab.id, 'systemd-analyze', '--root=/home/learner/workspace/system-root', '--man=no', '--generators=no', 'verify', 'learnops-reporter.service', check=False)
        assert result.returncode != 0 and 'more than one ExecStart' in result.stderr, result
        lab.solve(root + f"sed -i '/^ExecStart=/i ExecStart=' {reporter}")
        lab.expect([1, 2, 3, 4, 5, 6], 'standard lab complete using real offline systemd tools')
        lab.solve(root + 'cp "$ROOT/usr/lib/systemd/system/learnops-reporter.service" ~/workspace/reporter.bak\nsed -i s/60/900/ "$ROOT/usr/lib/systemd/system/learnops-reporter.service"')
        lab.expect([1, 2, 3, 4, 5], 'editing the vendor reporter cannot substitute for a drop-in')
        lab.solve(root + f'''cp ~/workspace/reporter.bak "$ROOT/usr/lib/systemd/system/learnops-reporter.service"
sed -i 's@ExecStart=/usr/bin/sleep 7200@ExecStart=/usr/bin/missing 7200@' {worker}
''')
        lab.expect([3, 4, 5, 6], 'enabled but invalid worker cannot earn credit')
        lab.solve(root + f"sed -i 's@/usr/bin/missing 7200@/usr/bin/sleep 7200@' {worker}\n" + 'mkdir -p "$ROOT/etc/systemd/system/service.d"\nprintf "[Service]\\nUser=root\\n" > "$ROOT/etc/systemd/system/service.d/override.conf"')
        lab.expect([], 'unexpected global overrides cannot bypass the exercise settings')
        lab.solve(root + 'rm "$ROOT/etc/systemd/system/service.d/override.conf"\nrmdir "$ROOT/etc/systemd/system/service.d"\nrm "$ROOT/usr/bin/sleep"\nprintf "#!/bin/sh\\nexit 0\\n" > "$ROOT/usr/bin/sleep"\nchmod +x "$ROOT/usr/bin/sleep"')
        lab.expect([], 'replacement executable rejected even though it exists and is executable')
        lab.solve(root + 'cp /usr/bin/sleep "$ROOT/usr/bin/sleep"')
        lab.expect([1, 2, 3, 4, 5, 6], 'restoring the real fixture restores completion')
    with Lab('lesson-9-boot-process-systemd', challenge=True) as lab:
        lab.solve(root + '''sed -i 's@User=root@User=learner@;s@missing-worker 60@sleep 3600@;s@Restart=no@Restart=on-failure@;s@WantedBy=graphical.target@WantedBy=multi-user.target@' "$ROOT/etc/systemd/system/learnops-collector.service"
systemctl --root="$ROOT" enable learnops-collector.service
''')
        lab.expect([1], 'challenge collector repaired and enabled')
        lab.solve(root + '''systemctl --root="$ROOT" disable learnops-legacy.service
systemctl --root="$ROOT" mask learnops-debug.service
''')
        lab.expect([1, 2], 'legacy retired and debug blocked without changing keeper')
        lab.solve(root + f'''mkdir -p "$ROOT/etc/systemd/system/learnops-reporter.service.d"
printf '[Service]\\nExecStart=\\nExecStart=/usr/bin/sleep 1200\\nRestart=on-failure\\n' > {reporter}
''')
        lab.expect([1, 2, 3], 'challenge override uses its own required duration')
        lab.solve(root + 'systemctl --root="$ROOT" set-default multi-user.target')
        lab.expect([1, 2, 3, 4], 'challenge completed')
        lab.solve(root + 'systemctl --root="$ROOT" disable learnops-keeper.service')
        lab.expect([1, 3, 4], 'disabling the keeper is not a valid recovery')
        lab.solve(root + 'systemctl --root="$ROOT" enable learnops-keeper.service\ncp "$ROOT/usr/lib/systemd/system/learnops-legacy.service" ~/workspace/legacy.bak\nrm "$ROOT/usr/lib/systemd/system/learnops-legacy.service"')
        lab.expect([1, 3, 4], 'deleting legacy is not equivalent to disabling it')
        lab.solve(root + 'cp ~/workspace/legacy.bak "$ROOT/usr/lib/systemd/system/learnops-legacy.service"\nsystemctl --root="$ROOT" unmask learnops-debug.service')
        lab.expect([1, 3, 4], 'unmasking debug invalidates recovery')
        lab.solve(root + f'''systemctl --root="$ROOT" mask learnops-debug.service
sed -i s/1200/900/ {reporter}
''')
        lab.expect([1, 2, 4], 'copying the standard override does not satisfy the challenge')
        lab.solve(root + f'sed -i s/900/1200/ {reporter}')
        lab.expect([1, 2, 3, 4], 'challenge remains complete after corrections')


def logs_rotation():
    def policy(lab, challenge=False):
        filename = 'rotation.conf' if challenge else 'logrotate.conf'
        log = 'worker.log' if challenge else 'app.log'
        settings = ('weekly', '2', 'nodelaycompress', '0600') if challenge else ('daily', '3', 'delaycompress', '0640')
        frequency, count, compression, mode = settings
        lab.solve(f'''cat > ~/workspace/{filename} <<'POLICY'
/home/learner/workspace/logs/{log} {{
    {frequency}
    rotate {count}
    compress
    {compression}
    missingok
    notifempty
    create {mode} learner learner
}}
POLICY
''')
    standard_rotate = 'logrotate -v -f -s ~/workspace/logrotate.state ~/workspace/logrotate.conf'
    challenge_rotate = 'logrotate -v -f -s ~/workspace/rotation.state ~/workspace/rotation.conf'
    with Lab('lesson-10-logs-log-rotation') as lab:
        lab.solve('touch ~/workspace/errors.txt ~/workspace/archive-errors.txt ~/workspace/journal-errors.txt')
        lab.expect([], 'empty answer files do not count as evidence')
        lab.solve("grep -n ' ERROR ' /opt/log-lab/application.log > ~/workspace/errors.txt")
        lab.expect([], 'line-number-prefixed evidence is not the requested record')
        lab.solve("grep ' ERROR ' /opt/log-lab/application.log > ~/workspace/errors.txt\nzgrep ' ERROR ' /opt/log-lab/application.log.1.gz > ~/workspace/archive-errors.txt")
        lab.expect([1, 2], 'current and compressed text records extracted')
        broad = "journalctl --file=/opt/log-lab/events.journal -p warning --since '2026-01-15 10:00:00 UTC' --until '2026-01-15 10:10:00 UTC' --utc --no-pager -o cat"
        lab.solve(broad + ' > ~/workspace/journal-errors.txt')
        lab.expect([1, 2], 'unrelated journal unit must be excluded')
        lab.solve(broad + ' -u learnops-api.service > ~/workspace/journal-errors.txt')
        lab.expect([1, 2, 3], 'real binary journal filtered by unit priority and inclusive UTC window')
        lab.solve('journalctl --file=/opt/log-lab/events.journal --verify >/dev/null\njournalctl --file=/opt/log-lab/events.journal --list-boots --no-pager > ~/workspace/boots.txt')
        boots = docker('exec', '--user=learner', lab.id, 'cat', '/home/learner/workspace/boots.txt').stdout
        assert '1' * 32 in boots and '2' * 32 in boots, boots
        policy(lab)
        lab.expect([1, 2, 3, 4], 'valid policy alone does not prove rotation')
        lab.solve('logrotate -d -s ~/workspace/logrotate.state ~/workspace/logrotate.conf')
        lab.expect([1, 2, 3, 4], 'debug mode leaves logs and state unchanged')
        lab.solve('test ! -e ~/workspace/logrotate.state\ntest ! -e ~/workspace/logs/app.log.1\ncmp /opt/log-lab/application.log ~/workspace/logs/app.log')
        lab.solve(standard_rotate)
        lab.expect([1, 2, 3, 4, 5], 'first real rotation preserves original content and creates correct active file')
        lab.solve("printf 'wrong-marker\\n' >> ~/workspace/logs/app.log\n" + standard_rotate)
        lab.expect([1, 2, 3, 4, 5], 'wrong marker fails only the second-rotation task while original evidence remains preserved')
        lab.solve("printf 'after-first-rotation\\n' > ~/workspace/logs/app.log.1")
        lab.expect([1, 2, 3, 4, 5, 6], 'delayed compression retains original and new evidence in separate generations')
        lab.expect([1, 2, 3, 4, 5, 6], 'repeated validation does not rotate or mutate logs')
        lab.solve('chmod 666 ~/workspace/logs/app.log')
        lab.expect([1, 2, 3, 4], 'world-writable active log rejected')
        lab.solve('chmod 640 ~/workspace/logs/app.log\ncp ~/workspace/logs/app.log.2.gz ~/workspace/archive.bak\nprintf invalid > ~/workspace/logs/app.log.2.gz')
        lab.expect([1, 2, 3, 4], 'fake gzip archive rejected without validator crash')
        lab.solve("python3 - <<'CORRUPT'\nfrom pathlib import Path\np=Path('/home/learner/workspace/archive.bak')\ndata=bytearray(p.read_bytes())\ndata[10]=255\nPath('/home/learner/workspace/logs/app.log.2.gz').write_bytes(data)\nCORRUPT")
        lab.expect([1, 2, 3, 4], 'malformed deflate payload fails cleanly without truncating task results')
        lab.solve('cp ~/workspace/archive.bak ~/workspace/logs/app.log.2.gz\ncp ~/workspace/errors.txt ~/workspace/errors.bak\nrm ~/workspace/errors.txt\nln -s errors.bak ~/workspace/errors.txt')
        lab.expect([2, 3, 4, 5, 6], 'symlink evidence rejected')
        lab.solve('rm ~/workspace/errors.txt\ncp ~/workspace/errors.bak ~/workspace/errors.txt\nprintf "    rotate 0\\n" >> ~/workspace/logrotate.conf')
        lab.expect([1, 2, 3], 'extra retention override invalidates the policy and rotation result')
        policy(lab)
        lab.solve('cp ~/workspace/logrotate.state ~/workspace/state.bak\nprintf "logrotate state -- version 2\\n" > ~/workspace/logrotate.state')
        lab.expect([1, 2, 3, 4], 'empty state header is not a rotation record')
        lab.solve('cp ~/workspace/state.bak ~/workspace/logrotate.state')
        lab.expect([1, 2, 3, 4, 5, 6], 'standard lab restored to complete')
    # Complete from a fresh setup using only the documented workflow.
    with Lab('lesson-10-logs-log-rotation') as lab:
        policy(lab)
        lab.solve(standard_rotate + "\nprintf 'after-first-rotation\\n' >> ~/workspace/logs/app.log\n" + standard_rotate)
        lab.expect([4, 5, 6], 'documented two-rotation workflow works without repairing any archive')
    with Lab('lesson-10-logs-log-rotation', challenge=True) as lab:
        lab.solve("grep ' ERROR ' /opt/log-lab/worker.log > ~/workspace/incident-errors.txt\nzgrep ' ERROR ' /opt/log-lab/worker.log.1.gz >> ~/workspace/incident-errors.txt")
        lab.expect([], 'challenge evidence must preserve chronological source order')
        lab.solve("zgrep ' ERROR ' /opt/log-lab/worker.log.1.gz > ~/workspace/incident-errors.txt\ngrep ' ERROR ' /opt/log-lab/worker.log >> ~/workspace/incident-errors.txt")
        lab.expect([1], 'challenge combines archived and current errors')
        query = "journalctl --file=/opt/log-lab/events.journal -u learnops-worker.service --since '2026-01-15 11:00:00 UTC' --until '2026-01-15 11:10:00 UTC' --utc --no-pager -o cat"
        lab.solve(query + ' -p warning > ~/workspace/incident-journal.txt')
        lab.expect([1], 'standard warning threshold includes an unwanted challenge record')
        lab.solve(query + ' -p err > ~/workspace/incident-journal.txt')
        lab.expect([1, 2], 'challenge journal uses its own unit window and severity')
        policy(lab, challenge=True)
        lab.expect([1, 2], 'repaired policy without rotation remains incomplete')
        lab.solve(challenge_rotate)
        lab.expect([1, 2, 3], 'challenge uses immediate compression and restrictive permissions')
        lab.solve("printf 'retry-complete\\n' >> ~/workspace/logs/worker.log\n" + challenge_rotate)
        lab.expect([1, 2, 3, 4], 'challenge complete with two intact compressed generations')
        lab.solve('chmod 640 ~/workspace/logs/worker.log')
        lab.expect([1, 2], 'standard active-file mode does not satisfy the challenge')
        lab.solve('chmod 600 ~/workspace/logs/worker.log\ncp ~/workspace/logs/worker.log.1.gz ~/workspace/marker.bak\nprintf wrong | gzip > ~/workspace/logs/worker.log.1.gz')
        lab.expect([1, 2, 3], 'wrong compressed marker fails only its task while original evidence remains preserved')
        lab.solve('cp ~/workspace/marker.bak ~/workspace/logs/worker.log.1.gz')
        lab.expect([1, 2, 3, 4], 'challenge restored and stable on repeated validation')


def disks_filesystems_mounting():
    def partition(lab, label, size):
        lab.solve("printf 'label: " + label + "\\nunit: sectors\\n\\nstart=2048, size=" + str(size) + "MiB, type=L\\n' > layout.txt; sfdisk disk.img < layout.txt")
    def plan(lab, challenge=False):
        img, target, kind, options, check = ('archive.img','archive','xfs','nodev,ro,nosuid','0') if challenge else ('data.img','data','ext4','nodev,defaults,nosuid','2')
        lab.solve('printf "# Storage plan\\nUUID=%s /home/learner/workspace/mnt/' + target + ' ' + kind + ' ' + options + ' 0 ' + check + '\\n" "$(blkid -p -s UUID -o value ' + img + ')" > fstab')

    with Lab('lesson-11-disks-filesystems-mounting') as lab:
        lab.solve('touch reference-type.txt root-type.txt fstab')
        lab.expect([], 'empty answer files do not pass')
        lab.solve('blkid -p -s TYPE -o value /opt/storage-lab/reference.img > reference-type.txt; findmnt -n -o FSTYPE --target / > root-type.txt')
        lab.expect([1, 6], 'real image probe and current mount inspection')
        partition(lab,'dos',64)
        lab.expect([1, 6], 'MBR does not satisfy GPT requirement')
        partition(lab,'gpt',32)
        lab.expect([1, 6], 'wrong partition size rejected')
        partition(lab,'gpt',64)
        lab.solve('mkfs.ext4 -q -L WRONG data.img; mkdir -p mnt/data')
        lab.expect([1, 2, 4, 6], 'valid filesystem with wrong label rejected')
        lab.solve('mkfs.ext4 -q -F -L LABDATA data.img')
        lab.expect([1, 2, 3, 4, 6], 'filesystem and mount directory do not imply a mount plan')
        plan(lab)
        lab.expect([1, 2, 3, 4, 5, 6], 'complete solution; comments and reordered options accepted')
        lab.expect([1, 2, 3, 4, 5, 6], 'repeated validation is read-only')
        lab.solve('findmnt --fstab --tab-file fstab; cp fstab fstab.good; cat fstab.good >> fstab')
        lab.expect([1, 2, 3, 4, 6], 'duplicate entries rejected')
        lab.solve('cp fstab.good fstab; mkfs.ext4 -q -F -L LABDATA data.img')
        lab.expect([1, 2, 3, 4, 6], 'reformatting invalidates a stale UUID plan')
        plan(lab)
        lab.solve('touch mnt/data/hidden.txt')
        lab.expect([1, 2, 3, 6], 'nonempty mount target fails directory and plan tasks')
        lab.solve('rm mnt/data/hidden.txt; mv data.img saved.img; ln -s saved.img data.img; rm reference-type.txt; ln -s /etc/hostname reference-type.txt')
        lab.expect([2, 4, 6], 'symlink images and answer files rejected')

    with Lab('lesson-11-disks-filesystems-mounting', challenge=True) as lab:
        partition(lab,'gpt',32)
        lab.solve('mkfs.ext4 -q -L ARCHIVE archive.img; mkdir -p mnt/archive')
        lab.expect([], 'standard-style table and wrong filesystem fail challenge')
        partition(lab,'dos',32)
        lab.solve('mkfs.xfs -f -L ARCHIVE archive.img')
        lab.expect([1, 2], 'real XFS creation and MBR partitioning')
        plan(lab,True)
        lab.expect([1, 2, 3], 'complete repaired archive mount plan')
        lab.solve("sed -i 's/nodev,ro,nosuid/nodev,rw,nosuid/' fstab")
        lab.expect([1, 2], 'read-write options cannot satisfy read-only archive policy')
        plan(lab,True)
        lab.solve("sed -i 's/ 0 0$/ 0 2/' fstab")
        lab.expect([1, 2], 'Ext4 check field cannot satisfy XFS plan')
        plan(lab,True)
        lab.expect([1, 2, 3], 'restored challenge solution')


def storage_administration():
    with Lab('lesson-12-storage-administration') as lab:
        lab.solve('df -h .; df -i .; du -s -B1 /opt/storage-admin/dataset > usage.txt')
        lab.expect([1], 'real allocated-space summary')
        lab.solve("printf 'case-a=blocks\\ncase-b=blocks\\ncase-c=blocks\\n' > diagnosis.txt; printf disk-a > health-answer.txt")
        lab.expect([1], 'block-only diagnosis and overall SMART status are insufficient')
        lab.solve("printf 'case-c=quota\\ncase-a=blocks\\ncase-b=inodes\\n' > diagnosis.txt; printf disk-b > health-answer.txt")
        lab.expect([1, 2, 7], 'evidence diagnoses accept reordered case lines')
        lab.solve('lsof -nP +L1; lsof -t +L1 > holder-pid.txt')
        lab.expect([1, 2, 7], 'recording the PID without closing the process does not release space')
        lab.solve('kill -TERM "$(cat holder-pid.txt)"')
        lab.expect([1, 2, 3, 7], 'terminating the identified holder releases the deleted file')
        lab.solve("printf 'sudo lvextend -L 256M /dev/vgdata/lvapp\\nsudo resize2fs /dev/vgdata/lvapp\\n' > growth-plan.txt")
        lab.expect([1, 2, 3, 7], 'absolute LV size is not the requested increase')
        lab.solve("printf 'sudo lvextend -L +256M /dev/vgdata/lvapp\\nsudo resize2fs /dev/vgdata/lvapp\\n' > growth-plan.txt; truncate -s 64M volume.img")
        lab.expect([1, 2, 3, 4, 7], 'enlarged backing image alone does not grow the filesystem')
        lab.solve('e2fsck -fn volume.img; resize2fs volume.img; mkswap -L LABSWAP swap.img')
        lab.expect([1, 2, 3, 4, 5, 7], 'real filesystem growth preserves the data; swap still needs private permissions')
        lab.solve('chmod 600 swap.img')
        lab.expect([1, 2, 3, 4, 5, 6, 7], 'complete standard solution')
        lab.expect([1, 2, 3, 4, 5, 6, 7], 'validation preserves completed state')
        lab.solve('cp volume.img volume.saved; mkfs.ext4 -q -F volume.img')
        lab.expect([1, 2, 3, 4, 6, 7], 'reformatting is not accepted as growing existing data')
        lab.solve('cp volume.saved volume.img; mv swap.img swap.saved; ln -s swap.saved swap.img; echo extra >> usage.txt')
        lab.expect([2, 3, 4, 5, 7], 'symlink swap and extra report data rejected')

    with Lab('lesson-12-storage-administration', challenge=True) as lab:
        lab.solve('truncate -s 96M volume.img; e2fsck -fn volume.img; resize2fs volume.img; chmod 600 swap.img; mkswap -L LABSWAP swap.img')
        lab.expect([1], 'challenge growth works but standard swap label is incorrect')
        lab.solve("mkswap -L REVIEWSWAP swap.img; printf 'sudo lvextend -L +512M /dev/vgarchive/lvstore\\nsudo resize2fs /dev/vgarchive/lvstore\\n' > growth-plan.txt")
        lab.expect([1, 2], 'Ext4 tool cannot satisfy the XFS growth plan')
        lab.solve("printf '# Planned changes only\\nsudo lvextend --size +512M /dev/vgarchive/lvstore\\nsudo xfs_growfs /srv/archive\\n' > growth-plan.txt; printf 'quota=available\\nraid=healthy\\nhealth=disk-a\\n' > incident-answer.txt")
        lab.expect([1, 2, 3], 'long option and comments accepted; incorrect incident diagnosis rejected')
        lab.solve("printf 'raid=degraded\\nhealth=disk-c\\nquota=hard-limit\\n' > incident-answer.txt")
        lab.expect([1, 2, 3, 4], 'complete challenge solution')
        lab.solve("printf 'overwrite\\n' > bad.txt; debugfs -w -R 'rm /keep.txt' volume.img; debugfs -w -R 'write bad.txt /keep.txt' volume.img")
        lab.expect([2, 3, 4], 'same UUID and size with changed original contents rejected')


if __name__ == '__main__':
    basics()
    files_and_links()
    reading_editing_finding()
    permissions()
    advanced_permissions()
    users()
    packages()
    processes()
    systemd_boot()
    logs_rotation()
    disks_filesystems_mounting()
    storage_administration()
    print('All published Linux lab lifecycle tests passed.')
