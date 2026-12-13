#!/usr/bin/env python3
"""
Auditoría legal rápida del repo (solo lectura).

Uso desde la raíz:  python tools/auditar_legal.py

Revisa:
  1. Nombres de franquicias o marcas en código, documentos y nombres de archivo.
  2. Recursos externos (URLs) y llamadas de red.
  3. Archivos de audio (música o muestras de terceros).
  4. Peso de lo que se distribuye.
Sale con código 1 si encuentra algo grave (franquicia o recurso externo).
"""
import os
import re
import sys

RAIZ = os.getcwd()
IGNORAR = {".git", "node_modules", "vendor", "tests", "legal", "playstore"}
TEXTO = {".html", ".js", ".mjs", ".css", ".json", ".md", ".py", ".ts", ".gs"}
AUDIO = {".mp3", ".ogg", ".wav", ".m4a", ".aac", ".flac"}
OMITIR_ARCHIVOS = {"precache.json", "package-lock.json", "privacidad.html", "auditar_legal.py"}

MARCAS = re.compile(
    r"\b(mario|nintendo|pok[eé]mon|sonic|naruto|sasuke|kakashi|goku|dragon ?ball|minecraft|"
    r"zelda|disney|pixar|marvel|candy ?crush|subway ?surfers?|angry ?birds?|geometry ?dash|"
    r"fruit ?ninja|supercell|roblox|fortnite|pac-?man|tetris)\b", re.I)
PERMISOS = re.compile(r"navigator\.geolocation|getUserMedia|mediaDevices|Notification\.requestPermission|navigator\.bluetooth|navigator\.contacts|PushManager|clipboard\.read\b")
URL = re.compile(r"https?://[^\s\"'`)<>]+", re.I)
URL_OK = ("w3.org", "localhost", "github.com/luisalberto", "luisalbertocaceres2586-cell.github.io")
RED = re.compile(r"\b(adsbygoogle|googletagmanager|google-analytics|gtag\(|firebase|admob|doubleclick|facebook\.net)\b", re.I)


def archivos():
    for base, dirs, files in os.walk(RAIZ):
        dirs[:] = [d for d in dirs if d not in IGNORAR]
        for f in files:
            yield os.path.join(base, f)


def main():
    grave = 0
    marcas, urls, redes, audios, permisos = [], [], [], [], []
    peso = {}

    for ruta in archivos():
        rel = os.path.relpath(ruta, RAIZ).replace(os.sep, "/")
        ext = os.path.splitext(rel)[1].lower()
        top = rel.split("/")[0]
        try:
            peso[top] = peso.get(top, 0) + os.path.getsize(ruta)
        except OSError:
            pass
        if ext in AUDIO:
            audios.append(rel)
        if MARCAS.search(os.path.basename(rel)):
            marcas.append((rel, 0, "nombre de archivo"))
        if ext not in TEXTO or os.path.basename(rel) in OMITIR_ARCHIVOS:
            continue
        try:
            with open(ruta, encoding="utf-8", errors="ignore") as fh:
                for n, linea in enumerate(fh, 1):
                    if len(linea) > 4000:
                        continue
                    m = MARCAS.search(linea)
                    if m:
                        marcas.append((rel, n, m.group(0)))
                    for u in URL.findall(linea):
                        if not any(ok in u for ok in URL_OK):
                            urls.append((rel, n, u[:100]))
                    pm = PERMISOS.search(linea)
                    if pm:
                        permisos.append((rel, n, pm.group(0)))
                    r = RED.search(linea)
                    if r:
                        redes.append((rel, n, r.group(0)))
        except OSError:
            continue

    print("1) Marcas o franquicias:", len(marcas))
    for rel, n, t in marcas[:40]:
        print(f"   {rel}:{n}  «{t}»")
    print("\n2) URLs externas:", len(urls), "· servicios de anuncios/analítica:", len(redes))
    for rel, n, u in (urls + redes)[:40]:
        print(f"   {rel}:{n}  {u}")
    print("\n2b) APIs que piden permisos (Familias: cero permisos):", len(permisos))
    for rel, n, t in permisos[:20]:
        print(f"   {rel}:{n}  {t}")

    print("\n3) Archivos de audio:", len(audios))
    for a in audios[:20]:
        print("  ", a)
    print("\n4) Peso por carpeta (MB):")
    for k, v in sorted(peso.items(), key=lambda x: -x[1])[:8]:
        print(f"   {k:<20} {v/1048576:8.1f}")

    if marcas or urls or redes or permisos:
        grave = 1
    if grave:
        print("\nRevisa los hallazgos antes de publicar.")
    else:
        print("\nSin hallazgos graves.")
    return grave


if __name__ == "__main__":
    sys.exit(main())
