# Open Boxspine

In the browser of any device on the same network, type the address of the server followed by `:8090`, for example:

```
http://192.168.1.50:8090
```

Don't know the address? Type `hostname -I` on the server: it's the first number.

**On a phone**, open the same address, then "Add to Home screen" in the browser menu: Boxspine gets its own icon, like an app.

**For the covers**, go to Settings → **Online covers** and follow the steps to get a free key. You can also start without it.

## If something goes wrong

- **The page doesn't open.** Check that the address starts with `http://` (not `https://`) and ends with `:8090`, and that your device is on the same network. If the server has a firewall: `sudo ufw allow 8090/tcp`.
- **"port is already allocated".** Another app uses port 8090. In `compose.yaml`, change `"8090:8090"` to `"8091:8090"`, start it again, and open `:8091`.
- **"permission denied" with Docker.** Add `sudo` in front of the command.

---

[← All the ways to install](install.md)
