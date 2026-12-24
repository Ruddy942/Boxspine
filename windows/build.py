"""Fabrique dist/Boxspine.exe.   python windows/build.py 1.2.3"""
import re
import sys
from pathlib import Path

import PyInstaller.__main__
from PIL import Image

HERE = Path(__file__).resolve().parent
ROOT, WORK = HERE.parent, HERE.parent / "build"
version = (sys.argv[1] if len(sys.argv) > 1 else "0.0.0").removeprefix("v")
numbers = tuple(int(n) for n in re.fullmatch(r"(\d+)\.(\d+)\.(\d+)", version).groups()) + (0,)

WORK.mkdir(exist_ok=True)
Image.open(ROOT / "static" / "icone.png").save(WORK / "boxspine.ico", sizes=[(s, s) for s in (16, 24, 32, 48, 64, 128, 256)])
texts = {"CompanyName": "Ruddy", "ProductName": "Boxspine", "FileDescription": "Boxspine", "FileVersion": version,
         "ProductVersion": version, "LegalCopyright": "© 2026 Ruddy", "OriginalFilename": "Boxspine.exe"}
(WORK / "version.txt").write_text(f"""VSVersionInfo(
  ffi=FixedFileInfo(filevers={numbers}, prodvers={numbers}),
  kids=[StringFileInfo([StringTable('040904B0', [{", ".join(f"StringStruct({k!r}, {v!r})" for k, v in texts.items())}])]),
        VarFileInfo([VarStruct('Translation', [1033, 1200])])])
""", encoding="utf-8")

PyInstaller.__main__.run([
    str(HERE / "boxspine.py"), "--name=Boxspine", "--onefile", "--windowed", "--noupx", "--noconfirm", "--clean",
    f"--paths={ROOT}", f"--icon={WORK / 'boxspine.ico'}", f"--version-file={WORK / 'version.txt'}",
    f"--add-data={ROOT / 'static'};static", f"--add-data={ROOT / 'LICENSE.md'};.",
    # Licences de ce qui est embarqué
    f"--add-data={Path(sys.base_prefix) / 'LICENSE.txt'};licenses/python",
    "--copy-metadata=pillow", "--copy-metadata=zxing-cpp", "--copy-metadata=truststore",
    f"--distpath={ROOT / 'dist'}", f"--workpath={WORK}", f"--specpath={WORK}",
])
