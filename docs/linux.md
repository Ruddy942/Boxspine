# On Linux, without Docker

For Debian 12, Ubuntu 24.04 or later (Python 3.11 at least). Using Proxmox? Follow [this page](proxmox.md) instead.

```
sudo apt update
sudo apt install -y git python3-venv
sudo git clone https://github.com/Ruddy942/Boxspine.git /opt/boxspine
sudo python3 -m venv /opt/boxspine/venv
sudo /opt/boxspine/venv/bin/pip install -r /opt/boxspine/requirements.txt
sudo useradd --system --no-create-home boxspine
sudo cp /opt/boxspine/boxspine.service /etc/systemd/system/
sudo systemctl enable --now boxspine
```

Check that it answers `active`:

```
systemctl is-active boxspine
```

You can now [open Boxspine](open.md).

Your collection is in `/var/lib/boxspine`.

**Update:**

```
sudo git -C /opt/boxspine pull
sudo /opt/boxspine/venv/bin/pip install -r /opt/boxspine/requirements.txt
sudo systemctl restart boxspine
```

---

[← All the ways to install](install.md)
