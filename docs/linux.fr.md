# Sur Linux, sans Docker

Pour Debian 12, Ubuntu 24.04 ou plus récent (Python 3.11 au minimum). Tu as Proxmox ? Suis plutôt [cette page](proxmox.fr.md).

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

Vérifie que la réponse est `active` :

```
systemctl is-active boxspine
```

Tu peux maintenant [ouvrir Boxspine](open.fr.md).

Ta collection est dans `/var/lib/boxspine`.

**Mettre à jour :**

```
sudo git -C /opt/boxspine pull
sudo /opt/boxspine/venv/bin/pip install -r /opt/boxspine/requirements.txt
sudo systemctl restart boxspine
```

---

[← Toutes les installations](install.fr.md)
