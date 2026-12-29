"""Zeichnet alle Kartenbilder nach app/karten und das App-Symbol. Braucht PIL: python3 werkzeuge/karten.py"""
import random
from pathlib import Path
from PIL import Image, ImageChops, ImageDraw, ImageFilter, ImageFont

ZIEL = Path(__file__).resolve().parent.parent / "app"
FARBEN = "kpho"             # Kreuz, Pik voll; Herz, Karo nur Umriss
WERTE = "AZKDB987JQ"        # Z = Zehn, auf der Karte steht „10“; J und Q ersetzen im Englischen B und D
GROSS, KLEIN = (200, 300), (100, 150)
DECKE = (858, 612)


def schrift(groesse):
    return ImageFont.truetype("/System/Library/Fonts/Helvetica.ttc", groesse, index=1)


def zeichen(farbe, seite, strich):
    """Farbzeichen als Maske (255 = schwarz) im Quadrat mit dieser Seite."""
    s = seite * 4
    maske = Image.new("L", (s, s), 0)
    d = ImageDraw.Draw(maske)

    def kreis(a, b, c, e):
        d.ellipse([a * s, b * s, c * s, e * s], fill=255)

    def eck(*punkte):
        d.polygon([(x * s, y * s) for x, y in punkte], fill=255)

    if farbe == "o":
        eck((.5, 0), (.88, .5), (.5, 1), (.12, .5))
    elif farbe == "h":
        kreis(.02, .06, .52, .56), kreis(.48, .06, .98, .56)
        eck((.4, .3), (.6, .3), (.6, .6), (.4, .6)), eck((.065, .43), (.935, .43), (.5, .98))
    elif farbe == "p":
        kreis(.02, .36, .52, .84), kreis(.48, .36, .98, .84)
        eck((.055, .5), (.945, .5), (.5, 0)), eck((.5, .55), (.72, 1), (.28, 1))
    else:
        kreis(.27, 0, .73, .46), kreis(0, .38, .46, .84), kreis(.54, .38, 1, .84)
        eck((.42, .35), (.58, .35), (.58, .8), (.42, .8)), eck((.5, .5), (.7, 1), (.3, 1))
    if farbe in "ho":
        rand = Image.new("L", (s + 8, s + 8), 0)    # Saum, damit auch die Spitzen am Bildrand einen Umriss bekommen
        rand.paste(maske, (4, 4))
        innen = rand.filter(ImageFilter.MinFilter(strich * 4 + 1)).crop((4, 4, s + 4, s + 4))
        maske = ImageChops.subtract(maske, innen)
    return maske.resize((seite, seite), Image.LANCZOS)


def karte(farbe, wert, groesse):
    bild = Image.new("L", groesse, 255)
    b, h = groesse
    klein = groesse == KLEIN
    ImageDraw.Draw(bild).rounded_rectangle([0, 0, b - 1, h - 1], 10, outline=0, width=3)
    text = "10" if wert == "Z" else wert
    hoehe, seite, rand = (40, 34, 10) if klein else (68, 46, 14)

    def ecke():
        d = ImageDraw.Draw(bild)
        l, o, _, u = d.textbbox((0, 0), text, font=schrift(hoehe))
        d.text((rand - l, rand - o), text, fill=0, font=schrift(hoehe))
        bild.paste(0, (rand, rand + u - o + 8), zeichen(farbe, seite, 3 if klein else 5))

    ecke()
    if not klein:
        bild = bild.rotate(180)
        ecke()
        bild = bild.rotate(180)
        if wert in "KDBJQ":
            d = ImageDraw.Draw(bild)
            d.rounded_rectangle([b / 2 - 36, h / 2 - 50, b / 2 + 36, h / 2 + 50], 6, outline=0, width=4)
            l, o, r, u = d.textbbox((0, 0), wert, font=schrift(64))
            d.text(((b - l - r) / 2, (h - o - u) / 2), wert, fill=0, font=schrift(64))
        else:
            bild.paste(0, (b // 2 - 38, h // 2 - 38), zeichen(farbe, 76, 7))
    return bild


def muster():
    """Festes Rauschen, je zur Hälfte schwarz und weiß, bei jedem Lauf dasselbe."""
    b, h = -(-DECKE[0] // 8), -(-DECKE[1] // 8)
    punkte = [0, 255] * (b * h // 2) + [0] * (b * h % 2)
    random.Random(7).shuffle(punkte)
    grob = Image.new("L", (b, h))
    grob.putdata(punkte)
    return grob.resize((b * 8, h * 8), Image.NEAREST).crop((0, 0, *DECKE))


def rueckseite(rauschen, groesse):
    b, h = groesse
    maske = Image.new("L", groesse, 0)
    ImageDraw.Draw(maske).rounded_rectangle([8, 8, b - 9, h - 9], 6, fill=255)
    bild = Image.new("L", groesse, 255)
    bild.paste(rauschen.crop((0, 0, b, h)), (0, 0), maske)
    ImageDraw.Draw(bild).rounded_rectangle([0, 0, b - 1, h - 1], 10, outline=0, width=3)
    return bild


def symbol():
    """Zwei Karten übereinander, vorn das Pik-Ass."""
    bild = Image.new("RGBA", (512, 512), (255, 255, 255, 0))
    hinten = karte("h", "Z", GROSS).resize((260, 390), Image.LANCZOS)
    vorn = karte("p", "A", GROSS).resize((260, 390), Image.LANCZOS)
    for blatt, grad, x in ((hinten, 12, 20), (vorn, -8, 160)):
        form = Image.new("L", blatt.size, 0)
        ImageDraw.Draw(form).rounded_rectangle([0, 0, 259, 389], 13, fill=255)
        blatt = Image.merge("RGBA", (blatt, blatt, blatt, form)).rotate(grad, Image.BICUBIC, expand=True)
        bild.alpha_composite(blatt, (x, (512 - blatt.height) // 2))
    return bild.resize((150, 150), Image.LANCZOS)


def main():
    karten = ZIEL / "karten"
    for ordner in ("klein", "zeichen"):
        (karten / ordner).mkdir(parents=True, exist_ok=True)
    for f in FARBEN:
        for w in WERTE:
            karte(f, w, GROSS).save(karten / f"{f}{w}.png", optimize=True)
            karte(f, w, KLEIN).save(karten / f"klein/{f}{w}.png", optimize=True)
        for seite, strich in ((112, 9), (96, 8), (64, 6), (34, 3)):
            maske = zeichen(f, seite, strich)
            for name, ton in (("", 0), ("-weiss", 255)):    # weiß für gedrückte Knöpfe
                bild = Image.new("LA", maske.size, ton)
                bild.putalpha(maske)
                bild.save(karten / f"zeichen/{f}{seite}{name}.png", optimize=True)
    rauschen = muster()
    rauschen.save(karten / "muster.png", optimize=True)
    rueckseite(rauschen, GROSS).save(karten / "x.png", optimize=True)
    rueckseite(rauschen, KLEIN).save(karten / "klein/x.png", optimize=True)
    symbol().save(ZIEL / "icon.png", optimize=True)


if __name__ == "__main__":
    main()
