#!/usr/bin/env bash
# Runs as root only inside a fresh, disposable LearnOps container.
# Build tiny real packages and a signed file:// repository without network access.
set -euo pipefail
mode=${1:-standard}
[[ "$mode" == standard || "$mode" == challenge ]] || exit 2
[[ -f /.dockerenv && $(id -u) == 0 ]] || { echo 'Requires a fresh lab container.' >&2; exit 1; }
command -v gpg >/dev/null
command -v apt-ftparchive >/dev/null
work=$(mktemp -d /tmp/learnops-packages.XXXXXX)
trap 'rm -rf "$work"' EXIT
repo=/opt/learnops-repo
mkdir -p "$repo" /opt/package-materials /lesson/expected /etc/apt/keyrings

make_package() {
  local name=$1 version=$2 depends=${3:-} config=${4:-no}
  local tree="$work/$name-$version"
  mkdir -p "$tree/DEBIAN" "$tree/usr/bin"
  cat > "$tree/DEBIAN/control" <<EOF
Package: $name
Version: $version
Section: education
Priority: optional
Architecture: all
Maintainer: LearnOps Training <training@example.invalid>
Description: LearnOps offline package-management practice fixture
EOF
  if [[ -n "$depends" ]]; then printf 'Depends: %s\n' "$depends" >> "$tree/DEBIAN/control"; fi
  printf '#!/bin/sh\nprintf "%%s\\n" "%s %s"\n' "$name" "$version" > "$tree/usr/bin/$name"
  chmod 755 "$tree/usr/bin/$name"
  if [[ "$config" == yes ]]; then
    mkdir -p "$tree/etc"
    printf 'mode=training\n' > "$tree/etc/$name.conf"
    printf '/etc/%s.conf\n' "$name" > "$tree/DEBIAN/conffiles"
  fi
  # Include checksums so validators can detect missing or modified package files.
  (cd "$tree"; find usr -type f -exec md5sum {} + > DEBIAN/md5sums)
  dpkg-deb --build --root-owner-group "$tree" "$repo/${name}_${version}_all.deb" >/dev/null
}

make_package learnops-runtime 1.0
make_package learnops-tool 1.0 'learnops-runtime (>= 1.0)'
make_package learnops-tool 2.0 'learnops-runtime (>= 1.0)'
make_package learnops-agent 1.0
make_package learnops-agent 2.0
make_package learnops-retired 1.0 '' yes
make_package learnops-obsolete 1.0 '' yes
make_package learnops-report 2.0 'learnops-runtime (>= 1.0), learnops-agent (>= 2.0)'

(cd "$repo"; apt-ftparchive packages . > Packages; apt-ftparchive release . > Release)
mkdir -m 700 "$work/key"
gpg --homedir "$work/key" --batch --pinentry-mode loopback --passphrase '' \
  --quick-generate-key 'LearnOps disposable lab <lab@example.invalid>' rsa2048 sign 0 >/dev/null 2>&1
gpg --homedir "$work/key" --batch --export > /opt/package-materials/learnops-lab.gpg
gpg --homedir "$work/key" --batch --yes --pinentry-mode loopback --passphrase '' \
  --clearsign --output "$repo/InRelease" "$repo/Release"
gpgconf --homedir "$work/key" --kill all
chmod -R a+rX "$repo" /opt/package-materials

# Disable internet sources only inside this isolated exercise container.
mkdir -p /lesson/original-apt-sources
shopt -s nullglob
for source in /etc/apt/sources.list /etc/apt/sources.list.d/*.list /etc/apt/sources.list.d/*.sources; do
  [[ -f "$source" ]] && mv "$source" /lesson/original-apt-sources/
done
cat > /etc/apt/sources.list.d/learnops.sources <<'EOF'
Types: deb
URIs: file:/opt/learnops-repo
Suites: ./
Signed-By: /etc/apt/keyrings/learnops-lab.gpg
Enabled: no
EOF
sed 's/Enabled: no/Enabled: yes/' /etc/apt/sources.list.d/learnops.sources > /lesson/expected/learnops.sources
find /var/lib/apt/lists -maxdepth 1 -type f -delete
dpkg -i "$repo/learnops-agent_1.0_all.deb" "$repo/learnops-retired_1.0_all.deb" >/dev/null
printf 'mode=training\nteam=operations\n' > /etc/learnops-retired.conf
cp /etc/learnops-retired.conf /lesson/expected/retired.conf
if [[ "$mode" == standard ]]; then
  dpkg -i "$repo/learnops-obsolete_1.0_all.deb" >/dev/null
else
  # Deliberately unpack without dependencies: apt --fix-broken install repairs it.
  dpkg --unpack "$repo/learnops-report_2.0_all.deb" >/dev/null
fi
echo 'Signed offline repository ready. The key is supplied but not installed; the source is disabled.'
echo 'Use the displayed sudo password. Do not disable signature verification.'
