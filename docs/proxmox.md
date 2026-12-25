# In a Proxmox container (LXC)

Boxspine gets its own small container, without Docker. Allow about ten minutes.

## 1. Download Debian

In the Proxmox interface, on the left, click the `local` storage, then **CT Templates** → **Templates**. Pick `debian-13-standard` and click **Download**.

A Debian 12 or 13 template is already in the list? Go to step 2.

## 2. Create the container

Click **Create CT**, at the top right, and fill in:

| Tab | What to enter |
|---|---|
| **General** | Hostname: `boxspine`, and a password. Leave "Unprivileged container" checked. |
| **Template** | The Debian template from step 1 |
| **Disks** | 8 GB |
| **CPU** | 1 core |
| **Memory** | 512 MB |
| **Network** | IPv4: `DHCP`. Your router gives the container an address, nothing to work out. |
| **DNS** | Leave as is |
| **Confirm** | Check "Start after created", then **Finish** |

## 3. Install Boxspine

On the left, click the new container, then **Console**. Log in as `root` with the password from step 2. Nothing shows while you type it: that's normal.

Copy these lines and paste them in the console (right-click → Paste):

```
apt update
apt install -y git python3-venv
git clone https://github.com/Ruddy942/Boxspine.git /opt/boxspine
python3 -m venv /opt/boxspine/venv
/opt/boxspine/venv/bin/pip install -r /opt/boxspine/requirements.txt
useradd --system --no-create-home boxspine
cp /opt/boxspine/boxspine.service /etc/systemd/system/
systemctl enable --now boxspine
```

## 4. Check

```
systemctl is-active boxspine
hostname -I
```

It should answer `active`, then the address of the container. In your browser, open that address followed by `:8090`, for example `http://192.168.1.50:8090`.

Next, on your phone and for the covers: [open Boxspine](open.md).

## 5. Keep it on

Click the container, then **Options**. Double-click **Start at boot** and check the box: Boxspine comes back by itself when Proxmox restarts.

With `DHCP`, the address may change one day. To keep it, reserve it in the settings of your router.

## Update

In the console of the container:

```
git -C /opt/boxspine pull
/opt/boxspine/venv/bin/pip install -r /opt/boxspine/requirements.txt
systemctl restart boxspine
```

Your collection is in `/var/lib/boxspine`, inside the container. Updates don't touch it.

---

[← All the ways to install](install.md)
