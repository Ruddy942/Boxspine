# Configuration conseillée

Boxspine est léger : un Raspberry Pi ou un vieux PC suffit largement.

## Dans son propre conteneur (Proxmox, LXC)

| | Ce qu'il consomme vraiment | Conseillé |
|---|---|---|
| **Processeur** | presque rien | 1 cœur |
| **Mémoire** | 40 Mo au démarrage, environ 125 Mo à l'usage, jusqu'à 200 Mo quand il traite une très grosse photo | 512 Mo |
| **Disque** | 1 Go, avec le système et 300 jeux | 8 Go |

Mesuré sur un conteneur Debian avec 300 jeux, jaquettes et captures d'écran comprises.

**Ça représente combien de jeux ?** Un jeu prend environ 0,5 Mo :

| Disque du conteneur | Jeux |
|---|---|
| 2 Go | environ 2 000 |
| 4 Go | environ 6 000 |
| 8 Go | environ 13 000 |

## Avec Docker, sur une machine que tu as déjà

Rien à réserver : Boxspine partage la machine avec le reste. Vérifie juste qu'il y a la place :

- **Mémoire** : 256 Mo libres. C'est moins que pour un conteneur, car le système tourne déjà.
- **Disque** : 1 Go libre, assez pour Boxspine et environ 1 000 jeux.

## Sur une machine virtuelle ou un VPS

1 cœur, 1 Go de mémoire et 10 Go de disque, car il y a aussi tout un système et Docker à faire tourner. Les plus petites offres suffisent.

Dans tous les cas, il faut un processeur 64 bits : Intel, AMD ou ARM.

---

[← Toutes les installations](install.fr.md)
