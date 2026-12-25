# Installer Boxspine

Boxspine s'ouvre dans le navigateur de ton ordinateur ou de ton téléphone. Le plus simple est de le lancer sur ton PC Windows : il marche tant que le PC est allumé.

Pour l'ouvrir à tout moment, mets-le sur une machine qui reste allumée : un serveur, un NAS, un Raspberry Pi ou un petit serveur loué (VPS).

## Choisir

| Tu as… | Suis |
|---|---|
| Un PC Windows | [Sur un PC Windows](windows.fr.md) |
| Proxmox | [Dans un conteneur Proxmox (LXC)](proxmox.fr.md) |
| Un NAS ou un serveur avec une interface web (Synology, Portainer…) | [Sur un NAS](nas.fr.md) |
| Un Raspberry Pi, un serveur ou une machine virtuelle Linux | [Avec Docker](docker.fr.md) |
| Une machine Linux où tu ne veux pas de Docker | [Sans Docker](linux.fr.md) |
| Rien chez toi, ou l'envie d'une adresse qui s'ouvre de partout | [Sur un VPS](vps.fr.md) |

Tu hésites sur la machine ? Vois la [configuration conseillée](specs.fr.md).

## Une fois installé

- [Ouvrir Boxspine](open.fr.md), sur ordinateur et téléphone, et quoi faire si la page ne s'ouvre pas
- [L'ouvrir hors de chez toi](away.fr.md)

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
