"""Essaie dist/Boxspine.exe comme quelqu'un qui double-clique dessus.   python windows/test_exe.py"""
import ctypes
import json
import os
import socket
import subprocess
import sys
import tempfile
import time
import urllib.error
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
EXE = ROOT / "dist" / "Boxspine.exe"
user32 = ctypes.windll.user32
user32.FindWindowW.restype = ctypes.c_void_p
user32.PostMessageW.argtypes = [ctypes.c_void_p, ctypes.c_uint, ctypes.c_void_p, ctypes.c_void_p]


def call(port, path, method="GET", data=None):
    r = urllib.request.Request(f"http://127.0.0.1:{port}{path}", method=method, data=data and json.dumps(data).encode(),
                               headers={"X-Boxspine": "1", "Content-Type": "application/json"})
    with urllib.request.urlopen(r, timeout=40) as f:
        return f.headers, f.read()


def wait(what, seconds=40):
    end = time.time() + seconds
    while time.time() < end:
        try:
            if found := what():
                return found
        except (OSError, ValueError):
            pass
        time.sleep(0.2)
    raise AssertionError("trop long")


def main():
    with tempfile.TemporaryDirectory(ignore_cleanup_errors=True) as tmp:
        tmp = Path(tmp)
        data, opened, note = tmp / "Ma collection é", tmp / "opened.txt", tmp / "note.py"
        note.write_text(f"import sys; open({str(opened)!r}, 'a').write(sys.argv[1] + '\\n')", encoding="utf-8")
        # Un faux navigateur note les pages ouvertes
        env = {**os.environ, "DATA_DIR": str(data), "HOST": "127.0.0.1",
               "BROWSER": f'"{Path(sys.executable).as_posix()}" "{note.as_posix()}" %s'}
        pages = lambda: opened.read_text().split() if opened.exists() else []  # noqa: E731
        port_of = lambda: int((data / "port").read_text())  # noqa: E731
        find = lambda: user32.FindWindowW("TkTopLevel", "Boxspine")  # noqa: E731

        def close(process):
            user32.PostMessageW(wait(find), 0x10, None, None)
            assert process.wait(20) == 0
            assert not (data / "port").exists()

        begin = time.time()
        data.mkdir()
        (data / "port").write_text("1")  # reste d'un arrêt brutal
        both = [subprocess.Popen([EXE], env=env) for _ in range(2)]  # double-clic impatient
        wait(lambda: any(p.poll() is not None for p in both))
        first, extra = sorted(both, key=lambda p: p.poll() is not None)
        assert first.poll() is None and extra.returncode == 0
        port = wait(port_of)
        wait(lambda: call(port, "/api/sante"))
        wait(lambda: pages() == [f"http://localhost:{port}"] * 2)
        print(f"premier lancement : {time.time() - begin:.1f} s, port {port}")

        for f in sorted((ROOT / "static").iterdir()):
            if f.is_file():
                headers, body = call(port, f"/{f.name}")
                assert body == f.read_bytes(), f.name
                print(" ", f.name, headers["Content-Type"])
        everything = json.loads(call(port, "/api/tout")[1])
        assert everything["photo"], "lecture des codes-barres absente"
        game = json.loads(call(port, "/api/objets", "POST", {"titre": "The Last of Us", "console_id": 3})[1])
        try:
            sheet = json.loads(call(port, f"/api/objets/{game['id']}/fiche", "POST", {"langue": "en"})[1])
            print("Wikipédia :", (sheet["resume"] or "rien")[:60])
        except urllib.error.HTTPError as exc:
            print("Wikipédia :", exc.read().decode())
        call(port, "/api/profil/mdp", "PUT", {"nouveau": "secret1"})

        second = subprocess.Popen([EXE], env=env)
        assert second.wait(30) == 0
        wait(lambda: len(pages()) == 3)
        assert len(set(pages())) == 1 and first.poll() is None
        print("deuxième lancement : rouvre la page")
        close(first)
        print("fermeture : tout s'arrête")

        reset = subprocess.Popen([EXE, "reset-password", "Player", "1"], env=env)
        box = wait(lambda: user32.FindWindowW("#32770", "Boxspine"))
        user32.PostMessageW(box, 0x10, None, None)
        assert reset.wait(20) == 0
        print("mot de passe oublié : enlevé")

        with socket.create_server(("127.0.0.1", port)):
            third = subprocess.Popen([EXE], env=env)
            other = wait(port_of)
            stats = wait(lambda: json.loads(call(other, "/api/stats")[1]))
            assert other == port + 1 and stats["jeux"] == 1, (other, stats)
            assert json.loads(call(other, "/api/tout")[1])["objets"][0]["titre"] == "The Last of Us"
            print(f"port déjà pris : passe au {other}, collection et accès retrouvés")
            close(third)
        log = (data / "boxspine.log").read_text(encoding="utf-8")
        assert "Traceback" not in log and "Erreur" not in log, log
    print("OK")


if __name__ == "__main__":
    main()
