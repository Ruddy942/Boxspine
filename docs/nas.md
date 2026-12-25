# On a NAS (Synology, Portainer…)

For anything that can run a Docker "project" or "stack".

1. Open the Docker app of your NAS:
   - **Synology**: Container Manager → Project → Create.
   - **Portainer**: Stacks → Add stack.
2. Name it `boxspine`.
3. Paste this in the editor:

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

4. Start it, then [open Boxspine](open.md).

---

[← All the ways to install](install.md)
