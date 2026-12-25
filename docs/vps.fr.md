# Sur un VPS

Tu loues un petit serveur, tu installes Boxspine dessus et tu l'ouvres comme n'importe quel site. La page est visible de tout Internet : ces étapes ajoutent donc aussi le HTTPS et un mot de passe.

Il te faut :

- un VPS sous Debian ou Ubuntu, où rien d'autre n'utilise les ports 80 et 443,
- un nom de domaine (ou un sous-domaine) qui pointe vers l'adresse du VPS : un enregistrement `A`, chez l'entreprise où tu as acheté le nom.

## 1. Installer Docker sur le VPS

Connecte-toi au VPS et installe Docker : étapes 1 et 2 de [Avec Docker](docker.fr.md).

## 2. Télécharger les réglages

Remplace `jeux.exemple.fr` par ton nom de domaine :

```
mkdir -p ~/boxspine && cd ~/boxspine
curl -fL -o compose.yaml https://raw.githubusercontent.com/Ruddy942/Boxspine/main/compose.vps.yaml
echo "DOMAIN=jeux.exemple.fr" > .env
```

## 3. Lancer Boxspine, encore caché

```
sudo docker compose up -d boxspine
```

Pour l'instant, seul le VPS peut l'ouvrir.

## 4. Mettre ton mot de passe

Sur **ton ordinateur**, ouvre un deuxième terminal. Cette commande te donne un accès privé au VPS ; laisse-la ouverte :

```
ssh -L 8090:localhost:8090 utilisateur@adresse-du-vps
```

Ouvre `http://localhost:8090` dans ton navigateur, clique sur ton avatar en haut à droite et mets un **mot de passe long**. Si tu ajoutes d'autres profils, donne-leur-en un aussi.

Le port 8090 est déjà pris sur ton ordinateur ? Tape `-L 8091:localhost:8090` et ouvre `:8091`.

## 5. Mettre en ligne

Sur le VPS :

```
cd ~/boxspine
sudo docker compose up -d
```

Ouvre `https://jeux.exemple.fr` : Boxspine demande ton mot de passe. Le certificat est demandé et renouvelé tout seul ; la première fois peut prendre une minute.

Si la page ne s'ouvre pas, vérifie que le nom pointe vers le VPS et que les ports 80 et 443 sont ouverts chez ton hébergeur, puis regarde `sudo docker compose logs --tail 50 https`.

Les [commandes utiles](docker.fr.md#commandes-utiles) sont les mêmes. Pense aussi à mettre à jour le VPS lui-même : `sudo apt update && sudo apt upgrade`.

---

[← Toutes les installations](install.fr.md)
