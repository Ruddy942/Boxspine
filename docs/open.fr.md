# Ouvrir Boxspine

Dans le navigateur d'un appareil du même réseau, tape l'adresse du serveur suivie de `:8090`, par exemple :

```
http://192.168.1.50:8090
```

Tu ne connais pas l'adresse ? Tape `hostname -I` sur le serveur : c'est le premier nombre.

**Sur téléphone**, ouvre la même adresse, puis « Ajouter à l'écran d'accueil » dans le menu du navigateur : Boxspine a sa propre icône, comme une appli.

**Pour les jaquettes**, va dans Réglages → **Jaquettes en ligne** et suis les étapes pour avoir une clé gratuite. Tu peux aussi commencer sans.

## En cas de problème

- **La page ne s'ouvre pas.** Vérifie que l'adresse commence par `http://` (pas `https://`) et finit par `:8090`, et que ton appareil est sur le même réseau. Si le serveur a un pare-feu : `sudo ufw allow 8090/tcp`.
- **« port is already allocated ».** Une autre appli utilise le port 8090. Dans `compose.yaml`, remplace `"8090:8090"` par `"8091:8090"`, relance, et ouvre `:8091`.
- **« permission denied » avec Docker.** Ajoute `sudo` devant la commande.

---

[← Toutes les installations](install.fr.md)
