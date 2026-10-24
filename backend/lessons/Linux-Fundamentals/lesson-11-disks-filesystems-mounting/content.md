## Learning Objectives

- Distinguish disks, partitions, filesystems, and mount points.
- Inspect block devices and filesystem identities with `lsblk` and `blkid`.
- Explain GPT and MBR partition tables and create a practice partition table.
- Compare Ext4 and XFS and create filesystems on disposable images.
- Explain mounting, unmounting, and common mount options.
- Write UUID-based `fstab` entries and investigate mount failures.

## From a Disk to a Directory

Linux makes a filesystem available through a directory called a **mount point**. There are several separate layers:

| Layer | Example | Purpose |
| --- | --- | --- |
| Disk / block device | `/dev/sdb` | Provides storage blocks |
| Partition | `/dev/sdb1` | Describes a region of that disk |
| Filesystem | Ext4 or XFS | Organizes files and directories |
| Mount point | `/srv/data` | Connects the filesystem to the directory tree |

A disk may contain several partitions. A filesystem can also occupy a whole device or a regular image file. Creating a partition does not automatically create a filesystem, and formatting does not automatically mount it.

A mount point is initially an ordinary directory. Mounting another filesystem there hides its previous contents until that filesystem is unmounted; it does not delete those contents.

## Inspect Block Devices Before Changing Anything

```bash
lsblk
lsblk -o NAME,SIZE,TYPE,FSTYPE,LABEL,UUID,MOUNTPOINTS
```

Read the relationships as well as the names. `disk` is a whole device; `part` is a partition. An NVMe partition may be named `/dev/nvme0n1p1`, rather than `/dev/sdb1`. Device letters can change between boots or when devices are attached.

Use `blkid` to inspect filesystem signatures and identifiers:

```bash
sudo blkid /dev/sdb1
```

| Field | Meaning |
| --- | --- |
| `TYPE` | Filesystem type, such as `ext4` |
| `LABEL` | Human-readable filesystem name; may not be unique |
| `UUID` | Filesystem identifier used for stable references |
| `PARTUUID` | Partition identifier; different from the filesystem UUID |

Unprivileged `blkid` may use cached information or lack access to a block device. In the exercises, probe a readable regular image directly:

```bash
blkid -p /opt/storage-lab/reference.img
blkid -p -s TYPE -o value /opt/storage-lab/reference.img
```

A container's `lsblk` output is not a list of disks you are authorized to modify. In these labs, write only to the supplied regular files under `~/workspace`.

## Partition Tables: GPT and MBR

A partition table describes where partitions begin and end. It is separate from the filesystem inside a partition.

| Feature | GPT | MBR / DOS partition table |
| --- | --- | --- |
| Typical use | Modern systems | Older systems and compatibility |
| Layout | Primary and backup table, integrity checks | Table in the initial sector |
| Partition count | Commonly supports 128 entries | Four primary entries; extended/logical partitions allow more |
| Size limits | Supports large disks | About 2 TiB with 512-byte logical sectors |

GPT is common with UEFI, but partition-table choice and firmware mode are separate concepts. GPT also includes a protective MBR so older tools do not treat the disk as empty.

`fdisk -l` lists a table; interactive `fdisk` and `parted` can edit one. `sfdisk` accepts an explicit layout from a file, making a small practice layout easy to review.

```bash
fdisk -l disk.img
sfdisk --json disk.img
```

**Inspect the target before writing.** Repartitioning a used disk or creating a filesystem can make existing data inaccessible. The practice target is a disposable image, never a `/dev/...` path.

## Ext4 and XFS

Both are widely used Linux filesystems with journaling. Journaling assists consistency after an interrupted operation; it is not a backup.

| Filesystem | Practical characteristics |
| --- | --- |
| Ext4 | General-purpose; supports growth and offline shrinking with suitable tools |
| XFS | Designed for scalable workloads; supports growth; does not support shrinking |

Use the formatter for the intended type:

```bash
mkfs.ext4 -L LABDATA data.img
mkfs.xfs -f -L ARCHIVE archive.img
```

Here `-L` sets a label. XFS `-f` permits overwriting an existing signature, so use it only on the confirmed disposable target. Formatting creates a new UUID; an old `fstab` UUID will then need updating.

The lab provides a 32 MiB image for Ext4 and, in the challenge, a 400 MiB sparse image for XFS. Sparse files have a logical size larger than the disk space initially allocated. There is no need to allocate a physical disk.

**The two practice images are independent:** `disk.img` represents a whole disk for partition-table work; `data.img` represents a filesystem volume. Formatting `data.img` does not format the partition inside `disk.img`. Attaching partitions through loop devices is outside this restricted lab.

## Mounting and Unmounting

On a Linux machine where you administer a real practice volume:

```bash
sudo mkdir -p /srv/data
sudo mount -t ext4 /dev/sdb1 /srv/data
findmnt --mountpoint /srv/data
sudo umount /srv/data
```

`mount` attaches a filesystem to the directory tree. The command to detach it is **`umount`**, without an `n` after `u`.

Mounting a filesystem read-only can help with inspection:

```bash
sudo mount -o ro /dev/sdb1 /srv/data
```

Do not run these `/dev/sdb1` examples unless that device is a verified disposable practice volume. They illustrate the live workflow; the browser lab does not attach block devices or perform new mounts.

To inspect the current filesystem containing a path:

```bash
findmnt -T ~/workspace
findmnt -n -o FSTYPE --target /
```

`-T` / `--target` finds the filesystem containing a path, even when the path itself is not a mount point. `--mountpoint` checks an exact mount point. `-n` removes the heading and `-o` selects a column.

### A Busy Filesystem

Unmounting may fail if a process has an open file or its current directory is inside the mount. Leave that directory, inspect users of the filesystem, and stop the relevant work gracefully before retrying. Do not treat force or lazy unmount as the default solution; they can conceal ongoing use rather than resolve it.

## Mount Options

| Option | Effect |
| --- | --- |
| `defaults` | Usual default behavior, including read-write and automatic mounting |
| `ro` / `rw` | Read-only / read-write access |
| `nosuid` | Do not honor setuid/setgid identity changes or file capabilities on this mount |
| `nodev` | Do not interpret device special files on it |
| `noexec` | Restrict direct program execution from the mount |
| `noauto` | Exclude the entry from ordinary automatic mounting |
| `nofail` | Allow boot to proceed when an optional mount is unavailable |

`noexec` is not a complete security boundary: an interpreter may still read and execute a script's contents. Ordinary ownership, permissions, and ACLs remain relevant on writable filesystems.

Use `nofail` for genuinely optional storage, not to hide a broken critical application mount. Missing storage may cause an application to write into the underlying directory on the root filesystem.

## Persistent Mounts with `/etc/fstab`

A manual mount normally does not survive reboot. `/etc/fstab` records intended filesystem mounts. A typical entry is:

```text
UUID=replace-with-real-uuid /srv/data ext4 defaults,nosuid,nodev 0 2
```

Each non-comment line has six fields:

| Field | Example | Meaning |
| --- | --- | --- |
| Source | `UUID=...` | Filesystem identity or device |
| Target | `/srv/data` | Existing mount-point directory |
| Type | `ext4` | Filesystem type |
| Options | `defaults,nosuid,nodev` | Comma-separated options without spaces |
| Dump | `0` | Do not schedule legacy `dump` backups through this field |
| Pass | `2` | Boot filesystem-check ordering for a typical non-root Ext4 filesystem |

The root filesystem commonly uses pass `1`; `0` disables the boot check for that entry. XFS normally uses `0` because its recovery/checking model differs from Ext4. A UUID is stable across device renaming, but cloning an image can duplicate it.

On a real host, back up `fstab`, verify the intended source and target, then check the configuration before rebooting:

```bash
sudo findmnt --verify --verbose
sudo systemctl daemon-reload
sudo mount /srv/data
findmnt --mountpoint /srv/data
```

On systemd hosts, reload after editing `fstab` so generated mount units reflect the change. `mount /srv/data` uses the entry to find the source, type, and options. `mount -a` attempts all eligible entries, so a targeted mount is easier to inspect while learning.

Verification is useful but does not prove a later mount will succeed. The device, filesystem, and required privileges must also be available.

## Guided Practice — Images and a Mount Plan

Work in `~/workspace`. The lab uses real tools and filesystem metadata, but **does not perform privileged mounts**. Its `fstab` file is a plan for a future host, not the container's `/etc/fstab`.

### 1. Inspect the reference and partition image

```bash
blkid -p -s TYPE -o value /opt/storage-lab/reference.img > reference-type.txt
```

The supplied `disk.img` is 96 MiB. Save this layout in `partition-layout.txt`:

```text
label: gpt
unit: sectors

start=2048, size=64MiB, type=L
```

Apply it to that image and inspect the result:

```bash
sfdisk disk.img < partition-layout.txt
fdisk -l disk.img
```

For an MBR layout, use `label: dos` instead of `label: gpt`; the size field can likewise be changed, such as `size=32MiB`.

The exercise uses 512-byte sectors, so sector 2048 starts at 1 MiB. `L` selects the Linux filesystem partition type. This is a real table written into the image; no host disk changes.

### 2. Create and identify a filesystem

```bash
mkfs.ext4 -L LABDATA data.img
blkid -p data.img
mkdir -p mnt/data
```

The directory is only a mount point candidate; creating it does not mount anything.

### 3. Write and inspect the plan

Copy the **UUID from your `data.img`**, not the reference image. Create `~/workspace/fstab` with one entry using the absolute target `/home/learner/workspace/mnt/data`, type `ext4`, options `defaults,nosuid,nodev`, dump `0`, and pass `2`.

```bash
findmnt --fstab --tab-file ~/workspace/fstab
findmnt -n -o FSTYPE --target / > root-type.txt
```

The first command displays a parsed plan; it does not mount it. Because the image is not attached as a block device, `findmnt --verify` cannot resolve its UUID as a live device. That expected limitation differs from the offline grader, which checks the plan against the image's actual UUID.

## Troubleshooting Mount Failures

| Symptom | Check first |
| --- | --- |
| UUID not found | Compare `blkid` with `fstab`; check attachment and recent formatting |
| Wrong filesystem type / bad superblock | Confirm source and type; do not immediately reformat |
| Mount point does not exist | Verify and create the intended directory |
| Permission denied in a container | Check mount privileges; `sudo` alone may not supply them |
| Target is busy during unmount | Leave the directory and identify processes using it |
| Writes fail on an otherwise accessible filesystem | Inspect `ro` status, ownership, permissions, and ACLs |
| Boot waits for a missing volume | Check UUID, storage availability, and whether it is truly optional |

## Quick Reference

```bash
lsblk -o NAME,SIZE,TYPE,FSTYPE,UUID,MOUNTPOINTS
blkid -p data.img                    # Probe a regular filesystem image
fdisk -l disk.img                    # Inspect its partition table
sfdisk --json disk.img               # Structured partition information
mkfs.ext4 -L LABDATA data.img         # Format the disposable Ext4 image
findmnt -T /                        # Inspect the current root filesystem
findmnt --fstab --tab-file ./fstab   # Read a saved plan, without mounting
# Live practice host only, with a verified target:
# sudo mount /srv/data
# sudo umount /srv/data
```

Further reference: [sfdisk](https://man7.org/linux/man-pages/man8/sfdisk.8.html), [fstab](https://man7.org/linux/man-pages/man5/fstab.5.html), [findmnt](https://man7.org/linux/man-pages/man8/findmnt.8.html), and [mount](https://man7.org/linux/man-pages/man8/mount.8.html).
