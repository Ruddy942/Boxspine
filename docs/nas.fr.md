# Sur un NAS (Synology, Portainer…)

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

4. Lance-le, puis [ouvre Boxspine](open.fr.md).

---

[← Toutes les installations](install.fr.md)
