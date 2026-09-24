# Linux Permissions

## Learning Objectives

After this lesson, you will be able to:
- [ ] Explain the Linux permission model: owner, group, others
- [ ] Read and interpret rwx permission notation
- [ ] Convert between numeric (755) and symbolic (rwxr-xr-x) permissions
- [ ] Use `chmod` to change file permissions
- [ ] Use `chown` and `chgrp` to change file ownership
- [ ] Apply recursive permissions safely with `-R`

---

## Why Permissions Matter

Every file on Linux has permissions that control **who can read, write, and execute** it.

In production, wrong permissions cause real outages:
- A deployment script that isn't executable → deploy fails
- A config file world-readable → secrets leak
- Nginx can't read its config → site goes down

---

## The Permission Model

Every file has three permission layers:

```
Owner (User)  →  Group  →  Others
   (rwx)        (rwx)      (rwx)
```

Example:
```bash
ls -l report.txt
-rw-r--r-- 1 shaheer developers report.txt
 ^^^^^^^    ^ ^^^^^^^  ^^^^^^^^^^
 perms    links owner   group
```

### What rwx mean

| Permission | On files | On directories |
|------------|----------|----------------|
| **r** (read) | View contents | List files (`ls`) |
| **w** (write) | Modify contents | Create/delete files inside |
| **x** (execute) | Run as program | Enter directory (`cd`) |

---

## Numeric Permissions

Each permission has a number:
- r = 4, w = 2, x = 1

Add them per group:

```
755 = 111 101 101 = rwxr-xr-x
644 = 110 100 100 = rw-r--r--
600 = 110 000 000 = rw-------
```

---

## Commands

### chmod — change permissions

```bash
chmod 755 script.sh          # Numeric
chmod u+x script.sh          # Symbolic: add execute for user
chmod g-w secret.txt         # Remove write for group
chmod -R 750 /var/www/html   # Recursive
```

### chown — change owner

```bash
sudo chown shaheer file.txt
sudo chown shaheer:developers file.txt
sudo chown -R shaheer /home/shaheer
```

### chgrp — change group

```bash
chgrp developers report.txt
```

---

## Best Practices

1. **Never use 777** unless you fully understand the risk
2. **Use 600 for secrets** (passwords, API keys)
3. **Use 755 for directories** that need to be browsed
4. **Use 644 for config files** readable by services
5. **Always use `-R` carefully** — test on one file first


## Interactive Lab

The terminal starts in `/home/learner/workspace`. Use the exact file paths below.

1. Make the owner execute bit active on ~/workspace/permissions-lab/script.sh
2. Set ~/workspace/permissions-lab/report.txt permissions to 640
3. Set ~/workspace/permissions-lab/shared directory permissions to 770
4. Set ~/workspace/permissions-lab/secrets.env permissions to 600
5. Set ~/workspace/permissions-lab/webroot directory permissions to 755

Run **Check Solution** after making changes. Every task starts incomplete.
