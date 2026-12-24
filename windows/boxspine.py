"""Boxspine pour Windows : lance l'appli, ouvre le navigateur et affiche une petite fenêtre pour la quitter.

La collection est dans %LOCALAPPDATA%\\Boxspine (ou DATA_DIR). Mot de passe oublié :
    Boxspine.exe reset-password "Nom du profil"
"""
import ctypes
import os
import socket
import sys
import threading
import time
import tkinter as tk
import webbrowser
from http.server import ThreadingHTTPServer
from pathlib import Path
from tkinter import messagebox

DATA = Path(os.environ.get("DATA_DIR") or Path(os.environ["LOCALAPPDATA"]) / "Boxspine")
DATA.mkdir(parents=True, exist_ok=True)
os.environ["DATA_DIR"] = str(DATA)
if sys.stderr is None:  # un programme sans console n'a nulle part où écrire ses erreurs
    sys.stdout = sys.stderr = open(DATA / "boxspine.log", "w", encoding="utf-8", buffering=1)

import truststore  # noqa: E402

truststore.inject_into_ssl()  # certificats de Windows, téléchargés au besoin

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
import app  # noqa: E402

FRENCH = ctypes.windll.kernel32.GetUserDefaultUILanguage() & 0x3FF == 0x0C
BACK, FIELD, TEXT, SOFT, LIGHT = "#1b1c20", "#2b2c33", "#f4f2ee", "#a3a4ad", "#f1efe9"
PORT_FILE = DATA / "port"


def t(fr, en):
    return fr if FRENCH else en


class Server(ThreadingHTTPServer):
    """Sous Windows, deux programmes peuvent partager un port sans erreur : celui-ci le demande pour lui seul."""
    allow_reuse_address = False

    def server_bind(self):
        self.socket.setsockopt(socket.SOL_SOCKET, socket.SO_EXCLUSIVEADDRUSE, 1)
        super().server_bind()


def open_server():
    for port in range(app.PORT, app.PORT + 10):
        try:
            return Server((app.HOST, port), app.Handler)
        except OSError:  # port pris par un autre programme
            continue
    raise SystemExit(t("Aucun port libre.", "No free port."))


def local_address():
    """L'adresse de ce PC sur le réseau de la maison. Rien n'est envoyé."""
    with socket.socket(socket.AF_INET, socket.SOCK_DGRAM) as s:
        try:
            s.connect(("192.0.2.1", 9))
            return s.getsockname()[0]
        except OSError:
            return None


def window(port):
    root = tk.Tk()
    root.title("Boxspine")
    root.configure(bg=BACK, padx=28, pady=24)
    root.resizable(False, False)
    root.iconphoto(True, tk.PhotoImage(file=app.STATIC / "icone.png"))
    here = f"http://localhost:{port}"

    def label(text, size=10, color=TEXT, bold=False, **pack):
        out = tk.Label(root, text=text, bg=BACK, fg=color, font=("Segoe UI", size, "bold" if bold else "normal"), justify="left")
        out.pack(anchor="w", **pack)
        return out

    def button(text, action, back, front):
        out = tk.Button(row, text=text, command=action, bg=back, fg=front, activebackground=back, activeforeground=front,
                        font=("Segoe UI", 10, "bold"), relief="flat", bd=0, padx=20, pady=8, cursor="hand2")
        out.pack(side="left", padx=(0, 10))
        return out

    def address(url):
        """Une adresse que l'on peut sélectionner et copier."""
        out = tk.Entry(root, font=("Segoe UI", 12), width=30, relief="flat", bd=8, fg=TEXT, readonlybackground=FIELD,
                       selectbackground="#3b82f6", highlightthickness=0)
        out.insert(0, url)
        out.configure(state="readonly")
        out.pack(anchor="w", fill="x", pady=(4, 14))
        return out

    label(t("Boxspine est lancé", "Boxspine is running"), 16, bold=True, pady=(0, 14))
    label(t("Sur ce PC", "On this PC"), color=SOFT)
    address(here)
    ip = local_address()
    if ip and app.HOST == "0.0.0.0":
        label(t("Sur ton téléphone, avec le même Wi-Fi", "On your phone, on the same Wi-Fi"), color=SOFT)
        address(f"http://{ip}:{port}")
    row = tk.Frame(root, bg=BACK)
    row.pack(anchor="w", pady=(2, 14))
    button(t("Ouvrir", "Open"), lambda: webbrowser.open(here), LIGHT, BACK).focus_set()
    button(t("Quitter", "Quit"), root.destroy, FIELD, TEXT)
    label(t("Tu peux réduire cette fenêtre. La fermer arrête Boxspine.", "You can minimize this window. Closing it stops Boxspine."), 9, SOFT)
    root.after(300, lambda: webbrowser.open(here))
    root.mainloop()


def main():
    ctypes.windll.shcore.SetProcessDpiAwareness(1)
    if sys.argv[1:2] in (["sans-mot-de-passe"], ["reset-password"]):
        app.prepare()
        done = app.reset_password(" ".join(sys.argv[2:]))
        return messagebox.showinfo("Boxspine", t("Mot de passe enlevé.", "Password removed.") if done
                                   else t("Aucun profil de ce nom.", "No profile with this name."))
    # Déjà lancé : on rouvre juste la page. Le verrou disparaît avec le programme.
    main.lock = ctypes.WinDLL("kernel32", use_last_error=True)
    main.lock.CreateMutexW(None, False, "Boxspine")
    if ctypes.get_last_error() == 183:
        for _ in range(100):  # l'autre est peut-être encore en train de démarrer
            if PORT_FILE.exists() and (port := PORT_FILE.read_text()):
                return webbrowser.open(f"http://localhost:{port}")
            time.sleep(0.2)
        return None
    PORT_FILE.unlink(missing_ok=True)  # reste d'un arrêt brutal
    app.prepare()
    server = open_server()
    PORT_FILE.write_text(str(server.server_port))
    threading.Thread(target=app.fill_durations, daemon=True).start()
    threading.Thread(target=server.serve_forever, daemon=True).start()
    window(server.server_port)
    server.shutdown()
    PORT_FILE.unlink(missing_ok=True)


if __name__ == "__main__":
    main()
