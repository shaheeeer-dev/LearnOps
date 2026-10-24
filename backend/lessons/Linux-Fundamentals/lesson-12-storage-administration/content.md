## Learning Objectives

- Compare filesystem usage with directory usage using `df` and `du`.
- Diagnose exhausted blocks, exhausted inodes, quotas, and deleted-open files.
- Explain LVM physical volumes, volume groups, and logical volumes.
- Plan volume growth and grow an unmounted Ext4 filesystem image.
- Explain swap, disk quotas, and common RAID levels.
- Distinguish filesystem consistency checks from physical disk-health checks.

## Start with the Right Storage Layer

Lesson 11 connected disks, partitions, filesystems, and mount points. Storage administration adds capacity management and fault diagnosis.

A “disk full” report does not always mean all disk blocks are used. A filesystem may have no free inodes, a user may have reached a quota, or a process may still hold a deleted file open. Identify the cause before deleting data or increasing storage.

| Question | First check |
| --- | --- |
| Is the filesystem full? | `df -h` |
| Which directory uses space? | `du -h` |
| Are there free inodes? | `df -i` |
| Is deleted data still open? | `lsof +L1` |
| Has a user reached a limit? | `quota -s` on a quota-enabled host |
| Is the filesystem or device failing? | Filesystem checks, kernel logs, and disk-health evidence |

## Disk Usage: `df` Versus `du`

`df` asks mounted filesystems about their space allocation:

```bash
df -h
df -h ~/workspace
df -i ~/workspace
```

`-h` uses human-readable units. Supplying a path selects the filesystem containing it. `df -i` shows used and available **inodes**, rather than data blocks.

`du` walks a directory tree and totals its file allocation:

```bash
du -sh ~/workspace
du -h --max-depth=1 ~/workspace
du -xhd1 /var
```

`-s` gives a summary; `--max-depth=1` includes immediate subdirectories; `-x` stays on one filesystem. An unreadable directory can make a non-root scan incomplete. Avoid comparing scans with different permissions or mount boundaries.

For a reproducible byte-unit report:

```bash
du -s -B1 /opt/storage-admin/dataset
```

This reports **allocated space** in bytes. `du --apparent-size` measures logical file lengths instead. A sparse file can appear large while allocating few blocks. Hard links normally count once per `du` traversal, and filesystem metadata also consumes space.

Therefore, `df` and `du` need not match exactly. A large difference is a reason to investigate, not proof that either tool is broken.

## Inode Exhaustion and Quotas

An inode records metadata for a filesystem object. Millions of tiny files can exhaust available inodes while substantial byte capacity remains, especially on filesystems with a fixed inode allocation such as Ext4.

```bash
df -h /srv/app
df -i /srv/app
```

If blocks are available but `IFree` is zero, investigate directories creating large numbers of files. Identify the application and its retention policy before removing anything. Making one existing file smaller does not free its inode; removing its last link and closing outstanding references allows reclamation.

A **quota** limits a user, group, or project. It may limit both space and inode counts even when the filesystem has spare capacity.

| Limit | Behavior |
| --- | --- |
| Soft limit | May be exceeded during a configured grace period |
| Hard limit | Allocation cannot exceed the limit |
| Expired grace period | Continued allocation above the soft limit is blocked |

On a configured Linux host:

```bash
quota -s
sudo repquota -a
```

Administrators can use tools such as `edquota`; XFS has `xfs_quota` and project quotas. Quota support and activation depend on the filesystem and its configuration. These tools are live-host examples, not commands that activate quotas in the browser lab.

**Check your understanding:** Free blocks and free inodes do not rule out a storage limit. Check the affected user's quota as well.

## Deleted but Still Open

Removing a filename does not necessarily release its storage immediately. A process can keep an open descriptor referencing the unlinked inode. The space becomes reclaimable after the last link and relevant open references are gone.

```bash
lsof -nP +L1
```

`+L1` selects open files with a link count below one. Look for the process name, PID, size, and deleted pathname. A deleted log still held open may explain why `rm` did not reduce filesystem usage.

On a real service, use its supported log-reopen or graceful-restart procedure after checking the impact. Do not kill an arbitrary process simply because it appears in the listing.

The standard exercise deliberately starts one disposable learner-owned process holding `orphan.log` open. After identifying it, record its PID and terminate that specific process:

```bash
printf '%s\n' ACTUAL_PID > holder-pid.txt
kill -TERM ACTUAL_PID
lsof -nP +L1
```

Replace `ACTUAL_PID` with the number you observed. The grader checks the original process identity and that it has stopped, not whether an unrelated filename was removed. Container-wide `df` totals can fluctuate; they are not used to grade this small release.

## LVM: PV → VG → LV → Filesystem

Logical Volume Manager separates logical storage allocation from individual devices.

| Component | Meaning | Inspection command |
| --- | --- | --- |
| Physical volume (PV) | A device initialized for LVM | `pvs` |
| Volume group (VG) | A pool of space supplied by PVs | `vgs` |
| Logical volume (LV) | An allocated volume within a VG | `lvs` |
| Filesystem | File organization inside the LV | `lsblk -f`, `findmnt` |

A VG is divided into extents; LVs receive allocations from that pool. Free filesystem blocks and free VG extents are different: an LV can contain a full filesystem while the VG still has space available for growth.

On a live practice host with a **verified empty** `/dev/vdb`, the creation sequence might be:

```bash
sudo pvcreate /dev/vdb
sudo vgcreate vgdata /dev/vdb
sudo lvcreate -L 1G -n lvapp vgdata
```

These commands alter device metadata. They are explanatory examples, not browser-lab instructions. Creating the LV still does not format or mount a filesystem.

If a VG has no free space, adding another prepared PV with `vgextend`, or expanding existing backing storage and then using `pvresize`, can make more extents available. The correct path depends on whether the PV is on a whole device or a partition. Growing a virtual disk alone does not automatically update every layer.

## Extending Volumes and Filesystems

For a conventional LV, grow the storage layer **before** growing its filesystem. Confirm the type and available VG capacity first.

```bash
sudo lvextend -L +256M /dev/vgdata/lvapp
sudo resize2fs /dev/vgdata/lvapp
```

The `+` means **add** 256 MiB. Without it, `-L 256M` requests a total size of 256 MiB. `resize2fs` operates on Ext2/3/4 filesystems; it does not grow the LV itself. Ext4 supports online growth when the host supports it, or offline growth when unmounted.

For a mounted XFS filesystem:

```bash
sudo lvextend -L +512M /dev/vgarchive/lvstore
sudo xfs_growfs /srv/archive
```

`xfs_growfs` uses the mounted filesystem's path. XFS must be mounted for growth and cannot be shrunk. Ext4 supports offline shrinking, but reduction requires a carefully planned filesystem-first sequence and is outside this lesson's exercises.

`lvextend -r` can combine volume and supported filesystem resizing. Separate commands make the two layers clear while learning. Always check the result: a successful LV extension with a failed filesystem resize leaves a larger LV but the old filesystem size.

### Real Offline Growth in the Browser

The lab's `volume.img` already contains an unmounted Ext4 filesystem and a small file that must survive. Do **not** run `mkfs` again.

```bash
e2fsck -fn volume.img
truncate -s 64M volume.img
resize2fs volume.img
e2fsck -fn volume.img
```

`truncate` enlarges the regular backing image, while `resize2fs` grows the filesystem into that space. It does not create or extend an LVM volume. The grader checks both sizes, the original UUID, and the original file's contents.

## Swap

Swap provides backing storage for memory pages the kernel moves out of RAM. It can help manage memory pressure, but heavy swapping is much slower than RAM and does not solve every memory problem.

```bash
free -h
swapon --show
```

A typical **live-host** swap-file workflow is:

```bash
sudo fallocate -l 1G /swapfile
sudo chmod 600 /swapfile
sudo mkswap /swapfile
sudo swapon /swapfile
```

Swap files need suitable filesystem support and allocation; holes, copy-on-write, and other filesystem restrictions matter. Do not assume an arbitrary sparse file is usable by `swapon`. Persistent swap commonly has an `fstab` entry such as `/swapfile none swap sw 0 0`.

`swapoff` deactivates swap and may fail or cause memory pressure if insufficient capacity is available elsewhere.

The lab supplies a fully written disposable `swap.img`. Prepare its signature and permissions:

```bash
chmod 600 swap.img
mkswap -L LABSWAP swap.img
blkid -p swap.img
```

This creates genuine swap metadata but **does not activate swap** or alter host memory settings.

## RAID Basics

RAID combines devices for capacity, performance, or redundancy. Common layouts using equal-sized drives are:

| Level | Arrangement | Usable capacity | Failure tolerance |
| --- | --- | --- | --- |
| RAID 0 | Striping | Sum of all drives | None |
| RAID 1 | Mirroring | One drive in a two-drive mirror | One drive in that mirror |
| RAID 5 | Striping with single parity | `(N − 1)` drives | One drive |
| RAID 6 | Striping with double parity | `(N − 2)` drives | Two drives |
| RAID 10 | Mirrored pairs, striped | About half the total | Depends on which mirror members fail |

Typical minimums are two drives for RAID 0 or 1, three for RAID 5, four for RAID 6, and four for conventional paired RAID 10.

A degraded array has lost some intended redundancy. Rebuilding stresses remaining devices and does not make an unreadable member safe to reuse. Follow the storage system's documented replacement procedure.

For Linux software RAID, inspect `/proc/mdstat` and `mdadm --detail /dev/md0` on the host. Hardware controllers and cloud-managed storage use other tools.

**RAID is not a backup.** It does not independently protect against accidental deletion, ransomware, or application corruption. LVM is also not automatically redundant merely because a VG spans several disks.

## Filesystem Checks and Disk Health

These answer different questions:

| Check | Purpose |
| --- | --- |
| `e2fsck` | Ext-family filesystem consistency |
| `xfs_repair` | XFS filesystem consistency |
| `smartctl` / NVMe health tools | Device-reported health and error evidence |
| Kernel logs | I/O errors, resets, and filesystem messages |

`fsck` is a front end that selects a filesystem-specific checker. Inspect the filesystem type first; do not assume one repair command works for every type.

For an **unmounted** Ext4 volume or the offline lab image:

```bash
e2fsck -fn volume.img
```

`-f` forces a check; `-n` opens read-only and declines changes. Exit `0` means no errors; other statuses require interpretation. Even a read-only check on a mounted, changing filesystem can produce misleading results. Do not repair a mounted filesystem.

XFS uses `xfs_repair -n` for a non-modifying consistency assessment on an unmounted filesystem. Repair options that discard a log can lose data and should not be used as a generic first step.

On a real disk, inspect `smartctl -a /dev/sdX`, or the appropriate NVMe/controller tool. Increasing media errors, pending sectors, or failed self-tests deserve investigation. One “PASSED” overall status does not guarantee health, and virtual disks may not expose physical-device SMART data.

If hardware is failing, preserve recoverable data and plan replacement before repeatedly stressing it with repairs. Filesystem repair cannot fix damaged hardware.

## Guided Practice — Inspect, Recover, Grow

Work in `~/workspace`. The image and process exercises are real. Files under `/opt/storage-admin/reports` are explicitly synthetic snapshots for diagnosis; they do not describe the host.

1. Save `du -s -B1 /opt/storage-admin/dataset` output to `usage.txt`.
2. Read `capacity.txt` and save the three causes in `diagnosis.txt`, one `case=cause` line per case. Allowed causes are `blocks`, `inodes`, and `quota`.
3. Identify the disposable deleted-open-file holder with `lsof`, record its PID, and stop it with `TERM`.
4. Read `lvm.txt`. Save the two planned commands to `growth-plan.txt`: first grow the named LV by the requested amount, then grow its filesystem. Include `sudo`; **save these commands as text, do not execute them**. Use the separate-command form taught above, rather than `-r`.
5. Grow the existing Ext4 `volume.img` from 32 to 64 MiB and preserve its contents and UUID.
6. Prepare `swap.img` with label `LABSWAP` and mode `600`; do not activate it.
7. Read `health.txt` and save only the disk identifier requiring urgent investigation to `health-answer.txt`.

The independent challenge uses different sizes, an XFS growth plan, and a combined quota/RAID/disk-health diagnosis. Read its requirements instead of copying the standard answers.

## Troubleshooting Checklist

- Compare blocks, inodes, and quota limits before assuming more disk capacity is needed.
- Compare `df` and `du` over the same filesystem; check for hidden mounts and deleted-open files.
- Distinguish free VG space, LV size, and filesystem capacity.
- After growth, confirm both the volume and filesystem sizes.
- Preserve data and UUIDs when resizing; formatting is not a resize operation.
- Treat degraded RAID and device-health warnings as separate from filesystem consistency.

## Quick Reference

```bash
df -h .                         # Filesystem block usage
df -i .                         # Filesystem inode usage
du -sh directory                # Directory allocation summary
lsof -nP +L1                    # Deleted-open files visible to this user
# Live host inspection: pvs; vgs; lvs; quota -s; swapon --show
e2fsck -fn volume.img            # Read-only offline Ext4 check
resize2fs volume.img            # Grow filesystem to backing-image capacity
mkswap -L LABSWAP swap.img       # Initialize only the disposable swap image
```

Further reference: [lvextend](https://man7.org/linux/man-pages/man8/lvextend.8.html), [resize2fs](https://man7.org/linux/man-pages/man8/resize2fs.8.html), [XFS growth](https://man7.org/linux/man-pages/man8/xfs_growfs.8.html), and [Linux quotas](https://docs.kernel.org/filesystems/quota.html).
