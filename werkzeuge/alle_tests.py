"""Alle Tests, jeder für sich in einem eigenen Prozess und mehrere gleichzeitig.
Aufruf: python3 werkzeuge/alle_tests.py [Namensteil] – Protokolle und Bilder in .werkzeuge/tests"""
import os
import re
import subprocess
import sys
import time
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

W = Path(__file__).resolve().parent.parent
L = W / ".werkzeuge/tests"
(L / "bilder").mkdir(parents=True, exist_ok=True)
teile = []
for datei in sorted((W / "tests").glob("*_test.py")):
    klasse = None
    for zeile in datei.read_text().splitlines():
        if m := re.match(r"class (\w+)", zeile):
            klasse = m[1]
        elif m := re.match(r"    def (test_\w+)", zeile):
            teile.append((datei.stem, f"{klasse}.{m[1]}"))
teile = [t for t in teile if t[0] != "backend_test"] + [("backend_test", "")] + [(d.stem, "") for d in sorted((W / "tests").glob("*.test.js"))]
teile = [t for t in teile if (sys.argv[1:] or [""])[0] in "/".join(t)]


def lauf(teil):
    datei, name = teil
    start = time.time()
    try:
        befehl = ["node", "--test", f"tests/{datei}.js"] if datei.endswith(".test") else [W / ".werkzeuge/venv/bin/python", f"tests/{datei}.py", *filter(None, [name])]
        p = subprocess.run(befehl, cwd=W, capture_output=True, text=True,
                           timeout=240, env={**os.environ, "BILDER": str(L / "bilder")})
        text, gut = p.stdout + p.stderr, p.returncode == 0 and (not name or "Ran 1 test" in p.stderr)
    except subprocess.TimeoutExpired as e:
        text, gut = f"Zeit abgelaufen\n{(e.stderr or b'').decode()}", False
    (L / f"{datei}-{name}.log").write_text(text)
    return name or datei, gut, time.time() - start, text


alle = True
with ThreadPoolExecutor(5) as pool:
    for name, gut, zeit, text in pool.map(lauf, teile):
        alle &= gut
        print(f"{'gut   ' if gut else 'FEHLER'} {name} {zeit:.0f}s")
        if not gut:
            print("   " + "\n   ".join(text.strip().splitlines()[-12:]))
print(len(teile), "Tests, alles gut" if alle and teile else "Tests, NICHT alles gut")
sys.exit(not (alle and teile))
