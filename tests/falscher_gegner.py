#!/usr/bin/env python3
"""Ersatz für das Programm "gegner" in backend_test.py. Zeilen außerhalb des Protokolls lösen Sonderfälle aus."""
import os
import signal
import sys
import time


def aus(text):
    sys.stdout.write(text + "\n")
    sys.stdout.flush()


def offene_dateien():
    offen = []
    for fd in range(64):
        try:
            os.fstat(fd)
            offen.append(fd)
        except OSError:
            pass
    return offen


def main():
    signal.signal(signal.SIGTERM, signal.SIG_IGN)       # wie der echte
    if os.environ.get("FALSCH_PIDS"):
        with open(os.environ["FALSCH_PIDS"], "a") as f:
            f.write(f"{os.getpid()}\n")
    if os.environ.get("FALSCH_MODUS") == "stirbt":
        sys.exit(1)

    for zeile in sys.stdin:
        befehl = zeile.split()
        if not befehl:
            continue
        if befehl[0] == "zug":
            aus(f"zug {befehl[1]} spiele kA")
        elif befehl[0] == "dateien":
            aus(" ".join(map(str, offene_dateien())))
        elif befehl[0] == "riesig":
            aus("x" * 100000)
            aus("danach")
        elif befehl[0] == "viel":
            for i in range(int(befehl[1])):
                aus(f"{i} " + "y" * 1000)
        elif befehl[0] == "muell":
            os.write(1, b"\n\n\x00\xff\xfe halb\n\n")
            aus("danach")
        elif befehl[0] == "halb":
            os.write(1, b"zug 1 spie")
            os._exit(3)
        elif befehl[0] == "absturz":
            os._exit(3)
        elif befehl[0] == "segfault":
            os.kill(os.getpid(), signal.SIGSEGV)
        elif befehl[0] == "taub":
            aus("taub")
            time.sleep(60)


main()
