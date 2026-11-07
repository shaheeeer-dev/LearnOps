# VPS lab host setup and replacement

This runbook connects the Render-hosted LearnOps backend to a VPS that runs only Docker lab containers.

The backend code is reusable across VPS providers. It uses the local Docker socket when no remote settings are present; otherwise it uses SSH with a pinned VPS host fingerprint. Configure a remote host only when you are ready to use VPS-backed labs.

The VPS holds Docker, the lab image, and the learnops Linux account. Keep the public API, database, Redis, and their secrets on their existing services. The VPS does not need the backend's production .env values.

If Docker, the GitHub checkout, or the lab image are already prepared on a host, skip those completed steps. Follow all steps for a fresh or replacement VPS.

## Before you begin

Use an Ubuntu 24.04 x86-64 VPS, or check the Docker install guide for the current supported Ubuntu releases: [Install Docker Engine on Ubuntu](https://docs.docker.com/engine/install/ubuntu/).

Have these accounts available:

- The GitHub repository containing this project.
- The Render workspace that hosts the LearnOps backend.
- A Linux administrator login for the VPS.

Do not share or commit private SSH keys. Use separate keys for GitHub repository access and Render-to-VPS access.

## 1. Install Docker and Git on the VPS

Log in to the VPS using the administrator account from the provider. Install Docker Engine and its Compose plugin using Docker's official Ubuntu instructions. Install Git if it is not already present:

    sudo apt update
    sudo apt install -y git

Confirm Docker is working:

    sudo systemctl enable --now docker
    sudo docker run --rm hello-world
    sudo docker compose version

Do not publish Docker's API on TCP ports 2375 or 2376. The backend will access it over SSH.

## 2. Create the lab-host account

Create the account if it does not already exist, then grant it access to Docker:

    sudo adduser --disabled-password --gecos "" learnops
    sudo install -d -m 700 -o learnops -g learnops /home/learnops/.ssh
    sudo usermod -aG docker learnops

If learnops already exists, skip the adduser command. Docker-group membership gives this account root-equivalent control of the VPS because it can control the Docker daemon.

## 3. Give the VPS read-only access to GitHub

Generate a dedicated repository key on the VPS:

    sudo -u learnops ssh-keygen -t ed25519 -C learnops-vps-repo-readonly -f /home/learnops/.ssh/learnops_github -N ""
    sudo cat /home/learnops/.ssh/learnops_github.pub

Copy the public key printed by the second command. In GitHub, open the private LearnOps repository, go to Settings → Deploy keys, add the key, and leave write access disabled.

Create the SSH configuration for the learnops account:

    sudo nano /home/learnops/.ssh/config

Paste these lines:

    Host github.com
      HostName github.com
      User git
      IdentityFile /home/learnops/.ssh/learnops_github
      IdentitiesOnly yes

Save with Ctrl+O, Enter, then Ctrl+X. Set permissions and clone the repository:

    sudo chown -R learnops:learnops /home/learnops/.ssh
    sudo chmod 600 /home/learnops/.ssh/config /home/learnops/.ssh/learnops_github
    sudo chmod 644 /home/learnops/.ssh/learnops_github.pub
    sudo install -d -o learnops -g learnops /opt/learnops
    sudo -u learnops git clone git@github.com:YOUR_GITHUB_OWNER/LearnOps.git /opt/learnops/LearnOps

The GitHub repository key is only for cloning code. Keep it separate from the key Render will use to connect to Docker.

## 4. Build the lab image on the VPS

Build the image from the repository root:

    cd /opt/learnops/LearnOps
    sudo docker build -f backend/docker/Dockerfile.lab -t learnops-lab:latest .

Check that it exists:

    sudo docker image ls learnops-lab

When lab files change later, update the checkout and rebuild:

    cd /opt/learnops/LearnOps
    sudo -u learnops git pull
    sudo docker build -f backend/docker/Dockerfile.lab -t learnops-lab:latest .

## 5. Allow Render to connect to Docker

On your Mac, make a separate key for this VPS. Use a new filename for each new VPS so an older key is not overwritten:

    ssh-keygen -t ed25519 -f ~/.ssh/learnops_render_lab_newvps -C learnops-render-lab -N ""
    cat ~/.ssh/learnops_render_lab_newvps.pub

Copy the public key printed by the second command. On the VPS, append it as a new line in /home/learnops/.ssh/authorized_keys:

    sudo nano /home/learnops/.ssh/authorized_keys

Keep any existing lines. Save with Ctrl+O, Enter, then Ctrl+X. Then run:

    sudo chown learnops:learnops /home/learnops/.ssh/authorized_keys
    sudo chmod 600 /home/learnops/.ssh/authorized_keys
    sudo usermod -aG docker learnops
    sudo ssh-keygen -lf /etc/ssh/ssh_host_ed25519_key.pub -E sha256

Copy the full SHA256:... fingerprint printed by the last command. This is the VPS SSH server fingerprint, not the fingerprint of either client key.

## 6. Set the new VPS values in Render

In the Render Dashboard, open the LearnOps backend service → Environment → Secret Files. Add a secret file named learnops_render_lab_newvps. On your Mac, run:

    cat ~/.ssh/learnops_render_lab_newvps

Paste that private key into the Render secret file. Do not put it in GitHub or chat. Render makes each service secret file available under /etc/secrets/ using its filename; the backend image includes access to Render's secret-file group. See [Render's Docker secrets guide](https://render.com/docs/docker-secrets).

Set these environment variables on the same Render backend service:

| Variable | Value |
| --- | --- |
| LAB_DOCKER_HOST | The new VPS public IP from the provider dashboard |
| LAB_DOCKER_SSH_PORT | 22 |
| LAB_DOCKER_USER | learnops |
| LAB_DOCKER_SSH_PRIVATE_KEY_FILE | /etc/secrets/learnops_render_lab_newvps |
| LAB_DOCKER_SSH_HOST_FINGERPRINT | The new VPS's full SHA256:... fingerprint |
| LAB_IMAGE | learnops-lab:latest |

The generated key has no passphrase, so leave LAB_DOCKER_SSH_PASSPHRASE unset. Save the variables and deploy the backend. If your VPS firewall restricts SSH by source address, use the backend service's current outbound ranges from Render Dashboard → Connect → Outbound. The ranges depend on Render region; dedicated outbound IPs are a separate paid option.

## 7. Verify the connection

First check the public API:

    curl -i https://YOUR_API_DOMAIN/api/health

Then sign in to LearnOps, start a new lab, connect to its terminal, and complete a validation task. The health endpoint only confirms the API, database, and Redis; starting and using a lab confirms the VPS connection.

Keep YOUR_API_DOMAIN pointed at the backend service. No DNS change is part of the VPS lab-host setup.

## Replacing or retiring a VPS

If you renew the same VPS without recreating it, its settings can stay as they are. A replacement VPS has its own public IP and SSH host fingerprint. Repeat steps 2 through 6 for the new host. Use a new Render SSH key and secret-file name, then replace the host, key-file path, and host fingerprint in Render. The backend source code does not need VPS-specific edits.

Running lab containers and files inside them live on the VPS disk and do not move to a replacement VPS. Users should finish or restart their labs after the switch. Once a new host is working, remove the old Render public key from the old VPS and delete its Render secret file.

If there is a gap with no VPS, remove the LAB_DOCKER_HOST, LAB_DOCKER_USER, LAB_DOCKER_SSH_PRIVATE_KEY_FILE, LAB_DOCKER_SSH_HOST_FINGERPRINT, and LAB_DOCKER_SSH_PASSPHRASE settings from Render. The API and other services keep running, but starting labs will be unavailable until the next VPS is configured. Do not remove the working host settings before a replacement is ready.
