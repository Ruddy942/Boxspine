# Avec Docker

Copie les commandes une par une. 
Si tu es connecté en `root`, enlève `sudo`.

## 1. Se connecter au serveur

Sur ton ordinateur, ouvre un terminal (sous Windows : menu Démarrer → **PowerShell**) et tape, avec ton nom d'utilisateur et l'adresse du serveur :

```
ssh utilisateur@192.168.1.50
```

Réponds `yes` la première fois, puis tape ton mot de passe. Rien ne s'affiche pendant que tu le tapes : c'est normal.

## 2. Installer Docker

Vérifie s'il est déjà là :

```
docker compose version
```

Si un numéro de version s'affiche, passe à l'étape 3. Sinon, sur Debian, Ubuntu ou Raspberry Pi OS :

```
curl -fsSL https://get.docker.com | sudo sh
```

C'est le script officiel de Docker. Il prend quelques minutes.

## 3. Télécharger les réglages de Boxspine

Ces commandes créent un dossier `boxspine` avec un seul petit fichier, `compose.yaml` :

```
mkdir -p ~/boxspine && cd ~/boxspine
curl -fLO https://raw.githubusercontent.com/Ruddy942/Boxspine/main/compose.yaml
```

## 4. Lancer

```
sudo docker compose up -d
```

Docker télécharge Boxspine et le lance. Il redémarrera aussi tout seul avec le serveur.

Ta collection est stockée sur le serveur, dans un volume Docker nommé `boxspine`.

## 5. Vérifier

```
sudo docker ps --filter name=boxspine
```

Après quelques secondes, l'état doit être `Up … (healthy)`. Tu peux [ouvrir Boxspine](open.fr.md).

## Commandes utiles

À lancer depuis le dossier : `cd ~/boxspine`

| Pour… | Commande |
|---|---|
| Mettre à jour | `sudo docker compose pull && sudo docker compose up -d` |
| Arrêter | `sudo docker compose stop` |
| Relancer | `sudo docker compose start` |
| Voir ce qui se passe | `sudo docker compose logs --tail 50` |
| Désinstaller en gardant ta collection | `sudo docker compose down` |
| Désinstaller et **effacer ta collection** | `sudo docker compose down --volumes` |

---

[← Toutes les installations](install.fr.md)
