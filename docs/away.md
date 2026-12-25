# Away from home

At home, there is nothing to set up. To open Boxspine from outside, pick one:

| | Where your collection is | How you open it |
|---|---|---|
| **Personal VPN** | At home | You turn the VPN on, then open the usual address |
| **VPS** | On a small rented server | You open a web page, from anywhere |

**Personal VPN**

- [WireGuard](https://www.wireguard.com/) is often built into the router or the NAS.
- [Tailscale](https://tailscale.com/) works without opening a port on the router. Use the address it gives to the server, followed by `:8090`.
- A VPN subscription bought to hide your address (NordVPN and the like) does not do this.

**VPS**

Install Boxspine directly [on the VPS](vps.md). Already have a collection at home? Settings → **Backup** on the old one, then "Restore a backup" on the new one.

**Don't open port 8090 directly on your router**: the connection isn't encrypted, passwords included.

---

[← All the ways to install](install.md)
