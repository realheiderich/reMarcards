// Computergegner für Sechsundsechzig, siehe spiele/sechs.md, Abschnitt 8. Kennt nur die Felder der Sicht.
// Karte = Farbe * 6 + Rang; Farben k p h o, Ränge 9 B D K Z A aufsteigend. Eine Hand ist eine Bitmaske.
#include "gegner.h"
#include <stdio.h>
#include <string.h>

static const char FARBE[] = "kpho", WERT[] = "9BDKZA";
static const int AUGEN[6] = { 0, 2, 3, 4, 10, 11 };

#define BIT(c) (1u << (c))
#define SUIT(f) (0x3Fu << ((f) * 6))
#define ERSTE(m) __builtin_ctz(m)
#define ZAHL(m) __builtin_popcount(m)

// Alles, was für das Spielende zählt. p = zählender Stand, off = Angesagtes ohne eigenen Stich.
typedef struct {
    uint32_t h[2];
    int p[2], off[2], st[2];
    int wer, t, zu, vor;        // wer spielt aus; zu = -1 oder Platz; vor = Gegner hatte beim Zudecken einen Stich
    int nt;
    uint8_t tal[12];            // tal[0] = Trumpfkarte, gezogen wird tal[nt-1]
} Lage;

static int augen(int c) { return AUGEN[c % 6]; }

static int sticht(int d, int c, int t) {      // d, nachgespielt, schlägt c
    return d / 6 == c / 6 ? d > c : d / 6 == t;
}

// Zugeben bei leerem oder zugedecktem Talon
static uint32_t muss_bedienen(uint32_t h, int c, int t) {
    uint32_t farbe = h & SUIT(c / 6);
    if (farbe) {
        uint32_t hoeher = farbe & ~((BIT(c) << 1) - 1);
        return hoeher ? hoeher : farbe;
    }
    return h & SUIT(t) ? h & SUIT(t) : h;
}

static int offen(const Lage *z) { return z->zu < 0 && z->nt > 0; }

// Spielwert aus Sicht von Platz 0, wenn w nach dem Stand des Verlierers gewinnt
static int gewonnen(const Lage *z, int w) {
    int o = 1 - w, wert = !z->st[o] ? 3 : z->p[o] < 33 ? 2 : 1;
    return w ? -wert : wert;
}

// Der Zudecker hat verloren: 2, war der Gegner beim Zudecken stichlos 3
static int zudecker_verliert(const Lage *z) {
    int wert = z->vor ? 2 : 3;
    return z->zu ? wert : -wert;
}

// Stich aus c (ausgespielt) und d, dann ziehen. 1 = Spiel vorbei, *erg in Spielpunkten aus Sicht von Platz 0.
static int stich(Lage *z, int c, int d, int *erg) {
    int a = z->wer, o = 1 - a, w = sticht(d, c, z->t) ? o : a;
    z->h[a] &= ~BIT(c);
    z->h[o] &= ~BIT(d);
    z->p[w] += augen(c) + augen(d) + z->off[w];
    z->off[w] = 0;
    z->st[w]++;
    z->wer = w;
    if (offen(z)) {
        z->h[w] |= BIT(z->tal[--z->nt]);
        z->h[1 - w] |= BIT(z->tal[--z->nt]);
    }
    if (!(z->h[0] | z->h[1])) {
        if (z->zu >= 0) {
            *erg = w == z->zu && z->p[w] >= 66 ? gewonnen(z, w) : zudecker_verliert(z);
            return 1;
        }
        z->p[w] += 10;
        *erg = z->p[0] == z->p[1] ? 0 : gewonnen(z, z->p[0] > z->p[1] ? 0 : 1);
        return 1;
    }
    if (z->p[w] >= 66) {        // der Gewinner spielt aus und meldet sofort
        *erg = z->zu >= 0 && w != z->zu ? zudecker_verliert(z) : gewonnen(z, w);
        return 1;
    }
    return 0;
}

// Alle Karten bekannt, kein Ziehen mehr: Platz 0 sucht das Größte
static int loese(const Lage *z, int al, int be) {
    int max = z->wer == 0, best = max ? -9 : 9, o = 1 - z->wer;
    knoten++;
    for (uint32_t m = z->h[z->wer]; m; m &= m - 1) {
        int c = ERSTE(m), schlecht = max ? 9 : -9;
        for (uint32_t a = muss_bedienen(z->h[o], c, z->t); a; a &= a - 1) {
            Lage y = *z;
            int v;
            if (!stich(&y, c, ERSTE(a), &v)) v = loese(&y, al, be);
            if (max ? v < schlecht : v > schlecht) schlecht = v;
            if (max ? schlecht <= al : schlecht >= be) break;
        }
        if (max ? schlecht > best : schlecht < best) best = schlecht;
        if (max) { if (best > al) al = best; }
        else if (best < be) be = best;
        if (al >= be) break;
    }
    return best;
}

// ---------- Faustregel ----------

static int hat_paar(uint32_t h, int f) {
    return (h >> (f * 6 + 2) & 3) == 3;       // Dame und König
}

static int im_paar(uint32_t h, int c) {
    return (c % 6 == 2 || c % 6 == 3) && hat_paar(h, c / 6);
}

// Kleinste Karte: erst Paare behalten, dann kein Trumpf, dann wenig Augen
static int kleinste(uint32_t h, uint32_t erlaubt, int t) {
    int best = -1, rang = 1000;
    for (uint32_t m = erlaubt; m; m &= m - 1) {
        int c = ERSTE(m), r = augen(c) + (c / 6 == t ? 100 : 0) + (im_paar(h, c) ? 200 : 0);
        if (r < rang) { rang = r; best = c; }
    }
    return best;
}

static int regel_ausspiel(uint32_t h, uint32_t erlaubt, int t, int paare) {
    for (int i = 0; paare && i < 5; i++) {
        int f = i ? i - 1 : t;
        if (hat_paar(h, f) && (erlaubt & BIT(f * 6 + 2))) return f * 6 + 2;
    }
    return kleinste(h, erlaubt, t);
}

static int regel_zugeben(uint32_t h, uint32_t erlaubt, int c, int t) {
    uint32_t drueber = erlaubt & SUIT(c / 6) & ~((BIT(c) << 1) - 1);
    if (drueber) return 31 - __builtin_clz(drueber);
    if (c / 6 != t && augen(c) >= 10 && (erlaubt & SUIT(t))) return ERSTE(erlaubt & SUIT(t));
    return kleinste(h, erlaubt, t);
}

static void tausche(Lage *z) {
    int w = z->wer, neun = z->t * 6;
    if (!offen(z) || !z->st[w] || !(z->h[w] & BIT(neun)) || z->tal[0] == neun) return;
    z->h[w] ^= BIT(neun) | BIT(z->tal[0]);
    z->tal[0] = (uint8_t)neun;
}

// Spielt mit Faustregel weiter, bis der Talon leer ist, dann genau
static int spiele_aus(Lage *z) {
    for (;;) {
        if (!offen(z)) return loese(z, -9, 9);
        int w = z->wer, erg;
        tausche(z);
        int c = regel_ausspiel(z->h[w], z->h[w], z->t, 1);
        if (im_paar(z->h[w], c)) {
            int wert = c / 6 == z->t ? 40 : 20;
            if (z->st[w]) z->p[w] += wert;
            else z->off[w] += wert;
            if (z->p[w] >= 66) return gewonnen(z, w);
        }
        int d = regel_zugeben(z->h[1 - w], z->h[1 - w], c, z->t);
        if (stich(z, c, d, &erg)) return erg;
    }
}

// Ergebnis einer Verteilung, wenn c ausliegt und der Gegner antwortet
static int nach_antwort(const Lage *z, int c, int d) {
    Lage y = *z;
    int erg;
    if (stich(&y, c, d, &erg)) return erg;
    return spiele_aus(&y);
}

// ... und wenn c ausgespielt wird: ohne Ziehen die beste Antwort, sonst die der Faustregel
static int nach_ausspiel(const Lage *z, int c) {
    int o = 1 - z->wer;
    if (offen(z)) return nach_antwort(z, c, regel_zugeben(z->h[o], z->h[o], c, z->t));
    int best = o ? 9 : -9;
    for (uint32_t a = muss_bedienen(z->h[o], c, z->t); a; a &= a - 1) {
        int v = nach_antwort(z, c, ERSTE(a));
        if (o ? v < best : v > best) best = v;
    }
    return best;
}

// ---------- Sicht lesen ----------

static int karte(const char *s, int n) {
    if (n != 2) return -1;
    const char *f = strchr(FARBE, s[0]), *w = strchr(WERT, s[1]);
    return f && w && *f && *w ? (int)(f - FARBE) * 6 + (int)(w - WERT) : -1;
}

// Karten einer Liste, auch über "/" hinweg
static uint32_t maske(const char *s) {
    uint32_t m = 0;
    while (*s) {
        size_t n = strcspn(s, ",/");
        int c = karte(s, (int)n);
        if (c >= 0) m |= BIT(c);
        s += n;
        if (*s) s++;
    }
    return m;
}

static int zahl_in(const char *name, int i) {
    int n, v = 0;
    const char *s = teil(feld(name), ',', i, &n);
    for (int j = 0; s && j < n && j < 6 && s[j] >= '0' && s[j] <= '9'; j++) v = v * 10 + s[j] - '0';
    return v;
}

typedef struct {
    int platz, nachspiel, amZug, t, talon, zu, ohne, muss;
    int augen[2], stiche[2], angesagt[2];
    uint32_t hand, gelegt, bekannt;     // bekannt: Karten, die der Gegner sicher hat
    uint32_t fehlt;                     // Karten, die er sicher nicht hat
    int stich, trumpfkarte, fremde;     // fremde = Zahl der Gegnerkarten
} Sicht;

// Nach dem Zudecken zieht niemand mehr, und jeder muss streng bedienen: Wer das nicht tut, hat die Karten nicht.
static uint32_t fehlende(int gegner, int t) {
    uint32_t m = 0;
    int zu = 0, erste = -1, n;
    const char *v = feld("verlauf"), *w;
    for (int i = 0; (w = teil(v, ',', i, &n)); i++) {
        if (n >= 9 && !strncmp(w + 1, "_zudecke", 8)) zu = 1;
        if (n != 11 || strncmp(w + 1, "_spiele_", 8)) continue;
        int c = karte(w + 9, 2);
        if (erste < 0 || c < 0) { erste = c; continue; }
        if (zu && w[0] - '0' == gegner && !(c / 6 == erste / 6 && c > erste)) {
            m |= SUIT(erste / 6) & ~((BIT(erste) << 1) - 1);
            if (c / 6 != erste / 6) m |= SUIT(erste / 6);
            if (c / 6 != erste / 6 && c / 6 != t) m |= SUIT(t);
        }
        erste = -1;
    }
    return m;
}

static int lies(Sicht *s) {
    memset(s, 0, sizeof *s);
    s->platz = feld_zahl("platz", -1);
    s->amZug = feld_zahl("amZug", -1);
    s->nachspiel = !strcmp(feld("phase"), "nachspiel");
    const char *t = strchr(FARBE, *feld("trumpf"));
    if ((s->platz != 0 && s->platz != 1) || !t || !*feld("trumpf")) return 0;
    s->t = (int)(t - FARBE);
    s->talon = feld_zahl("talon", 0);
    if (s->talon < 0 || s->talon > 12) return 0;
    s->zu = feld_zahl("zu", -1);
    s->ohne = feld_zahl("zuOhneStich", 0);
    const char *m = *feld("muss") ? strchr(FARBE, *feld("muss")) : NULL;
    s->muss = m ? (int)(m - FARBE) : -1;
    for (int q = 0; q < 2; q++) {
        s->augen[q] = zahl_in("augen", q);
        s->stiche[q] = zahl_in("stiche", q);
        s->angesagt[q] = zahl_in("angesagt", q);
    }
    int o = 1 - s->platz;
    s->hand = maske(feld("hand"));
    s->gelegt = maske(feld("gelegt")) | maske(feld("stich"));
    s->stich = karte(feld("stich"), (int)strlen(feld("stich")));
    if (s->nachspiel && s->stich < 0) return 0;
    s->trumpfkarte = karte(feld("trumpfkarte"), (int)strlen(feld("trumpfkarte")));
    s->fremde = zahl_in("zahl", o);

    // Angesagte Paare und die genommene Trumpfkarte liegen beim Gegner, bis er sie spielt.
    int n;
    const char *p = teil(feld("paare"), '/', o, &n);
    for (int i = 0; p && i < n; i++) {
        const char *f = strchr(FARBE, p[i]);
        if (f && *f) s->bekannt |= (BIT(2) | BIT(3)) << ((int)(f - FARBE) * 6);
    }
    char muster[16];
    snprintf(muster, sizeof muster, "%d_nimmt_", o);
    for (const char *v = strstr(feld("verlauf"), muster); v; v = strstr(v + 1, muster)) {
        const char *c = v + strlen(muster);
        int k = karte(c, (int)strcspn(c, ","));
        if (k >= 0) s->bekannt |= BIT(k);
    }
    s->bekannt &= ~(s->gelegt | s->hand);
    s->fehlt = fehlende(o, s->t) & ~s->bekannt;
    return 1;
}

static int stand(const Sicht *s, int q) {
    return s->augen[q] + (s->stiche[q] ? s->angesagt[q] : 0);
}

static int darf_offen(const Sicht *s) { return s->zu < 0 && s->talon > 0; }

// Karten, die der Platz ausspielen oder zugeben darf
static uint32_t karten(const Sicht *s) {
    if (s->nachspiel)
        return darf_offen(s) || s->stich < 0 ? s->hand : muss_bedienen(s->hand, s->stich, s->t);
    return s->muss >= 0 ? s->hand & (BIT(2) | BIT(3)) << (s->muss * 6) : s->hand;
}

// Ansagen in der Reihenfolge, in der sie auch der Computer macht: erst tauschen, melden ab 66, dann Trumpf
static int darf_tauschen(const Sicht *s) {
    return !s->nachspiel && darf_offen(s) && s->muss < 0 && s->stiche[s->platz] > 0 && (s->hand & BIT(s->t * 6));
}

static int darf_paar(const Sicht *s, int f) {
    return !s->nachspiel && darf_offen(s) && s->muss < 0 && hat_paar(s->hand, f);
}

static int darf_zudecken(const Sicht *s) { return !s->nachspiel && darf_offen(s); }

static int darf_melden(const Sicht *s) { return !s->nachspiel && s->stiche[s->platz] > 0; }

static void haenge(char *aus, size_t platz, const char *wort, int c) {
    size_t n = strlen(aus);
    if (c < 0) snprintf(aus + n, platz - n, "%s%s", n ? "," : "", wort);
    else snprintf(aus + n, platz - n, "%sspiele_%c%c", n ? "," : "", FARBE[c / 6], WERT[c % 6]);
}

static void regeln(char *aus, size_t platz) {
    Sicht s;
    if (!lies(&s) || s.platz != s.amZug) return;
    if (darf_tauschen(&s)) haenge(aus, platz, "tausche", -1);
    for (int f = 0; f < 4; f++) {
        char wort[8] = "paar_?";
        wort[5] = FARBE[f];
        if (darf_paar(&s, f)) haenge(aus, platz, wort, -1);
    }
    if (darf_zudecken(&s)) haenge(aus, platz, "zudecke", -1);
    if (darf_melden(&s)) haenge(aus, platz, "melde", -1);
    for (uint32_t m = karten(&s); m; m &= m - 1) haenge(aus, platz, "", ERSTE(m));
}

// ---------- Ziehen der Verteilungen ----------

// Eine Lage, die zu allem passt, was der Platz weiß: Gegnerhand und Talon werden gezogen.
// 0, wenn die Zahlen der Sicht nicht zusammenpassen.
static int verteile(const Sicht *s, Lage *z) {
    int ich = s->platz, o = 1 - ich, rest[24], n = 0;
    memset(z, 0, sizeof *z);
    z->t = s->t;
    z->zu = s->zu;
    z->vor = !s->ohne;
    z->wer = s->nachspiel ? o : ich;
    for (int q = 0; q < 2; q++) {
        z->p[q] = stand(s, q);
        z->off[q] = s->stiche[q] ? 0 : s->angesagt[q];
        z->st[q] = s->stiche[q];
    }
    z->h[ich] = s->hand;
    z->h[o] = s->bekannt;

    uint32_t frei = 0xFFFFFFu & ~(s->hand | s->gelegt | s->bekannt);
    if (s->talon && s->trumpfkarte >= 0) frei &= ~BIT(s->trumpfkarte);
    for (uint32_t m = frei; m; m &= m - 1) rest[n++] = ERSTE(m);
    for (int i = n - 1; i > 0; i--) {
        int j = (int)zufall((uint32_t)i + 1), c = rest[i];
        rest[i] = rest[j];
        rest[j] = c;
    }
    int i = 0;
    // Mögliche nach vorn, was er nicht haben kann nach hinten
    for (int j = 0; s->fehlt && j < n; j++) {
        if (s->fehlt & BIT(rest[j])) continue;
        int c = rest[i];
        rest[i++] = rest[j];
        rest[j] = c;
    }
    i = 0;
    while (ZAHL(z->h[o]) < s->fremde && i < n) z->h[o] |= BIT(rest[i++]);
    if (s->talon) {
        z->tal[z->nt++] = (uint8_t)(s->trumpfkarte >= 0 ? s->trumpfkarte : s->t * 6);
        while (z->nt < s->talon && i < n) z->tal[z->nt++] = (uint8_t)rest[i++];
    }
    if (s->nachspiel) z->h[o] |= BIT(s->stich);    // liegt ausgespielt auf dem Tisch
    return ZAHL(z->h[0]) == ZAHL(z->h[1]) && z->nt == s->talon && !(offen(z) && z->nt % 2);
}

// ---------- Entscheidung ----------

static void sage_karte(char *antwort, size_t platz, int c) {
    snprintf(antwort, platz, "spiele %c%c", FARBE[c / 6], WERT[c % 6]);
}

static void zug(char *antwort, size_t platz) {
    Sicht s;
    if (!lies(&s) || s.platz != s.amZug) return;
    const char *stufe = feld("stufe");
    int leicht = !strcmp(stufe, "leicht"), welten = !strcmp(stufe, "stark") ? 300 : 6;

    // Tauschen, Melden und Ansagen immer sofort
    if (darf_tauschen(&s)) { snprintf(antwort, platz, "tausche"); return; }
    if (darf_melden(&s) && stand(&s, s.platz) >= 66) { snprintf(antwort, platz, "melde"); return; }
    for (int i = 0; i < 5; i++) {
        int f = i ? i - 1 : s.t;
        if (darf_paar(&s, f)) { snprintf(antwort, platz, "paar %c", FARBE[f]); return; }
    }

    uint32_t wahl = karten(&s);
    if (!wahl) return;
    int zudecken = !leicht && darf_zudecken(&s);
    if (!(wahl & (wahl - 1)) && !zudecken) { sage_karte(antwort, platz, ERSTE(wahl)); return; }
    if (leicht) {
        sage_karte(antwort, platz, s.nachspiel ? regel_zugeben(s.hand, wahl, s.stich, s.t)
                                               : regel_ausspiel(s.hand, wahl, s.t, darf_offen(&s)));
        return;
    }
    if (!s.talon) welten = 1;          // alle Karten bekannt

    double summe[2][24] = { { 0 } };
    for (int i = 0; i < welten && (!i || !zeit_um()); i++) {
        Lage w;
        if (!verteile(&s, &w)) break;
        for (int k = 0; k <= zudecken; k++)
            for (uint32_t m = wahl; m; m &= m - 1) {
                int c = ERSTE(m), v;
                Lage y = w;
                if (k) {
                    y.zu = s.platz;
                    y.vor = y.st[1 - s.platz] > 0;
                }
                v = s.nachspiel ? nach_antwort(&y, s.stich, c) : nach_ausspiel(&y, c);
                summe[k][c] += s.platz ? -v : v;
            }
    }

    // Bei Gleichstand: nicht zudecken, kein Trumpf, wenig Augen. Zugedeckt wird nur bei spürbarem Vorteil.
    int best = -1, decke = 0;
    double wert = -1e30;
    for (int k = 0; k <= zudecken; k++)
        for (uint32_t m = wahl; m; m &= m - 1) {
            int c = ERSTE(m);
            double v = summe[k][c] - augen(c) * 1e-4 - (c / 6 == s.t ? 5e-3 : 0) - k * 0.05 * welten;
            if (v > wert) { wert = v; best = c; decke = k; }
        }
    if (decke) snprintf(antwort, platz, "zudecke");
    else sage_karte(antwort, platz, best);
}

// Feste Lagen mit leerem Talon
static void messen(void) {
    for (int i = 0; i < 2000; i++) {
        int k[24];
        for (int j = 0; j < 24; j++) k[j] = j;
        for (int j = 23; j > 0; j--) {
            int x = (int)zufall((uint32_t)j + 1), c = k[j];
            k[j] = k[x];
            k[x] = c;
        }
        Lage z = { .zu = -1, .st = { 3, 3 }, .p = { 20, 20 }, .t = (int)zufall(4) };
        for (int j = 0; j < 6; j++) {
            z.h[0] |= BIT(k[j]);
            z.h[1] |= BIT(k[6 + j]);
        }
        loese(&z, -9, 9);
    }
}

const Spiel SECHS = { "sechs", zug, regeln, messen };
