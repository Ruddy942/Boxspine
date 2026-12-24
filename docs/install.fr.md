# Installer Boxspine

Boxspine tourne sur une machine qui reste allumée chez toi (serveur, NAS, Raspberry Pi, vieux PC). Tu l'ouvres ensuite dans le navigateur de ton ordinateur ou de ton téléphone.

| Tu as… | Suis |
|---|---|
| Un NAS ou un serveur avec une interface web (Synology, Portainer…) | [Sans ligne de commande](#sans-ligne-de-commande) |
| Un serveur Linux, un Raspberry Pi, une machine virtuelle | [En ligne de commande](#en-ligne-de-commande) |
| Une machine Linux où tu ne veux pas de Docker, ou un conteneur Proxmox | [Sans Docker](#sans-docker) |

Déjà installé ? Vois comment [l'ouvrir hors de chez toi](#hors-de-chez-toi).

Il faut environ 300 Mo d'espace, plus les images de tes jeux, et une machine 64 bits (Intel, AMD ou ARM).

## Sans ligne de commande

Pour tout ce qui sait lancer un « projet » ou une « stack » Docker.

1. Ouvre l'appli Docker de ton NAS :
   - **Synology** : Container Manager → Projet → Créer.
   - **Portainer** : Stacks → Add stack.
2. Nomme-le `boxspine`.
3. Colle ceci dans l'éditeur :

   ```yaml
   services:
     boxspine:
       image: ghcr.io/ruddy942/boxspine:latest
       container_name: boxspine
       ports:
         - "8090:8090"
       volumes:
         - boxspine:/data
       restart: unless-stopped

   volumes:
     boxspine:
       name: boxspine
   ```

4. Lance-le, puis [ouvre Boxspine](#ouvrir-boxspine).

## En ligne de commande

Copie les commandes une par une. Si tu es connecté en `root`, enlève `sudo`.

### 1. Se connecter au serveur

Sur ton ordinateur, ouvre un terminal (sous Windows : menu Démarrer → **PowerShell**) et tape, avec ton nom d'utilisateur et l'adresse du serveur :

```
ssh utilisateur@192.168.1.50
```

Réponds `yes` la première fois, puis tape ton mot de passe. Rien ne s'affiche pendant que tu le tapes : c'est normal.

### 2. Installer Docker

Vérifie s'il est déjà là :

```
docker compose version
```

Si un numéro de version s'affiche, passe à l'étape 3. Sinon, sur Debian, Ubuntu ou Raspberry Pi OS :

```
curl -fsSL https://get.docker.com | sudo sh
```

C'est le script officiel de Docker. Il prend quelques minutes.

### 3. Télécharger les réglages de Boxspine

Ces commandes créent un dossier `boxspine` avec un seul petit fichier, `compose.yaml` :

```
mkdir -p ~/boxspine && cd ~/boxspine
curl -fLO https://raw.githubusercontent.com/Ruddy942/Boxspine/main/compose.yaml
```

### 4. Lancer

```
sudo docker compose up -d
```

Docker télécharge Boxspine et le lance. Il redémarrera aussi tout seul avec le serveur.

### 5. Vérifier

```
sudo docker ps --filter name=boxspine
```

Après quelques secondes, l'état doit être `Up … (healthy)`. Tu peux [ouvrir Boxspine](#ouvrir-boxspine).

### Commandes utiles

À lancer depuis le dossier : `cd ~/boxspine`

| Pour… | Commande |
|---|---|
| Mettre à jour | `sudo docker compose pull && sudo docker compose up -d` |
| Arrêter | `sudo docker compose stop` |
| Relancer | `sudo docker compose start` |
| Voir ce qui se passe | `sudo docker compose logs --tail 50` |
| Désinstaller en gardant ta collection | `sudo docker compose down` |
| Désinstaller et **effacer ta collection** | `sudo docker compose down --volumes` |

## Sans Docker

Pour Debian 12, Ubuntu 24.04 ou plus récent (Python 3.11 au minimum). Sur Proxmox, crée un conteneur Debian et lance ces commandes dans sa console, sans `sudo`.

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

Ta collection est dans `/var/lib/boxspine`.

**Mettre à jour :**

```
sudo git -C /opt/boxspine pull
sudo /opt/boxspine/venv/bin/pip install -r /opt/boxspine/requirements.txt
sudo systemctl restart boxspine
```

## Ouvrir Boxspine

Dans le navigateur d'un appareil du même réseau, tape l'adresse du serveur suivie de `:8090`, par exemple :

```
http://192.168.1.50:8090
```

Tu ne connais pas l'adresse ? Tape `hostname -I` sur le serveur : c'est le premier nombre.

**Sur téléphone**, ouvre la même adresse, puis « Ajouter à l'écran d'accueil » dans le menu du navigateur : Boxspine a sa propre icône, comme une appli.

**Pour les jaquettes**, va dans Réglages → **Jaquettes en ligne** et suis les étapes pour avoir une clé gratuite. Tu peux aussi commencer sans.

## Hors de chez toi

Chez toi, il n'y a rien à régler. Pour ouvrir Boxspine de l'extérieur, il faut l'un des deux :

| | Comment ça marche | Pour qui |
|---|---|---|
| **VPN personnel** (conseillé) | Ton téléphone rejoint ton réseau de n'importe où. Boxspine reste invisible depuis Internet. | Presque tout le monde |
| **VPS** (petit serveur loué) | Il donne une adresse publique à Boxspine et renvoie les visites chez toi. | Si tu sais déjà gérer un serveur |

- **VPN personnel** : avec [WireGuard](https://www.wireguard.com/), souvent intégré à la box ou au NAS, ou [Tailscale](https://tailscale.com/), qui marche sans ouvrir de port sur la box. Active le VPN, puis ouvre l'adresse du serveur suivie de `:8090` (avec Tailscale, l'adresse qu'il donne au serveur).
- **VPS** : relie-le à ton réseau par un VPN et installe dessus un proxy HTTPS, comme [Caddy](https://caddyserver.com/). **Mets d'abord un mot de passe à chaque profil** : tout le monde peut atteindre l'adresse.

Un abonnement VPN qui sert à masquer ton adresse (NordVPN et autres) ne fait pas ça.

**N'ouvre pas le port 8090 directement sur ta box** : la connexion n'est pas chiffrée, mots de passe compris.

## En cas de problème

- **La page ne s'ouvre pas.** Vérifie que l'adresse commence par `http://` (pas `https://`) et finit par `:8090`, et que ton appareil est sur le même réseau. Si le serveur a un pare-feu : `sudo ufw allow 8090/tcp`.
- **« port is already allocated ».** Une autre appli utilise le port 8090. Dans `compose.yaml`, remplace `"8090:8090"` par `"8091:8090"`, relance, et ouvre `:8091`.
- **« permission denied » avec Docker.** Ajoute `sudo` devant la commande.

## Sauvegarder

Réglages → **Copie de ma collection** enregistre toute la collection, images comprises, dans un seul fichier. « Remettre une copie » la remet en place, même sur une autre machine.

En ligne de commande (pour un profil sans mot de passe) :

```
curl -fo boxspine.zip http://localhost:8090/api/copie.zip
```

## Profils et mot de passe

Chaque profil a sa collection, ses réglages et son avatar. Le mot de passe est facultatif. Avec un seul profil sans mot de passe, l'appli s'ouvre directement. La clé IGDB et la liste des consoles sont communes à tous les profils.

Mot de passe oublié, avec Docker :

```
sudo docker exec boxspine python app.py reset-password "Nom du profil"
```

Sans Docker :

```
sudo -u boxspine env DATA_DIR=/var/lib/boxspine /opt/boxspine/venv/bin/python /opt/boxspine/app.py reset-password "Nom du profil"
```

## Tableau de bord (Homepage, etc.)

`/api/stats` donne les chiffres du premier profil, `/api/stats?profil=Nom` ceux d'un autre. Si le profil a un mot de passe, envoie son nom et son mot de passe en authentification HTTP « Basic ».

```yaml
widget:
  type: customapi
  url: http://192.168.1.50:8090/api/stats
  mappings:
    - field: jeux
      label: Jeux
    - field: consoles
      label: Consoles
```

Champs : `jeux`, `consoles`, `accessoires`, `envies`, `pretes` (jeux prêtés), `depense` (total dépensé).
