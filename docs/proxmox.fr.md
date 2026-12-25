# Dans un conteneur Proxmox (LXC)

Boxspine a son propre petit conteneur, sans Docker. Compte une dizaine de minutes.

## 1. Télécharger Debian

Dans l'interface de Proxmox, à gauche, clique sur le stockage `local`, puis sur **Modèles de conteneurs** → **Modèles**. Choisis `debian-13-standard` et clique sur **Télécharger**.

Un modèle Debian 12 ou 13 est déjà dans la liste ? Passe à l'étape 2.

## 2. Créer le conteneur

Clique sur **Créer un conteneur**, en haut à droite, et remplis :

| Onglet | Quoi mettre |
|---|---|
| **Général** | Nom d'hôte : `boxspine`, et un mot de passe. Laisse « Conteneur non privilégié » coché. |
| **Modèle** | Le modèle Debian de l'étape 1 |
| **Disques** | 8 Go |
| **Processeur** | 1 cœur |
| **Mémoire** | 512 Mo |
| **Réseau** | IPv4 : `DHCP`. Ta box donne une adresse au conteneur, tu n'as rien à calculer. |
| **DNS** | Ne change rien |
| **Confirmation** | Coche « Démarrer après création », puis **Terminer** |

## 3. Installer Boxspine

À gauche, clique sur le nouveau conteneur, puis sur **Console**. Connecte-toi avec `root` et le mot de passe de l'étape 2. Rien ne s'affiche pendant que tu le tapes : c'est normal.

Copie ces lignes et colle-les dans la console (clic droit → Coller) :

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

## 4. Vérifier

```
systemctl is-active boxspine
hostname -I
```

La réponse doit être `active`, puis l'adresse du conteneur. Dans ton navigateur, ouvre cette adresse suivie de `:8090`, par exemple `http://192.168.1.50:8090`.

La suite, sur téléphone et pour les jaquettes : [ouvrir Boxspine](open.fr.md).

## 5. Le garder allumé

Clique sur le conteneur, puis sur **Options**. Double-clique sur **Démarrer à l'amorçage** et coche la case : Boxspine revient tout seul quand Proxmox redémarre.

Avec `DHCP`, l'adresse peut changer un jour. Pour la garder, réserve-la dans les réglages de ta box.

## Mettre à jour

Dans la console du conteneur :

```
git -C /opt/boxspine pull
/opt/boxspine/venv/bin/pip install -r /opt/boxspine/requirements.txt
systemctl restart boxspine
```

Ta collection est dans `/var/lib/boxspine`, à l'intérieur du conteneur. Les mises à jour n'y touchent pas.

---

[← Toutes les installations](install.fr.md)
