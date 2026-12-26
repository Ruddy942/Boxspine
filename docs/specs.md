# Recommended specs

Boxspine is light: a Raspberry Pi or an old PC is plenty.

## In its own container (Proxmox, LXC)

| | What it really uses | Recommended |
|---|---|---|
| **Processor** | almost nothing | 1 core |
| **Memory** | 40 MB at startup, about 125 MB in use, up to 200 MB while it handles a very large photo | 512 MB |
| **Disk** | 1 GB, with the system and 300 games | 8 GB |

Measured on a Debian container with 300 games, covers and screenshots included.

**How many games does that hold?** A game takes about 0.5 MB:

| Container disk | Games |
|---|---|
| 2 GB | about 2,000 |
| 4 GB | about 6,000 |
| 8 GB | about 13,000 |

## With Docker, on a machine you already have

Nothing to set aside: Boxspine shares the machine with everything else. Just make sure there is room:

- **Memory**: 256 MB free. It's less than for a container because the system is already running.
- **Disk**: 1 GB free, enough for Boxspine and about 1,000 games.

## On a virtual machine or a VPS

1 core, 1 GB of memory and 10 GB of disk, because it also runs a whole system and Docker. The smallest offers are enough.

In every case, the processor must be 64-bit: Intel, AMD or ARM.

---

[← All the ways to install](install.md)
