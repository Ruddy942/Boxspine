# Installer Boxspine

Boxspine s'ouvre dans le navigateur de ton ordinateur ou de ton téléphone. Le plus simple est de le lancer sur ton PC Windows : il marche tant que le PC est allumé.

Pour l'ouvrir à tout moment, mets-le sur une machine qui reste allumée : un serveur, un NAS, un Raspberry Pi ou un petit serveur loué (VPS).

| Tu as… | Suis |
|---|---|
| Un PC Windows | [Sur un PC Windows](#sur-un-pc-windows) |
| Un NAS ou un serveur avec une interface web (Synology, Portainer…) | [Sans ligne de commande](#sans-ligne-de-commande) |
| Un serveur Linux, un Raspberry Pi, une machine virtuelle | [En ligne de commande](#en-ligne-de-commande) |
| Une machine Linux où tu ne veux pas de Docker, ou un conteneur Proxmox | [Sans Docker](#sans-docker) |
| Rien chez toi, ou l'envie d'une adresse qui s'ouvre de partout | [Sur un VPS](#sur-un-vps) |

Déjà installé chez toi ? Vois comment [l'ouvrir hors de chez toi](#hors-de-chez-toi).

## Configuration conseillée

Boxspine est léger : un Raspberry Pi ou un vieux PC suffit largement.

### Dans son propre conteneur (Proxmox, LXC)

| | Ce qu'il consomme vraiment | Conseillé |
|---|---|---|
| **Processeur** | presque rien | 1 cœur |
| **Mémoire** | 40 Mo, jusqu'à 200 Mo quand il traite une très grosse photo | 512 Mo |
| **Disque** | 1 Go, avec le système et 300 jeux | 8 Go |

Mesuré sur un conteneur Debian avec 300 jeux, jaquettes et captures d'écran comprises.

**Ça représente combien de jeux ?** Un jeu prend environ 0,5 Mo :

| Disque du conteneur | Jeux |
|---|---|
| 2 Go | environ 2 000 |
| 4 Go | environ 6 000 |
| 8 Go | environ 13 000 |

### Avec Docker, sur une machine que tu as déjà

Rien à réserver : Boxspine partage la machine avec le reste. Vérifie juste qu'il y a la place :

- **Mémoire** : 256 Mo libres. C'est moins que pour un conteneur, car le système tourne déjà.
- **Disque** : 1 Go libre, assez pour Boxspine et environ 1 000 jeux.

### Sur une machine virtuelle ou un VPS

1 cœur, 1 Go de mémoire et 10 Go de disque, car il y a aussi tout un système et Docker à faire tourner. Les plus petites offres suffisent.

Dans tous les cas, il faut un processeur 64 bits : Intel, AMD ou ARM.

## Sur un PC Windows

Pour Windows 10 et 11. Rien d'autre à installer.

1. Télécharge [Boxspine.exe](https://github.com/Ruddy942/Boxspine/releases/latest/download/Boxspine.exe) et range-le où tu veux, par exemple dans Documents.
2. Double-clique dessus.
3. Windows peut afficher un écran bleu, « Windows a protégé votre ordinateur », car le programme n'est pas signé (une signature est payante). Clique sur **Informations complémentaires**, puis sur **Exécuter quand même**.
4. Windows peut aussi poser une question sur le réseau. Pour ouvrir Boxspine sur ton téléphone, autorise seulement les **réseaux privés**. Sinon, clique sur Annuler.

Après quelques secondes, Boxspine s'ouvre dans ton navigateur, avec cette petite fenêtre :

![La fenêtre de Boxspine, avec l'adresse pour ce PC et celle pour le téléphone](images/windows.fr.png)

- **Sur ton téléphone**, tape la deuxième adresse. Il doit être sur le même Wi-Fi.
- **Pour arrêter**, ferme la petite fenêtre. **Pour relancer**, double-clique sur `Boxspine.exe`.
- **Ta collection** est stockée sur ce PC, dans `%LOCALAPPDATA%\Boxspine`. Colle ceci dans la barre d'adresse de l'Explorateur pour l'ouvrir.
- **Pour mettre à jour** : un point rouge sur le bouton Réglages signale une nouvelle version. Ferme Boxspine, télécharge le nouveau fichier et remplace l'ancien. Ta collection reste.
- **Pour désinstaller**, supprime `Boxspine.exe`. Pour effacer aussi ta collection, supprime son dossier.

Tu passes à un serveur plus tard ? Réglages → **Copie de ma collection** sur le PC, puis « Remettre une copie » sur le serveur.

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

Ta collection est stockée sur le serveur, dans un volume Docker nommé `boxspine`.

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

Pour Debian 12, Ubuntu 24.04 ou plus récent (Python 3.11 au minimum). Sur Proxmox, crée un conteneur Debian (non privilégié, 1 cœur, 512 Mo de mémoire, 8 Go de disque) et lance ces commandes dans sa console, sans `sudo`.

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

## Sur un VPS

Tu loues un petit serveur, tu installes Boxspine dessus et tu l'ouvres comme n'importe quel site. La page est visible de tout Internet : ces étapes ajoutent donc aussi le HTTPS et un mot de passe.

Il te faut :

- un VPS sous Debian ou Ubuntu, où rien d'autre n'utilise les ports 80 et 443,
- un nom de domaine (ou un sous-domaine) qui pointe vers l'adresse du VPS : un enregistrement `A`, chez l'entreprise où tu as acheté le nom.

### 1. Installer Docker sur le VPS

Connecte-toi au VPS et installe Docker : étapes 1 et 2 de [En ligne de commande](#en-ligne-de-commande).

### 2. Télécharger les réglages

Remplace `jeux.exemple.fr` par ton nom de domaine :

```
mkdir -p ~/boxspine && cd ~/boxspine
curl -fL -o compose.yaml https://raw.githubusercontent.com/Ruddy942/Boxspine/main/compose.vps.yaml
echo "DOMAIN=jeux.exemple.fr" > .env
```

### 3. Lancer Boxspine, encore caché

```
sudo docker compose up -d boxspine
```

Pour l'instant, seul le VPS peut l'ouvrir.

### 4. Mettre ton mot de passe

Sur **ton ordinateur**, ouvre un deuxième terminal. Cette commande te donne un accès privé au VPS ; laisse-la ouverte :

```
ssh -L 8090:localhost:8090 utilisateur@adresse-du-vps
```

Ouvre `http://localhost:8090` dans ton navigateur, clique sur ton avatar en haut à droite et mets un **mot de passe long**. Si tu ajoutes d'autres profils, donne-leur-en un aussi.

Le port 8090 est déjà pris sur ton ordinateur ? Tape `-L 8091:localhost:8090` et ouvre `:8091`.

### 5. Mettre en ligne

Sur le VPS :

```
cd ~/boxspine
sudo docker compose up -d
```

Ouvre `https://jeux.exemple.fr` : Boxspine demande ton mot de passe. Le certificat est demandé et renouvelé tout seul ; la première fois peut prendre une minute.

Si la page ne s'ouvre pas, vérifie que le nom pointe vers le VPS et que les ports 80 et 443 sont ouverts chez ton hébergeur, puis regarde `sudo docker compose logs --tail 50 https`.

Les [commandes utiles](#commandes-utiles) sont les mêmes. Pense aussi à mettre à jour le VPS lui-même : `sudo apt update && sudo apt upgrade`.

## Ouvrir Boxspine

Dans le navigateur d'un appareil du même réseau, tape l'adresse du serveur suivie de `:8090`, par exemple :

```
http://192.168.1.50:8090
```

Tu ne connais pas l'adresse ? Tape `hostname -I` sur le serveur : c'est le premier nombre.

**Sur téléphone**, ouvre la même adresse, puis « Ajouter à l'écran d'accueil » dans le menu du navigateur : Boxspine a sa propre icône, comme une appli.

**Pour les jaquettes**, va dans Réglages → **Jaquettes en ligne** et suis les étapes pour avoir une clé gratuite. Tu peux aussi commencer sans.

## Hors de chez toi

Chez toi, il n'y a rien à régler. Pour ouvrir Boxspine de l'extérieur, choisis :

| | Où est ta collection | Comment tu l'ouvres |
|---|---|---|
| **VPN personnel** | Chez toi | Tu actives le VPN, puis tu ouvres l'adresse habituelle |
| **VPS** | Sur un petit serveur loué | Tu ouvres une page web, de n'importe où |

**VPN personnel**

- [WireGuard](https://www.wireguard.com/) est souvent intégré à la box ou au NAS.
- [Tailscale](https://tailscale.com/) marche sans ouvrir de port sur la box. Utilise l'adresse qu'il donne au serveur, suivie de `:8090`.
- Un abonnement VPN qui sert à masquer ton adresse (NordVPN et autres) ne fait pas ça.

**VPS**

Installe Boxspine directement [sur le VPS](#sur-un-vps). Tu as déjà une collection chez toi ? Réglages → **Copie de ma collection** sur l'ancien, puis « Remettre une copie » sur le nouveau.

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

Sous Windows, dans PowerShell, depuis le dossier du programme :

```
.\Boxspine.exe reset-password "Nom du profil"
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
