
## Learning Objectives

After this lesson, you will be able to:

- [ ] Explain what a shell is
- [ ] Explain what Bash is and why DevOps engineers use it
- [ ] Differentiate between the terminal, shell, and Bash
- [ ] Create your first shell script
- [ ] Understand the purpose of the shebang (`#!`)
- [ ] Execute shell scripts using different methods
- [ ] Understand executable permissions
- [ ] Check a command's exit status
- [ ] Recognize environment variables

---

# Why Learn Bash?

As a DevOps engineer, you'll rarely log into a Linux server just to run one command.
Instead, you'll automate repetitive tasks.

Imagine you need to:

- Create 20 users
- Deploy a web application
- Restart multiple services
- Backup databases every night
- Monitor disk usage
- Configure hundreds of servers

Running commands manually is slow and error-prone.
A Bash script allows you to perform all of these tasks automatically.
That's why Bash is one of the first scripting languages every DevOps engineer learns.

---
# What is a Shell?

A **shell** is a program that allows you to interact with the operating system. Instead of clicking buttons like Windows, you type commands.

Example:
```bash
pwd
ls
mkdir project
```

The shell reads your command, passes it to Linux, and prints the result. Think of it as a translator between you and the operating system.

```
You
 ↓
Shell
 ↓
Linux Kernel
 ↓
Hardware
```

Without the shell, Linux wouldn't know what you want it to do.

---

# What is Bash?

**Bash** stands for:
> **Bourne Again SHell**

It is the most popular shell on Linux. When people say "Open a terminal," most of the time they're actually opening a Bash shell.

Bash understands commands like:
```bash
ls
cd
pwd
cp
mv
grep
find
```

But Bash can do much more than running commands. It can:
- Store values
- Make decisions
- Repeat tasks
- Read files
- Execute programs
- Automate entire deployments

That's why Bash is considered a scripting language.

---

# Terminal vs Shell vs Bash

These terms confuse almost everyone.

### Terminal
The application you type commands into. Examples:
- GNOME Terminal
- Windows Terminal
- iTerm2
- VS Code Terminal

Think of it as the window.

### Shell
The program running inside the terminal. Examples:
- Bash
- Zsh
- Fish
- Dash

The shell executes your commands.

### Bash
One specific shell.

```
Terminal
    │
    ▼
 Bash Shell
    │
    ▼
 Linux
```

---

# What is a Shell Script?

A shell script is simply a text file containing Bash commands. Instead of typing:
```bash
mkdir project
cd project
touch app.js
mkdir logs
```
every day, you write them once.

Example:
```bash
mkdir project
cd project
touch app.js
mkdir logs
```

Save it as `setup.sh`. Now execute one file instead of four commands. That's automation.

---

# Your First Script

Create a file:
```bash
touch hello.sh
```

Open it:
```bash
nano hello.sh
```

Write:
```bash
echo "Hello LearnOps!"
```

Save the file. Run it:
```bash
bash hello.sh
```

Output:
```text
Hello LearnOps!
```

Congratulations. You just automated your first task.

---

# The Shebang (#!)

Almost every Bash script starts with:
```bash
#!/bin/bash
```

This line is called the **shebang**. It tells Linux: "Execute this file using Bash." Without it, Linux may use a different shell.

Example:
```bash
#!/bin/bash
echo "Deploying..."
```

For maximum portability many developers use:
```bash
#!/usr/bin/env bash
```

Both are common. For this course we'll use `#!/bin/bash` because it's easier to understand.

---

# Executing Scripts

There are multiple ways.

### Method 1
```bash
bash hello.sh
```
Bash reads the file and executes it.

### Method 2
```bash
sh hello.sh
```
Uses the system's default shell. Some Bash features may not work.

### Method 3
Make the script executable:
```bash
chmod +x hello.sh
```
Then run it:
```bash
./hello.sh
```
This is the most common method in DevOps.

---

# Why "./"?

Many beginners ask: why not simply type `hello.sh`? Linux searches for programs only in directories listed in the **PATH** variable. Your current directory is usually **not** included. So you specify `./hello.sh`. The `./` means: "Execute the file located in the current directory."

---

# File Permissions

Linux protects files using permissions. View them:
```bash
ls -l
```

Example:
```text
-rwxr-xr-x hello.sh
```

Notice the **x**. It means "executable." If the script isn't executable:
```bash
./hello.sh
```
You'll see:
```text
Permission denied
```

Grant permission:
```bash
chmod +x hello.sh
```

Now it runs successfully.

---

# Exit Status

Every Linux command returns a number.
```bash
ls
echo $?
```

Output:
```text
0
```

Zero means "success." Example:
```bash
ls file-that-does-not-exist
echo $?
```

Output:
```text
2
```

Any non-zero value means something failed. Later you'll use exit codes in deployment scripts and CI/CD pipelines.

---

# Environment Variables

Bash stores important information inside variables provided by Linux. Examples:
```bash
echo $HOME
echo $USER
echo $PWD
echo $PATH
```

Example output:
```text
/home/learner
learner
/home/learner
/usr/local/bin:/usr/bin:/bin
```

You'll create your own variables in the next lesson.

---

# Real DevOps Example

Imagine your company deploys a web application. Instead of running:
```bash
git pull
npm install
npm run build
pm2 restart app
```
every day, create one script:
```bash
#!/bin/bash
git pull
npm install
npm run build
pm2 restart app
echo "Deployment complete."
```

Now deployment becomes:
```bash
./deploy.sh
```

One command. Four operations. That's the power of Bash.

---

# Common Mistakes

1. Forgetting the shebang.
2. Forgetting `chmod +x`.
3. Running `hello.sh` instead of `./hello.sh`.
4. Assuming every shell is Bash.
5. Ignoring exit codes after important commands.

---

# Quick Reference Card

```bash
touch hello.sh          # Create script
nano hello.sh           # Edit script
bash hello.sh           # Run with Bash
chmod +x hello.sh       # Make executable
./hello.sh              # Execute directly
ls -l                   # View permissions
echo $?                 # Show exit status
echo $HOME              # Home directory
echo $USER              # Current user
echo $PATH              # Executable search path
```

---

# Understanding the PATH Variable

One of the most important environment variables is **PATH**. View it:
```bash
echo $PATH
```

Example:
```text
/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin
```

Linux searches these directories whenever you run a command. For example, when you type `ls`, Linux actually searches each directory in `$PATH` until it finds the executable. Equivalent to:
```bash
/usr/bin/ls
```

If a command isn't in one of these directories, Linux won't find it. That's why scripts in your current directory require `./script.sh` instead of simply `script.sh`.

---

# Where Are Bash Scripts Stored?

There is no special location. You can save a Bash script anywhere. Examples:
```text
/home/learner/scripts/
/opt/scripts/
/usr/local/bin/
/tmp/
```

During development, most people keep scripts inside their project folder. Example:
```text
my-project/
├── app/
├── docker/
├── nginx/
├── deploy.sh
├── backup.sh
└── start.sh
```

---

# Comments in Bash

Comments help explain your code. Anything after `#` is ignored by Bash. Example:
```bash
# This script starts the application
echo "Starting..."
# Start the web server
systemctl start nginx
```

Use comments to explain **why** something is done, not just **what** it does.

---

# Script Naming Conventions

Although Linux doesn't require an extension, `.sh` is the standard. Examples:
```text
deploy.sh
backup.sh
health-check.sh
cleanup.sh
```

Use meaningful names. Good:
```text
backup-database.sh
restart-nginx.sh
deploy-api.sh
```

Poor:
```text
script.sh
test.sh
new.sh
abc.sh
```

---

# Running Multiple Commands

A Bash script simply executes commands from top to bottom. Example:
```bash
#!/bin/bash
echo "Creating project..."
mkdir project
cd project
touch README.md
echo "Done!"
```

Output:
```text
Creating project...
Done!
```

---

# Making Scripts Reusable

Imagine you create a project every week. Instead of typing:
```bash
mkdir project
cd project
touch README.md
mkdir src
mkdir logs
```
every time, store them in a script:
```bash
#!/bin/bash
mkdir project
cd project
touch README.md
mkdir src
mkdir logs
```

Now the setup takes one command. This is the foundation of automation.

---

# Where Bash Is Used in DevOps

Bash appears almost everywhere in DevOps. Examples include:
- CI/CD pipelines
- Docker entrypoint scripts
- Deployment automation
- Backup scripts
- Monitoring scripts
- Health checks
- Server provisioning
- Log analysis
- Cron jobs
- System administration

Even if you later learn Python or Go, you'll still encounter Bash daily.

---

# Best Practices

### Always start with a shebang
```bash
#!/bin/bash
```

### Use meaningful file names
Good: `deploy.sh`
Bad: `test.sh`

### Keep scripts focused
One script should perform one task well. Examples:
- deploy.sh
- backup.sh
- cleanup.sh

Instead of one giant script that does everything.

### Comment complex logic
Future you will thank present you.
```bash
# Restart nginx after copying configuration
systemctl restart nginx
```

### Test scripts in a safe environment
Never test deployment scripts on production servers first. Use a virtual machine, Docker container, or test server.

---

# Real DevOps Scenario

A developer asks you to deploy a new release. Without Bash:
```bash
git pull
npm install
npm run build
pm2 restart api
pm2 restart frontend
echo "Deployment finished"
```

Every deployment requires typing every command again. With Bash:
```bash
#!/bin/bash
git pull
npm install
npm run build
pm2 restart api
pm2 restart frontend
echo "Deployment finished."
```

Deployment now becomes:
```bash
./deploy.sh
```

This is why DevOps engineers automate repetitive work.

---

# Summary

In this lesson you learned:
- What a shell is
- What Bash is
- The difference between Terminal, Shell, and Bash
- How shell scripts work
- The purpose of the shebang
- Different ways to execute scripts
- Why executable permissions matter
- What exit codes are
- What environment variables are
- Where Bash is used in DevOps

You now have the foundation required to begin writing Bash scripts. In the next lesson, you'll learn how to make scripts interactive using:
- Variables
- User input
- Arithmetic operators
- Comparison operators
- String operators

This is where Bash starts becoming a real programming language.

---

# Quick Reference Card

```bash
#!/bin/bash            # Shebang
touch script.sh        # Create script
nano script.sh         # Edit script
bash script.sh         # Execute with Bash
sh script.sh           # Execute with sh
chmod +x script.sh     # Make executable
./script.sh            # Run executable script
ls -l                  # View permissions
echo $?                # Previous command exit code
echo $HOME             # Home directory
echo $USER             # Current user
echo $PWD              # Current directory
echo $PATH             # Executable search path
which ls               # Show executable location
```