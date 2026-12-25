# Hors de chez toi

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

Installe Boxspine directement [sur le VPS](vps.fr.md). Tu as déjà une collection chez toi ? Réglages → **Copie de ma collection** sur l'ancien, puis « Remettre une copie » sur le nouveau.

**N'ouvre pas le port 8090 directement sur ta box** : la connexion n'est pas chiffrée, mots de passe compris.

---

[← Toutes les installations](install.fr.md)
