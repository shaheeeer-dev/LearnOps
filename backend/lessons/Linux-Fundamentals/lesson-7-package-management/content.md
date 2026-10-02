## Learning Objectives

- Distinguish APT/dpkg from DNF/RPM and recognize YUM commands.
- Explain repositories, package indexes, dependencies, and signing keys.
- Find package information and inspect installed files and versions.
- Install, upgrade, remove, and purge packages appropriately.
- Diagnose missing packages, signature failures, interrupted installs, and dependency problems.

## Packages and Package Managers

A **package** bundles software with information such as its name, version, architecture, dependencies, and installation instructions. The package manager records what is installed and which files each package owns.

A **repository** provides packages and an index describing them. A **dependency** is another package needed for an application to work. A package manager can select the required dependencies as part of an installation.

| Distribution family | Package format | Repository-aware tools | Lower-level tool |
| --- | --- | --- | --- |
| Debian / Ubuntu | `.deb` | `apt`, `apt-get`, `apt-cache` | `dpkg` |
| Fedora / RHEL family | `.rpm` | `dnf`; `yum` on older systems or as a compatibility command | `rpm` |

Identify your system before choosing commands:

```bash
cat /etc/os-release
```

Do not mix distribution repositories or expect an RPM to install through APT. DNF and YUM behavior depends on the installed version; use `man dnf` or `yum --help` on that system. The browser terminal is Ubuntu, so its hands-on exercises use APT. DNF commands below are for an RPM-based system.

## Repositories and Signing Keys

Repositories determine where software comes from and which versions are available. Use sources intended for your distribution release and architecture.

APT source definitions live in `/etc/apt/sources.list` or files beneath `/etc/apt/sources.list.d/`. Modern `.sources` files use named fields. This is the supplied offline exercise source:

```text
Types: deb
URIs: file:/opt/learnops-repo
Suites: ./
Signed-By: /etc/apt/keyrings/learnops-lab.gpg
Enabled: no
```

| Field | Meaning |
| --- | --- |
| `Types: deb` | Binary packages |
| `URIs` | Repository location; `file:` uses local files |
| `Suites: ./` | This exercise uses a flat repository layout |
| `Signed-By` | Keyring allowed to authenticate this repository |
| `Enabled` | Whether APT should use the source |

Internet repositories commonly use release names and components instead of the flat layout. Follow the publisher's instructions rather than replacing an existing distribution source with this example.

APT verifies signed repository metadata and uses its checksums to verify downloaded package data. A valid signature establishes the publisher identity associated with a trusted key; it does not prove the software is harmless.

For this exercise, the public key is provided alongside the local repository:

```bash
sudo install -m 644 /opt/package-materials/learnops-lab.gpg /etc/apt/keyrings/learnops-lab.gpg
sudo nano /etc/apt/sources.list.d/learnops.sources
```

Change `Enabled: no` to `Enabled: yes`, keeping the other fields. The key must be readable by APT's download user. On a real system, obtain the key from the publisher's official channel and verify its fingerprint against the publisher's trusted documentation before configuring `Signed-By`.

DNF repositories commonly use `/etc/yum.repos.d/*.repo`. Settings include a repository ID, `baseurl` or `metalink`, `enabled`, `gpgcheck`, and `gpgkey`. Package-signature checking and repository-metadata signature checking are distinct settings. Keep the publisher's recommended verification enabled; do not solve a signature error by switching off checks.

## Refreshing Indexes Versus Upgrading Software

```bash
sudo apt update
apt list --upgradable
sudo apt upgrade
```

`update` refreshes information about available packages. It does **not** upgrade installed software. `upgrade` applies available upgrades and may install required dependencies, but does not remove installed packages. `full-upgrade` may remove packages to resolve changes; inspect its proposal carefully.

Refresh errors matter even if some sources succeeded. Read the output before trusting the candidate versions. The local exercise requires a refreshed index before its package names can be resolved.

For DNF:

```bash
sudo dnf makecache
dnf check-update
sudo dnf upgrade
```

`makecache` refreshes cached metadata. `check-update` reports available updates; exit code `100` means updates are available, not an ordinary failure. `dnf upgrade` applies updates. Do not translate `apt update` into `yum update`: `yum update` commonly upgrades installed packages.

## Finding and Inspecting Packages

Use read-only queries before changing the system:

| Question | APT / dpkg | DNF / RPM |
| --- | --- | --- |
| Find a package | `apt search tree` | `dnf search tree` |
| Read its description and dependencies | `apt show tree` | `dnf info tree` |
| Inspect APT's installed and candidate versions | `apt-cache policy tree` | `dnf list --installed tree` and `dnf list --available tree` |
| List installed files | `dpkg -L tree` | `rpm -ql tree` |
| Find the package owning a file | `dpkg -S /usr/bin/tree` | `rpm -qf /usr/bin/tree` |
| Find a repository package providing a path | Requires an additional tool such as `apt-file` | `dnf provides '*/tree'` |

An APT **candidate** is the version selected by repository priorities and version rules; it may differ from the installed version. Inspect dependencies with `apt-cache depends PACKAGE` when investigating what an installation requires.

For a concise installed-package record:

```bash
dpkg-query -W -f='${Package} ${Version}\n' learnops-tool
```

Example after installing version 2.0:

```text
learnops-tool 2.0
```

Single quotes keep the shell from expanding the field names. Add `> ~/workspace/tool-package.txt` to save that one-line record, using the redirection from Lesson 3. `dpkg-query` can also show `${Status}`; a leftover configuration record is not evidence that the program is installed.

## Installing and Updating a Package

```bash
sudo apt install learnops-tool
learnops-tool
apt-cache policy learnops-tool
```

In the offline repository, `learnops-tool` requires `learnops-runtime`. APT proposes the dependency as well as the requested package. Read the transaction summary before accepting: check new packages, upgrades, removals, and disk space.

To update one already-installed package:

```bash
sudo apt install --only-upgrade learnops-agent
```

To request a particular available version:

```bash
sudo apt install learnops-tool=2.0
```

The version must be present in a configured source or usable local archive. A version request does not permanently hold the package against future upgrades.

Repository-aware tools can also install local files:

```bash
sudo apt install ./application.deb
sudo dnf install ./application.rpm
```

These are syntax examples: replace the filenames with real packages from a trusted source. The leading `./` distinguishes a local path from a repository package name. Dependencies still need to be installed or available from configured sources.

On an RPM-based system, use `sudo dnf install PACKAGE` or `sudo dnf upgrade PACKAGE`. Avoid automatic yes flags while learning; inspect what the manager proposes. Use `apt-get` and `apt-cache` rather than parsing `apt`'s interactive output in scripts.

## Removing Packages and Configuration

APT distinguishes removal from purging:

```bash
sudo apt remove learnops-retired
sudo apt purge learnops-obsolete
```

`remove` removes the installed program but retains package-managed configuration files. `purge` removes those configuration files too. Neither command is a general cleanup of data in users' home directories.

```bash
dpkg-query -W -f='${Status}\n' learnops-retired
```

After removing the exercise package, expect `deinstall ok config-files`. That state explains why a package can still appear in queries after its executable is gone.

```bash
sudo apt autoremove
sudo apt clean
```

`autoremove` proposes automatically installed dependencies no longer needed. Review the list. `clean` removes downloaded package archives from APT's cache; it does not uninstall software.

DNF uses `sudo dnf remove PACKAGE`; dependencies may be included in the transaction. It does not have an APT-equivalent `purge` command. RPM handles modified configuration according to package flags and may retain files with names such as `.rpmsave`. Inspect remaining data rather than assuming every manager behaves identically.

## Dependencies and Interrupted Installations

APT and DNF resolve dependencies using available metadata. `dpkg` and `rpm` operate at a lower level and do not fetch missing dependencies from repositories on their own.

An interrupted install or manual unpack can leave a package present but unconfigured:

```bash
sudo dpkg --audit
dpkg-query -W -f='${Status}\n' learnops-report
sudo apt-get check
```

The challenge deliberately starts with `learnops-report` unpacked. It needs a missing runtime and a newer agent. Simply creating its executable or deleting its record is not a repair.

After checking the source and refreshing its index:

```bash
sudo apt --fix-broken install
sudo dpkg --configure -a
```

Review the proposed fix: it can install dependencies **or remove packages**. If the goal is to keep the application, ensure its dependencies are available before proceeding. `dpkg --configure -a` configures pending packages; it cannot download missing dependencies. Run `sudo dpkg --audit` and the application's command again afterward.

For DNF dependency problems, inspect enabled repositories, `dnf check`, and the dependency message. `dnf --refresh` refreshes metadata for an operation. Do not routinely add `--allowerasing` or force RPM operations without understanding which packages will be removed or left inconsistent.

## Troubleshooting Checklist

| Symptom | Inspect and correct |
| --- | --- |
| Unable to locate package | Spelling, enabled sources, successful index refresh, supported release and architecture |
| Missing key or invalid signature | Publisher key, `Signed-By` path, key permissions, repository origin, system clock; keep verification enabled |
| No newer version offered | Installed versus candidate version, source availability, holds and priorities |
| Dependency cannot be satisfied | Required version, enabled repositories, partial installations; avoid mixing releases |
| Package manager is locked | Wait for the other package operation; do not delete lock files while it runs |
| Install was interrupted | Inspect `sudo dpkg --audit`, repair dependencies, configure pending packages |
| Package remains listed after removal | Check whether only configuration files remain |
| Not enough space | Check `df -h`; inspect package cache and planned disk use |

Package-manager logs help explain previous operations: APT commonly records transactions in `/var/log/apt/history.log`, while dpkg records state changes in `/var/log/dpkg.log`. Never manually edit the package database to make an error disappear.

## Quick Reference

```bash
sudo apt update                     # Refresh repository metadata
apt-cache policy PACKAGE            # Installed and candidate versions
apt show PACKAGE                    # Package details
sudo apt install PACKAGE            # Install with dependencies
sudo apt install --only-upgrade PACKAGE
dpkg -L PACKAGE                     # Installed paths
dpkg-query -W -f='${Package} ${Version}\n' PACKAGE
sudo apt remove PACKAGE             # Keep package configuration
sudo apt purge PACKAGE              # Remove package configuration too
sudo dpkg --audit                        # Inspect incomplete package states
sudo apt --fix-broken install        # Review a dependency repair
sudo dnf install PACKAGE            # RPM-family installation
sudo dnf upgrade PACKAGE            # RPM-family upgrade
sudo dnf remove PACKAGE             # RPM-family removal
```

Further reference: [APT](https://manpages.debian.org/bookworm/apt/apt.8.en.html), [repository authentication](https://manpages.debian.org/bookworm/apt/apt-secure.8.en.html), [package queries](https://manpages.debian.org/bookworm/dpkg/dpkg-query.1.en.html), and [DNF commands](https://dnf.readthedocs.io/en/stable/command_ref.html).
