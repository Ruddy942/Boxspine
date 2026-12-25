# On a VPS

You rent a small server, install Boxspine on it, and open it like any website. The page is visible to the whole Internet, so these steps also add HTTPS and a password.

You need:

- a VPS with Debian or Ubuntu, with nothing else on it that uses ports 80 and 443,
- a domain name (or a subdomain) that points to the address of the VPS: an `A` record, at the company where you bought the name.

## 1. Install Docker

Connect to the VPS and install Docker: steps 1 and 2 of [With Docker](docker.md).

## 2. Download the settings

Replace `games.example.com` with your own name:

```
mkdir -p ~/boxspine && cd ~/boxspine
curl -fL -o compose.yaml https://raw.githubusercontent.com/Ruddy942/Boxspine/main/compose.vps.yaml
echo "DOMAIN=games.example.com" > .env
```

## 3. Start Boxspine, still hidden

```
sudo docker compose up -d boxspine
```

For now, only the VPS itself can open it.

## 4. Set your password

On **your computer**, open a second terminal. This command gives you private access to the VPS; leave it open:

```
ssh -L 8090:localhost:8090 user@address-of-the-vps
```

Open `http://localhost:8090` in your browser, click your avatar at the top right, and set a **long password**. If you add other profiles, give each of them one too.

Port 8090 already in use on your computer? Type `-L 8091:localhost:8090` and open `:8091`.

## 5. Put it online

On the VPS:

```
cd ~/boxspine
sudo docker compose up -d
```

Open `https://games.example.com`: Boxspine asks for your password. The certificate is requested and renewed automatically; the first time can take a minute.

If the page doesn't open, check that the name points to the VPS, that ports 80 and 443 are open at your host, then look at `sudo docker compose logs --tail 50 https`.

The [everyday commands](docker.md#everyday-commands) are the same. Remember to update the VPS itself too: `sudo apt update && sudo apt upgrade`.

---

[← All the ways to install](install.md)
