// Computergegner für Skat, Verfahren: spiele/skat.md, "Computer". Er kennt nur, was in der Sicht steht:
// Fremde Karten werden gezogen und jede Verteilung offen durchgerechnet.
#include "gegner.h"
#include "skat_loeser.h"
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

// Karte = Farbe*8 + Wert: Farbe k p h o (wie im Text), Wert 7 8 9 D K Z A B.
static const char FARBEN[] = "kpho", WERTE[] = "789DKZAB", SPIELARTEN[] = "kphogn";
static const int GRUND[5] = { 12, 11, 10, 9, 24 };
static const int REIZ[] = { 18, 20, 22, 23, 24, 27, 30, 33, 35, 36, 40, 44, 45, 46, 48, 50, 54, 55, 59, 60, 63, 66, 70, 72, 77, 80, 81, 84,
    88, 90, 96, 99, 100, 108, 110, 117, 120, 121, 126, 130, 132, 135, 140, 143, 144, 150, 153, 154, 156, 160, 162, 165, 168, 170, 176,
    180, 187, 192, 198, 204, 216, 240, 264 };
enum { REIZ_N = sizeof REIZ / sizeof *REIZ, SPIELART_GRAND = 4, SPIELART_NULL = 5, NULL_OUVERT = 6 };
enum { DECKEL = 400000 };

// Offen gewonnener Anteil 0,5 … 1,0 → wirklich gewonnener Anteil beim Selbstspiel (295 Spiele, geglättet)
static const double EICH[6] = { 0.79, 0.82, 0.90, 0.97, 0.98, 0.99 };

// ---------- Karten ----------

static int karte(const char *s) {
    const char *f = strchr(FARBEN, s[0]), *w = f ? strchr(WERTE, s[1]) : NULL;
    return f && w && s[0] && s[1] ? (int)(f - FARBEN) * 8 + (int)(w - WERTE) : -1;
}

typedef struct { int n, k[32]; uint32_t m; } Karten;      // Reihenfolge wie in der Sicht

static void liste(const char *s, int len, Karten *K) {
    K->n = 0;
    K->m = 0;
    for (int i = 0; i + 2 <= len; i += 3) {
        int c = karte(s + i);
        if (c < 0) break;
        K->k[K->n++] = c;
        K->m |= BIT(c);
    }
}

static void liste_feld(const char *name, Karten *K) {
    const char *s = feld(name);
    liste(s, (int)strlen(s), K);
}

static void zahlen(const char *name, int *z, int max, int *n) {
    const char *s = feld(name);
    int i = 0, len;
    for (; i < max; i++) {
        const char *t = teil(s, ',', i, &len);
        if (!t) break;
        z[i] = atoi(t);
    }
    if (n) *n = i;
    for (; i < max; i++) z[i] = 0;
}

static int intern(int sp, int c) {
    static const int NULLRANG[8] = { 0, 1, 2, 5, 6, 3, 7, 4 };      // 7 8 9 Z B D K A
    int f = c / 8, r = c % 8;
    if (sp == SPIELART_NULL) return f * 8 + NULLRANG[r];
    if (r == 7) return 31 - f;
    int q = sp == SPIELART_GRAND ? f : f == sp ? 3 : f > sp ? f - 1 : f;
    return q * 7 + r;
}

static uint32_t um(int sp, uint32_t echt) {
    uint32_t r = 0;
    for (; echt; echt &= echt - 1) r |= BIT(intern(sp, TIEFSTE(echt)));
    return r;
}

static int art(int sp) {
    return sp < 4 ? FARBE : sp == SPIELART_GRAND ? GRAND : NULLSPIEL;
}

static void setze_spiel(int sp, int solo) {
    ART = art(sp);
    SOLO = solo;
}

// Zieht n Karten aus *aus
static uint32_t ziehe_n(uint32_t *aus, int n) {
    uint32_t m = 0;
    while (n-- > 0) {
        uint32_t x = *aus;
        for (int k = (int)zufall((uint32_t)ANZAHL(x)); k; k--) x &= x - 1;
        m |= x & -x;
        *aus &= ~(x & -x);
    }
    return m;
}

// Zahl der Spitzen (mit oder ohne) in Hand samt Skat
static int spitzen(uint32_t zwoelf, int sp, int *mit) {
    int reihe[11], n = 0, k = 1;
    for (int f = 0; f < 4; f++) reihe[n++] = f * 8 + 7;
    if (sp < 4) for (int r = 6; r >= 0; r--) reihe[n++] = sp * 8 + r;
    int m = zwoelf >> reihe[0] & 1;
    while (k < n && (int)(zwoelf >> reihe[k] & 1) == m) k++;
    if (mit) *mit = m;
    return k;
}

static int hoechste_stufe(int mit, int n) {
    return mit ? 3 : n < 7 ? 2 : 1;
}

// ---------- Blattnote ----------

static double note(int sp, uint32_t h, uint32_t weg) {
    static const int PUNKTE[8] = { 0, 0, 0, 3, 4, 10, 11, 2 };
    static const double BUBE[4] = { 1.3, 1.0, 0.8, 0.7 };
    double s = 0;
    int buben = 0;
    if (sp == SPIELART_NULL) {
        s = 7;
        uint32_t n = um(SPIELART_NULL, h);
        for (int f = 0; f < 4; f++) {
            int da = 0;
            for (int i = 0; i < 8; i++) if (n >> (f * 8 + i) & 1) {
                s -= da == 0 ? i * 0.7 : i > 2 * da + 1 ? (i - 2 * da - 1) * 0.6 : 0;
                da++;
            }
        }
        return s;
    }
    for (int f = 0; f < 4; f++) if (h >> (f * 8 + 7) & 1) { s += BUBE[f]; buben++; }
    for (int f = 0; f < 4; f++) {
        uint32_t g = h >> (f * 8) & 0x7F;
        int n = ANZAHL(g), a = g >> 6 & 1, z = g >> 5 & 1;
        if (f == sp) { s += n + a * 0.5 + z * 0.4; continue; }
        if (!n) s += sp == SPIELART_GRAND ? 0.2 : 0.9;
        s += a * 1.2;
        if (a && z) s += 0.9;
        else if (z) s += n > 1 ? 0.1 : -0.4;
        s -= (n - a - (a && z)) * (sp == SPIELART_GRAND && n >= 4 && a ? 0.0 : 0.3);
        if (sp == SPIELART_GRAND && a && z && n >= 4) s += n - 3;
    }
    if (sp == SPIELART_GRAND) s = s * 1.1 + (h & BIT(7) ? 0.5 : 0) - (buben < 2 ? 3 : 0);
    for (; weg; weg &= weg - 1) s += PUNKTE[TIEFSTE(weg) % 8] * 0.05;
    return s;
}

// Die besten "n" Drückungen aus zwölf Karten für eine Spielart, nach Faustregel
typedef struct { double note; int sp; uint32_t weg; } Kandidat;

static int beste_drueckungen(int sp, uint32_t zwoelf, int n, Kandidat *aus) {
    int c[12], cn = 0, k = 0;
    for (uint32_t m = zwoelf; m && cn < 12; m &= m - 1) c[cn++] = TIEFSTE(m);
    for (int i = 0; i < cn; i++) for (int j = i + 1; j < cn; j++) {
        uint32_t weg = BIT(c[i]) | BIT(c[j]);
        Kandidat neu = { note(sp, zwoelf & ~weg, weg), sp, weg };
        int p = k < n ? k++ : n;
        while (p > 0 && aus[p - 1].note < neu.note) {
            if (p < n) aus[p] = aus[p - 1];
            p--;
        }
        if (p < n) aus[p] = neu;
    }
    return k;
}

// ---------- Offene Frage zu einer Verteilung ----------

// Gewinnt der Alleinspieler (61 Augen, bei Null kein Stich)? -1 = nicht fertig geworden.
static int gewinnt(int sp, int solo, int vorhand, const uint32_t hand[3], uint32_t weg) {
    setze_spiel(sp, solo);
    Lage L = { { um(sp, hand[0]), um(sp, hand[1]), um(sp, hand[2]) }, 0, { 0, 0 }, vorhand };
    abbruch = 0;
    deckel = knoten + DECKEL;
    int r = holt(&L, ART == NULLSPIEL ? 0 : 61 - augen(um(sp, weg)));
    if (abbruch) return -1;
    return ART == NULLSPIEL ? !r : r;
}

static void frist_hoechstens(double ms) {
    double bis = jetzt_ms() + ms;
    if (bis < frist_ms) frist_ms = bis;
}

static const uint32_t ALLE = 0xFFFFFFFFu;

// ---------- Sicht ----------

typedef struct {
    const char *phase, *zusatz;
    int platz, amZug, geber, reiz, sagt, hoert, teil, allein, ausDerHand, sp, ausspiel;
    int gesehen[3], augen[3], zahl[3], gewinner[10], stiche_n;
    Karten hand, stich, offen, skat, gelegt[3];
} Ansicht;

static void lies_ansicht(Ansicht *a) {
    memset(a, 0, sizeof *a);
    a->phase = feld("phase");
    a->zusatz = feld("zusatz");
    a->platz = feld_zahl("platz", -1);
    a->amZug = feld_zahl("amZug", -1);
    a->geber = feld_zahl("geber", 0);
    a->reiz = feld_zahl("reiz", 0);
    a->sagt = feld_zahl("sagt", 0);
    a->hoert = feld_zahl("hoert", 0);
    a->teil = feld_zahl("teil", 1);
    a->allein = feld_zahl("allein", -1);
    a->ausDerHand = feld_zahl("ausDerHand", 0);
    a->ausspiel = feld_zahl("ausspiel", 0);
    const char *t = feld("trumpf"), *p = *t ? strchr(SPIELARTEN, *t) : NULL;
    a->sp = p ? (int)(p - SPIELARTEN) : -1;
    zahlen("gesehen", a->gesehen, 3, NULL);
    zahlen("augen", a->augen, 3, NULL);
    zahlen("zahl", a->zahl, 3, NULL);
    zahlen("gewinner", a->gewinner, 10, &a->stiche_n);
    liste_feld("hand", &a->hand);
    liste_feld("stich", &a->stich);
    liste_feld("offen", &a->offen);
    liste_feld("skat", &a->skat);
    const char *g = feld("gelegt");
    for (int i = 0; i < 3; i++) {
        int n = 0;
        const char *x = teil(g, '/', i, &n);
        liste(x ? x : "", n, &a->gelegt[i]);
    }
}

// ---------- Erlaubt ----------

typedef struct { int n; char h[80][24]; } Handlungen;

static void dazu(Handlungen *H, const char *a, const char *b) {
    if (H->n < 80) snprintf(H->h[H->n++], sizeof *H->h, "%s%s%s", a, *b ? " " : "", b);
}

static void text(int c, char *t) {
    t[0] = FARBEN[c / 8];
    t[1] = WERTE[c % 8];
    t[2] = 0;
}

static int nullwert(int ausDerHand, int ouvert) {
    return ouvert ? (ausDerHand ? 59 : 46) : ausDerHand ? 35 : 23;
}

static int darf_null(const Ansicht *a, int ausDerHand, int ouvert) {
    return nullwert(ausDerHand, ouvert) >= a->reiz;
}

// Karte bedient: Buben gehören außer bei Null zu keiner Farbe
static int gruppe_echt(int sp, int c) {
    if (sp != SPIELART_NULL && (c % 8 == 7 || (sp < 4 && c / 8 == sp))) return 4;
    return c / 8;
}

static uint32_t bedienbar(const Ansicht *a) {
    if (!a->stich.n) return a->hand.m;
    int g = gruppe_echt(a->sp, a->stich.k[0]);
    uint32_t passend = 0;
    for (int i = 0; i < a->hand.n; i++) if (gruppe_echt(a->sp, a->hand.k[i]) == g) passend |= BIT(a->hand.k[i]);
    return passend ? passend : a->hand.m;
}

static void erlaubt(const Ansicht *a, Handlungen *H) {
    H->n = 0;
    const char *ph = a->phase;
    if (!strcmp(ph, "einsicht")) {
        if (a->platz >= 0 && !a->gesehen[a->platz]) dazu(H, "gesehen", "");
        return;
    }
    if (a->amZug < 0 || a->platz != a->amZug) return;
    if (!strcmp(ph, "reizen")) {
        if (a->teil == 3) {
            dazu(H, "passe", "");
            dazu(H, "reize", "18");
        } else if (a->amZug == a->hoert) {
            dazu(H, "halte", "");
            dazu(H, "passe", "");
        } else {
            dazu(H, "passe", "");
            char z[8];
            for (int i = 0; i < REIZ_N; i++) if (REIZ[i] > a->reiz) {
                snprintf(z, sizeof z, "%d", REIZ[i]);
                dazu(H, "reize", z);
            }
        }
    } else if (!strcmp(ph, "skat")) {
        dazu(H, "nimm", "");
        dazu(H, "hand", "");
    } else if (!strcmp(ph, "druecken")) {
        for (int i = 0; i < a->hand.n; i++) for (int j = i + 1; j < a->hand.n; j++) {
            char x[3], y[3], paar[8];
            text(a->hand.k[i], x);
            text(a->hand.k[j], y);
            snprintf(paar, sizeof paar, "%s %s", x, y);
            dazu(H, "druecke", paar);
        }
    } else if (!strcmp(ph, "ansage")) {
        for (int sp = 0; sp < 5; sp++) {
            char t[2] = { SPIELARTEN[sp], 0 }, z[16];
            dazu(H, "sage", t);
            if (a->ausDerHand) {
                static const char *const Z[3] = { "schneider", "schwarz", "ouvert" };
                for (int i = 0; i < 3; i++) {
                    snprintf(z, sizeof z, "%s %s", t, Z[i]);
                    dazu(H, "sage", z);
                }
            }
        }
        if (darf_null(a, a->ausDerHand, 0)) dazu(H, "sage", "n");
        if (darf_null(a, a->ausDerHand, 1)) dazu(H, "sage", "n ouvert");
    } else if (!strcmp(ph, "spiel")) {
        uint32_t m = bedienbar(a);
        for (int i = 0; i < a->hand.n; i++) if (m & BIT(a->hand.k[i])) {
            char x[3];
            text(a->hand.k[i], x);
            dazu(H, "spiele", x);
        }
        if (a->platz == a->allein && a->hand.n >= 9) dazu(H, "gibauf", "");
    }
}

// ---------- Gedächtnis ----------

// Je Platz zum eigenen Blatt: Höchstgebot und geplante Ansage. Nach einem Neustart wird neu gerechnet.
static struct {
    uint32_t gebot_hand, plan_hand, plan_skat;
    int gebot, hat_gebot, hat_plan;
    char sage[16];
} merk[3];

static void merke_plan(int platz, uint32_t hand, uint32_t skat, int sp, int ouvert) {
    merk[platz].plan_hand = hand;
    merk[platz].plan_skat = skat;
    merk[platz].hat_plan = 1;
    snprintf(merk[platz].sage, sizeof merk[platz].sage, "%c%s", SPIELARTEN[sp], ouvert ? " ouvert" : "");
}

// ---------- Reizen ----------

static double eiche(double offen) {
    double x = (offen - 0.5) * 10;
    int i = (int)x;
    if (i >= 5) return EICH[5];
    return EICH[i] + (EICH[i + 1] - EICH[i]) * (x - i);
}

typedef struct { int gebot, proben, gerechnet; double offen; } Reizung;     // gerechnet = 0: gleich gepasst

// Ergebnisse einer Stichprobe: Skat und Gegnerhände gezogen, Spielart und Drücken nach Faustregel, offen gerechnet
static Reizung reize_blatt(const Ansicht *a) {
    Reizung R = { 0, 0, 0, 0 };
    uint32_t h = a->hand.m;
    double beste = -99;
    for (int sp = 0; sp < 5; sp++) {
        double n = note(sp, h, 0);
        if (n > beste) beste = n;
    }
    int null_taugt = note(SPIELART_NULL, h, 0) >= 6;
    if (beste < 4 && !null_taugt) return R;
    R.gerechnet = 1;
    frist_hoechstens(3000);
    enum { PROBEN = 12 };
    int gewonnen[PROBEN], wert[PROBEN], n = 0;
    for (int versuch = 0; versuch < PROBEN && !zeit_um(); versuch++) {
        uint32_t rest = ALLE & ~h, skat = ziehe_n(&rest, 2), hand[3], zwoelf = h | skat;
        for (int i = 1; i < 3; i++) hand[(a->platz + i) % 3] = ziehe_n(&rest, 10);
        Kandidat b = { -99, 0, 0 }, k;
        for (int sp = 0; sp < 6; sp++) {
            if (sp == SPIELART_NULL && !null_taugt) continue;
            if (beste_drueckungen(sp, zwoelf, 1, &k) && k.note > b.note) b = k;
        }
        hand[a->platz] = zwoelf & ~b.weg;
        int r = gewinnt(b.sp, a->platz, (a->geber + 1) % 3, hand, b.weg);
        if (r < 0) continue;
        gewonnen[n] = r;
        wert[n] = b.sp == SPIELART_NULL ? 23 : GRUND[b.sp] * (spitzen(zwoelf, b.sp, NULL) + 1);
        n++;
    }
    if (!n) return R;
    R.proben = n;
    for (int i = 0; i < n; i++) R.offen += (double)gewonnen[i] / n;
    for (int i = 0; i < REIZ_N; i++) {
        int g = REIZ[i], treffer = 0;
        double summe = 0;
        for (int j = 0; j < n; j++) if (gewonnen[j] && wert[j] >= g) {
            treffer++;
            summe += wert[j];
        }
        double offen = (double)treffer / n;
        if (offen < 0.5) break;
        double p = eiche(offen), w = summe / treffer;
        if (p * (w + 50) - (1 - p) * (2 * (w > g ? w : g) + 90) <= 0) break;
        R.gebot = g;
    }
    return R;
}

// Gebot allein nach der Blattnote, wenn nach einem Neustart mitten im Reizen die Zeit für Stichproben fehlt.
// Ab Note 6 böten zwei von drei Blättern auch nach zwölf Stichproben. Ohne Kreuz-Buben zählt nur eine Spitze: Er kann im Skat liegen.
static int gebot_nach_note(uint32_t h) {
    int sp = 0, mit, gebot = 0;
    for (int i = 1; i < 5; i++) if (note(i, h, 0) > note(sp, h, 0)) sp = i;
    if (note(sp, h, 0) < 6) return 0;
    int n = spitzen(h, sp, &mit), wert = GRUND[sp] * ((mit ? n : 1) + 1);
    for (int i = 0; i < REIZ_N && REIZ[i] <= wert; i++) gebot = REIZ[i];
    return gebot;
}

enum { PROBEN_MINDESTENS = 6 };

static int hoechstgebot(const Ansicht *a) {
    if (merk[a->platz].hat_gebot && merk[a->platz].gebot_hand == a->hand.m) return merk[a->platz].gebot;
    Reizung R = reize_blatt(a);
    if (R.proben < PROBEN_MINDESTENS && R.gerechnet) R.gebot = gebot_nach_note(a->hand.m);
    merk[a->platz].gebot_hand = a->hand.m;
    merk[a->platz].gebot = R.gebot;
    merk[a->platz].hat_gebot = 1;
    return R.gebot;
}

// ---------- Handspiel, Drücken, Ansage ----------

// Verteilungen der Karten, die der Alleinspieler nicht kennt
typedef struct { uint32_t hand[3], skat; } Probe;

static void probe_ziehen(Probe *P, int platz, uint32_t eigen, uint32_t skat_bekannt, int skat_fehlt) {
    uint32_t rest = ALLE & ~eigen & ~skat_bekannt;
    P->skat = skat_fehlt ? ziehe_n(&rest, 2) : skat_bekannt;
    P->hand[platz] = eigen;
    for (int i = 1; i < 3; i++) P->hand[(platz + i) % 3] = ziehe_n(&rest, 10);
}

enum { PROBEN_MAX = 12 };

static int wert_sicher(const Ansicht *a, int sp, int ouvert, const Probe *P) {
    if (sp == SPIELART_NULL) return nullwert(a->ausDerHand, ouvert);
    return GRUND[sp] * (spitzen(a->hand.m | P->skat, sp, NULL) + 2);
}

// Handspiel nur, wenn alle Stichproben fertig und gewonnen sind. Liefert die Spielart oder -1.
static int handspiel(const Ansicht *a) {
    uint32_t h = a->hand.m;
    double beste = -99;
    for (int sp = 0; sp < 5; sp++) {
        double n = note(sp, h, 0);
        if (n > beste) beste = n;
    }
    int null_taugt = note(SPIELART_NULL, h, 0) >= 6.5;
    if (beste < 7.5 && !null_taugt) return -1;
    frist_hoechstens(2000);
    Probe P[PROBEN_MAX];
    for (int i = 0; i < PROBEN_MAX; i++) probe_ziehen(&P[i], a->platz, h, 0, 1);
    int wahl = -1, wahl_wert = 0;
    for (int sp = 0; sp < 7 && !zeit_um(); sp++) {
        int s = sp == NULL_OUVERT ? SPIELART_NULL : sp, ouvert = sp == NULL_OUVERT;
        if (s == SPIELART_NULL ? !null_taugt || !darf_null(a, 1, ouvert) : note(s, h, 0) < 7.5) continue;
        int klein = 999, i = 0;
        for (; i < PROBEN_MAX; i++) {
            int w = s == SPIELART_NULL ? nullwert(1, ouvert) : GRUND[s] * (spitzen(h | P[i].skat, s, NULL) + 2);
            if (w < a->reiz || gewinnt(s, a->platz, (a->geber + 1) % 3, P[i].hand, P[i].skat) != 1) break;
            if (w < klein) klein = w;
        }
        if (i == PROBEN_MAX && klein > wahl_wert) {
            wahl = sp;
            wahl_wert = klein;
        }
    }
    return wahl;
}

typedef struct { Kandidat k; double treffer; int n; } Anwaerter;

static int besser(const void *x, const void *y) {
    const Anwaerter *a = x, *b = y;
    double p = a->n ? a->treffer / a->n : 0, q = b->n ? b->treffer / b->n : 0;
    if (p != q) return p < q ? 1 : -1;
    return (a->k.note < b->k.note) - (a->k.note > b->k.note);
}

// Erwartete Punkte samt Seeger-Fabian: Bei gleichen Aussichten zählt das teurere Spiel, vor allem der Grand.
static int plan_reiz;
static uint32_t plan_zwoelf;

static double nutzen(const Anwaerter *a) {
    int sp = a->k.sp, w = sp == SPIELART_NULL ? 23 : GRUND[sp] * (spitzen(plan_zwoelf, sp, NULL) + 1);
    double p = (a->treffer + 1) / (a->n + 2);
    if (w < plan_reiz) {        // einfach gewonnen reicht nicht
        p *= 0.3;
        w = plan_reiz;
    }
    return p * (w + 50) - (1 - p) * (2 * w + 90);
}

static int lohnender(const void *x, const void *y) {
    double p = nutzen(x), q = nutzen(y);
    return p != q ? (p < q ? 1 : -1) : besser(x, y);
}

static void pruefe_anwaerter(const Ansicht *a, Anwaerter *A, int n, const Probe *P, int von, int bis) {
    for (int w = von; w < bis; w++) for (int i = 0; i < n && !zeit_um(); i++) {
        uint32_t hand[3] = { P[w].hand[0], P[w].hand[1], P[w].hand[2] };
        hand[a->platz] = a->hand.m & ~A[i].k.weg;
        int r = gewinnt(A[i].k.sp, a->platz, (a->geber + 1) % 3, hand, A[i].k.weg);
        A[i].treffer += r < 0 ? 0.5 : r;
        A[i].n++;
    }
}

// Kommt die Spielart für das Gebot in Frage? stufen = 1: schon einfach, sonst höchstens erreichbar
static int deckt(const Ansicht *a, int sp, uint32_t zwoelf, int hoechste) {
    if (sp == SPIELART_NULL) return darf_null(a, 0, 0);
    int mit, n = spitzen(zwoelf, sp, &mit);
    return GRUND[sp] * (n + (hoechste ? hoechste_stufe(mit, n) : 1)) >= a->reiz;
}

// Zwölf Karten: Drückung und Ansage. Legt beides im Gedächtnis ab und gibt die gedrückten Karten zurück.
static uint32_t drueckplan(const Ansicht *a) {
    uint32_t zwoelf = a->hand.m;
    frist_hoechstens(4000);
    Anwaerter A[16];
    int n = 0;
    for (int stufe = 0; stufe < 3 && !n; stufe++) {
        for (int sp = 0; sp < 6; sp++) {
            if (stufe < 2 ? !deckt(a, sp, zwoelf, stufe) : sp == SPIELART_NULL) continue;
            Kandidat k[3];
            int m = beste_drueckungen(sp, zwoelf, sp == SPIELART_NULL ? 1 : 3, k);
            for (int i = 0; i < m; i++) A[n++] = (Anwaerter){ k[i], 0, 0 };
        }
    }
    qsort(A, (size_t)n, sizeof *A, besser);
    if (n > 6) {        // Die Noten von Farbe und Grand sind nicht vergleichbar: Der beste Grand wird immer mitgeprüft.
        int g = 0;
        while (g < n && A[g].k.sp != SPIELART_GRAND) g++;
        if (g >= 6 && g < n) A[5] = A[g];
        n = 6;
    }
    plan_reiz = a->reiz;
    plan_zwoelf = zwoelf;
    Probe P[PROBEN_MAX];
    for (int i = 0; i < PROBEN_MAX; i++) probe_ziehen(&P[i], a->platz, zwoelf, 0, 0);
    pruefe_anwaerter(a, A, n, P, 0, 2);
    qsort(A, (size_t)n, sizeof *A, lohnender);
    int m = n > 3 ? 3 : n;
    pruefe_anwaerter(a, A, m, P, 2, 6);
    qsort(A, (size_t)m, sizeof *A, lohnender);
    int l = m > 2 ? 2 : m;
    pruefe_anwaerter(a, A, l, P, 6, 10);
    qsort(A, (size_t)l, sizeof *A, lohnender);
    Kandidat wahl = A[0].k;
    int ouvert = 0;
    // Null ouvert nur, wenn alle Stichproben fertig und gewonnen sind und es sich lohnt
    Kandidat null_k;
    if (darf_null(a, 0, 1) && beste_drueckungen(SPIELART_NULL, zwoelf, 1, &null_k) && null_k.note >= 6.5) {
        int i = 0;
        for (; i < PROBEN_MAX && !zeit_um(); i++) {
            uint32_t hand[3] = { P[i].hand[0], P[i].hand[1], P[i].hand[2] };
            hand[a->platz] = zwoelf & ~null_k.weg;
            if (gewinnt(SPIELART_NULL, a->platz, (a->geber + 1) % 3, hand, null_k.weg) != 1) break;
        }
        int wert = wahl.sp == SPIELART_NULL ? 23 : GRUND[wahl.sp] * (spitzen(zwoelf, wahl.sp, NULL) + 1);
        if (i == PROBEN_MAX && (A[0].treffer < A[0].n || wert < 46)) {
            wahl = null_k;
            ouvert = 1;
        }
    }
    merke_plan(a->platz, zwoelf & ~wahl.weg, wahl.weg, wahl.sp, ouvert);
    return wahl.weg;
}

// Ansage ohne gemerkten Plan (Neustart): Blatt liegt fest
static void ansageplan(const Ansicht *a) {
    frist_hoechstens(4000);
    Anwaerter A[8];
    uint32_t zwoelf = a->hand.m | a->skat.m;
    int n = 0;
    for (int stufe = 0; stufe < 3 && !n; stufe++) for (int sp = 0; sp < 6; sp++) {
        if (sp == SPIELART_NULL ? !darf_null(a, a->ausDerHand, 0) : !a->ausDerHand && stufe < 2 && !deckt(a, sp, zwoelf, stufe)) continue;
        A[n++] = (Anwaerter){ { note(sp, a->hand.m, a->skat.m), sp, 0 }, 0, 0 };
    }
    Probe P[PROBEN_MAX];
    for (int i = 0; i < PROBEN_MAX; i++) probe_ziehen(&P[i], a->platz, a->hand.m, a->skat.m, a->ausDerHand);
    for (int w = 0; w < 10; w++) for (int i = 0; i < n && !zeit_um(); i++) {
        int r = gewinnt(A[i].k.sp, a->platz, (a->geber + 1) % 3, P[w].hand, P[w].skat);
        // Beim Handspiel entscheidet auch, ob der Wert mit den Skatkarten reicht.
        if (a->ausDerHand && r == 1 && wert_sicher(a, A[i].k.sp, 0, &P[w]) < a->reiz) r = 0;
        A[i].treffer += r < 0 ? 0.5 : r;
        A[i].n++;
    }
    qsort(A, (size_t)n, sizeof *A, besser);
    merke_plan(a->platz, a->hand.m, a->skat.m, A[0].k.sp, 0);
}

// ---------- Kartenspiel: Verteilungen ----------

enum { WELTEN_MAX = 1000 };
typedef struct { uint32_t h[3], skat; } Welt;      // schon in der Zählung des Lösers

static struct {
    uint32_t G[5];          // unbekannte Karten je Gruppe (4 = Trumpf)
    int na, nb, kein[2];    // noch zu verteilen; Gruppen, die der Platz nicht mehr hat
    double W[6][12][12], bin[33][33];
} Z;

static uint32_t gruppe_maske(int g) {
    if (ART == NULLSPIEL) return g < 4 ? 0xFFu << (8 * g) : 0;
    if (g == 4) return TRUMPF[ART];
    if (g == 3 && ART == FARBE) return 0;
    return 0x7Fu << (7 * g);
}

static int gruppe_intern(int c) {
    if (ART == NULLSPIEL) return c / 8;
    return TRUMPF[ART] >> c & 1 ? 4 : c / 7;
}

// Zählt die verträglichen Verteilungen: je Gruppe, wie viele an A, B und den Rest (Skat) gehen können
static double zieher(uint32_t unbekannt, int na, int nb, int ns, int kein_a, int kein_b) {
    for (int n = 0; n < 33; n++) {
        Z.bin[n][0] = 1;
        for (int k = 1; k <= n; k++) Z.bin[n][k] = Z.bin[n - 1][k - 1] + (k < n ? Z.bin[n - 1][k] : 0);
    }
    Z.na = na;
    Z.nb = nb;
    Z.kein[0] = kein_a;
    Z.kein[1] = kein_b;
    memset(Z.W, 0, sizeof Z.W);
    Z.W[5][0][0] = 1;
    int rest = 0;
    for (int g = 4; g >= 0; g--) {
        Z.G[g] = unbekannt & gruppe_maske(g);
        int k = ANZAHL(Z.G[g]);
        rest += k;
        for (int a = 0; a <= na; a++) for (int b = 0; b <= nb; b++) {
            int s = rest - a - b;
            if (s < 0 || s > ns) continue;
            double w = 0;
            for (int x = 0; x <= k && x <= a; x++) {
                if (x && (kein_a >> g & 1)) break;
                for (int y = 0; x + y <= k && y <= b; y++) {
                    if (y && (kein_b >> g & 1)) break;
                    w += Z.W[g + 1][a - x][b - y] * Z.bin[k][x] * Z.bin[k - x][y];
                }
            }
            Z.W[g][a][b] = w;
        }
    }
    return Z.W[0][na][nb];
}

static int erlaubte_zahl(int x, int y, int g, int a, int b, int k) {
    return x + y <= k && x <= a && y <= b && !(x && (Z.kein[0] >> g & 1)) && !(y && (Z.kein[1] >> g & 1)) && Z.W[g + 1][a - x][b - y] > 0;
}

static void welt_ziehen(uint32_t *A, uint32_t *B, uint32_t *S) {
    int a = Z.na, b = Z.nb;
    *A = *B = *S = 0;
    for (int g = 0; g < 5; g++) {
        double t = (double)zufall(1u << 30) / (1u << 30) * Z.W[g][a][b];
        uint32_t m = Z.G[g];
        int k = ANZAHL(m), fx = 0, fy = 0;
        for (int x = 0; x <= k && t >= 0; x++) for (int y = 0; x + y <= k && t >= 0; y++) {
            if (!erlaubte_zahl(x, y, g, a, b, k)) continue;
            fx = x;
            fy = y;
            t -= Z.W[g + 1][a - x][b - y] * Z.bin[k][x] * Z.bin[k - x][y];
        }
        *A |= ziehe_n(&m, fx);
        *B |= ziehe_n(&m, fy);
        *S |= m;
        a -= fx;
        b -= fy;
    }
}

static Welt welten[WELTEN_MAX];
static int welten_n;

// Alle Verteilungen der Reihe nach: je Gruppe jede Teilmenge für A und B
static void welten_alle(int g, int a, int b, uint32_t A, uint32_t B, uint32_t S) {
    if (g == 5) {
        if (welten_n < WELTEN_MAX) welten[welten_n++] = (Welt){ { A, B, 0 }, S };
        return;
    }
    uint32_t m = Z.G[g];
    int k = ANZAHL(m);
    for (uint32_t x = m; ; x = (x - 1) & m) {
        int nx = ANZAHL(x);
        uint32_t r = m & ~x;
        for (uint32_t y = r; ; y = (y - 1) & r) {
            int ny = ANZAHL(y);
            if (erlaubte_zahl(nx, ny, g, a, b, k)) welten_alle(g + 1, a - nx, b - ny, A | x, B | y, S | (r & ~y));
            if (!y) break;
        }
        if (!x) break;
    }
}

// ---------- Kartenspiel: Wahl ----------

// Was der Platz am Zug weiß, als Ausgangspunkt für jede Verteilung
typedef struct {
    int ich, p1, p2, allein, skat_bekannt;
    uint32_t eigen, skat;           // in der Zählung des Lösers
    int augen;                      // Augen des Alleinspielers aus Stichen
    Lage L;                         // Tisch
} Stand;

static int ziel_holt(const Stand *S, const Welt *w, int zug, int ziel) {
    Lage L = S->L;
    L.h[S->ich] = S->eigen;
    L.h[S->p1] = w->h[0];
    L.h[S->p2] = w->h[1];
    L.wer = S->ich;
    int brauche = ziel - S->augen - augen(S->skat_bekannt ? S->skat : w->skat);
    int got = ziehe_karte(&L, zug);
    if (ART == NULLSPIEL) return got == 1 || holt(&L, 0);
    if (got >= 0) brauche -= got;
    return holt(&L, brauche);
}

// Nutzen je Karte für den Platz am Zug; liefert die Zahl der ganz gerechneten Verteilungen
static int rechne_welten(const Stand *S, const int *z, int nz, int ziel, double *summe) {
    int fertig = 0;
    for (int i = 0; i < nz; i++) summe[i] = 0;
    for (int w = 0; w < welten_n && !zeit_um(); w++) {
        int u[10];
        abbruch = 0;
        deckel = knoten + DECKEL;
        for (int i = 0; i < nz && !abbruch; i++) {
            int r = ziel_holt(S, &welten[w], z[i], ziel);
            if (ART == NULLSPIEL) r = !r;                    // gewonnen heißt: kein Stich
            u[i] = S->ich == S->allein ? r : !r;
        }
        if (abbruch) continue;
        for (int i = 0; i < nz; i++) summe[i] += u[i];
        fertig++;
    }
    return fertig;
}

// Unter gleich guten: erst kein Trumpf, dann wenig Augen; unter Nachbarn (7, 8, 9) entscheidet der Zufall.
static int strafe(int c) {
    return (int)(TRUMPF[ART] >> c & 1) * 1000 + AUGEN[ART][c] * 10 + (int)zufall(10);
}

static int beste_karte(const int *z, int nz, const double *summe, int fertig, double unschaerfe) {
    int best = 0;
    double bw = -1e9;
    for (int i = 0; i < nz; i++) {
        double u = (fertig ? summe[i] / fertig : 0) + unschaerfe * ((double)zufall(1000) / 1000 - 0.5) - strafe(z[i]) * 1e-7;
        if (u > bw) {
            bw = u;
            best = i;
        }
    }
    return z[best];
}

// Welche Gruppen ein Platz nach den bisherigen Stichen nicht mehr hat
static void farblos(const Ansicht *a, int kein[3]) {
    kein[0] = kein[1] = kein[2] = 0;
    for (int i = 0; i <= a->stiche_n; i++) {
        int laufend = i == a->stiche_n;
        int l = laufend ? a->ausspiel : i ? a->gewinner[i - 1] : (a->geber + 1) % 3;
        int n = laufend ? a->stich.n : 3, g = 0;
        for (int j = 0; j < n; j++) {
            int p = (l + j) % 3;
            if (!laufend && i >= a->gelegt[p].n) return;
            int c = laufend ? a->stich.k[j] : a->gelegt[p].k[i], gc = gruppe_intern(intern(a->sp, c));
            if (!j) g = gc;
            else if (gc != g) kein[p] |= 1 << g;
        }
    }
}

// Verteilungen aufstellen: alle, wenn es höchstens "hoechstens" gibt, sonst "ziehen" Stück
static int stelle_welten_auf(const Ansicht *a, const Stand *S, int hoechstens, int ziehen) {
    int kein[3];
    farblos(a, kein);
    uint32_t gefallen = a->gelegt[0].m | a->gelegt[1].m | a->gelegt[2].m;
    int offen = a->offen.n && S->ich != S->allein;
    uint32_t unbekannt = ALLE & ~a->hand.m & ~gefallen & ~a->skat.m & ~(offen ? a->offen.m : 0);
    int na = a->zahl[S->p1], nb = a->zahl[S->p2];
    if (offen && S->p1 == S->allein) na = 0;
    if (offen && S->p2 == S->allein) nb = 0;
    int ns = ANZAHL(unbekannt) - na - nb;
    welten_n = 0;
    if (ns != 0 && ns != 2) return 0;
    double zahl = zieher(um(a->sp, unbekannt), na, nb, ns, kein[S->p1], kein[S->p2]);
    if (zahl < 1) return 0;
    if (zahl <= hoechstens) {
        welten_alle(0, na, nb, 0, 0, 0);
        for (int i = welten_n - 1; i > 0; i--) {       // bei knapper Zeit sonst einseitig
            int j = (int)zufall((uint32_t)i + 1);
            Welt t = welten[i];
            welten[i] = welten[j];
            welten[j] = t;
        }
    } else {
        for (; welten_n < ziehen; welten_n++) {
            Welt *w = &welten[welten_n];
            welt_ziehen(&w->h[0], &w->h[1], &w->skat);
        }
    }
    if (offen) for (int i = 0; i < welten_n; i++) {
        if (S->p1 == S->allein) welten[i].h[0] = um(a->sp, a->offen.m);
        if (S->p2 == S->allein) welten[i].h[1] = um(a->sp, a->offen.m);
    }
    return welten_n;
}

static int waehle_karte(const Ansicht *a) {
    Stand S = { 0 };
    setze_spiel(a->sp, a->allein);
    S.ich = a->platz;
    S.p1 = (S.ich + 1) % 3;
    S.p2 = (S.ich + 2) % 3;
    S.allein = a->allein;
    S.eigen = um(a->sp, a->hand.m);
    S.skat_bekannt = a->skat.n == 2;
    S.skat = um(a->sp, a->skat.m);
    S.augen = a->augen[a->allein];
    for (int i = 0; i < a->stich.n; i++) S.L.k[S.L.n++] = intern(a->sp, a->stich.k[i]);

    uint32_t darf = bedienbar(a);
    int z[10], nz = 0;
    for (int i = 0; i < a->hand.n && nz < 10; i++) if (darf & BIT(a->hand.k[i])) z[nz++] = intern(a->sp, a->hand.k[i]);

    const char *stufe = feld("stufe");
    int leicht = !strcmp(stufe, "leicht"), mittel = !strcmp(stufe, "mittel");
    int n = leicht ? 1 : mittel ? 4 : feld_zahl("welten", 0);
    int hoechstens = leicht || mittel ? 0 : n ? n : WELTEN_MAX;
    if (!n) n = 160;
    frist_hoechstens(1500);
    double summe[10];
    int fertig = 0;
    if (stelle_welten_auf(a, &S, hoechstens, n > WELTEN_MAX ? WELTEN_MAX : n))
        fertig = rechne_welten(&S, z, nz, 61, summe);
    else
        for (int i = 0; i < nz; i++) summe[i] = 0;

    // Gehen alle Karten gleich aus, entscheidet die Frage nach Schneider.
    int gleich = 1;
    for (int i = 1; i < nz; i++) gleich &= summe[i] == summe[0];
    if (gleich && fertig && !leicht && ART != NULLSPIEL) {
        int allein_holt = S.ich == S.allein ? summe[0] * 2 > fertig : summe[0] * 2 < fertig;
        double zweite[10];
        int f = rechne_welten(&S, z, nz, allein_holt ? 90 : 31, zweite);
        if (f) {
            memcpy(summe, zweite, sizeof zweite);
            fertig = f;
        }
    }
    int c = beste_karte(z, nz, summe, fertig, leicht ? 0.7 : 0);
    for (int i = 0; i < a->hand.n; i++) if (intern(a->sp, a->hand.k[i]) == c) return a->hand.k[i];
    return a->hand.k[0];
}

// ---------- Aufträge ----------

static int enthaelt(const Handlungen *H, const char *h) {
    for (int i = 0; i < H->n; i++) if (!strcmp(H->h[i], h)) return 1;
    return 0;
}

static void zug(char *antwort, size_t platz) {
    loeser_init();
    Ansicht a;
    lies_ansicht(&a);
    Handlungen H;
    erlaubt(&a, &H);
    if (!H.n || a.platz < 0 || a.platz > 2) return;
    abbruch = 0;
    const char *ph = a.phase;
    if (!strcmp(ph, "einsicht")) {
        hoechstgebot(&a);
        snprintf(antwort, platz, "gesehen");
    } else if (!strcmp(ph, "reizen")) {
        int g = hoechstgebot(&a);
        if (a.teil == 3) {
            snprintf(antwort, platz, g >= 18 ? "reize 18" : "passe");
        } else if (a.amZug == a.hoert) {
            snprintf(antwort, platz, a.reiz <= g ? "halte" : "passe");
        } else {
            int i = 0;
            while (i < REIZ_N && REIZ[i] <= a.reiz) i++;
            if (i < REIZ_N && REIZ[i] <= g) snprintf(antwort, platz, "reize %d", REIZ[i]);
            else snprintf(antwort, platz, "passe");
        }
    } else if (!strcmp(ph, "skat")) {
        int sp = handspiel(&a);
        if (sp >= 0) merke_plan(a.platz, a.hand.m, 0, sp == NULL_OUVERT ? SPIELART_NULL : sp, sp == NULL_OUVERT);
        snprintf(antwort, platz, sp >= 0 ? "hand" : "nimm");
    } else if (!strcmp(ph, "druecken")) {
        uint32_t weg = drueckplan(&a);
        char t[2][3];
        int n = 0;
        for (int i = 0; i < a.hand.n && n < 2; i++) if (weg & BIT(a.hand.k[i])) text(a.hand.k[i], t[n++]);
        if (n == 2) snprintf(antwort, platz, "druecke %s %s", t[0], t[1]);
        else snprintf(antwort, platz, "%s", H.h[0]);
    } else if (!strcmp(ph, "ansage")) {
        if (!(merk[a.platz].hat_plan && merk[a.platz].plan_hand == a.hand.m && merk[a.platz].plan_skat == a.skat.m)) ansageplan(&a);
        char sage[24];
        snprintf(sage, sizeof sage, "sage %s", merk[a.platz].sage);
        snprintf(antwort, platz, "%s", enthaelt(&H, sage) ? sage : H.h[0]);
    } else {
        int ohne_aufgeben = H.n - enthaelt(&H, "gibauf");
        if (ohne_aufgeben == 1) {
            snprintf(antwort, platz, "%s", H.h[0]);
        } else {
            char t[3];
            text(waehle_karte(&a), t);
            snprintf(antwort, platz, "spiele %s", t);
        }
    }
}

// Nur für Tests: eine offene Lage genau rechnen. Antwort "Wert,Fenster"; siehe tests/skat_gegner.test.js.
static void pruefe_loeser(char *antwort, size_t platz) {
    Karten h[3], stich;
    for (int i = 0; i < 3; i++) {
        int n = 0;
        const char *x = teil(feld("haende"), '/', i, &n);
        liste(x ? x : "", n, &h[i]);
    }
    liste_feld("stich", &stich);
    const char *t = feld("trumpf"), *p = *t ? strchr(SPIELARTEN, *t) : NULL;
    if (!p) return;
    int sp = (int)(p - SPIELARTEN);
    if (feld("tabelle")[0]) tabelle_groesse(feld_zahl("tabelle", TABELLE_LOG));
    setze_spiel(sp, feld_zahl("allein", 0));
    Lage L = { { um(sp, h[0].m), um(sp, h[1].m), um(sp, h[2].m) }, 0, { 0, 0 }, feld_zahl("ausspiel", 0) };
    for (int i = 0; i < stich.n; i++) L.k[L.n++] = intern(sp, stich.k[i]);
    L.wer = (L.wer + L.n) % 3;
    ohne_uhr = 1;
    abbruch = 0;
    deckel = UINT64_MAX;
    // Der genaue Wert dauert bei vielen Karten Sekunden; "nur=1" fragt nur, ob die Schwelle erreicht wird.
    int s = feld_zahl("schwelle", 1), w = feld_zahl("nur", 0) ? 0 : wert_genau(&L);
    int f = ART == NULLSPIEL ? wert_ab(&L, 0, 1) >= 1 : wert_ab(&L, s - 1, s) >= s;
    ohne_uhr = 0;
    snprintf(antwort, platz, "%d,%d", w, f);
}

static void regeln(char *antwort, size_t platz) {
    loeser_init();
    if (feld("pruefe")[0]) {
        pruefe_loeser(antwort, platz);
        return;
    }
    Ansicht a;
    lies_ansicht(&a);
    Handlungen H;
    erlaubt(&a, &H);
    size_t n = 0;
    for (int i = 0; i < H.n && n + 26 < platz; i++) {
        if (i) antwort[n++] = ',';
        for (const char *c = H.h[i]; *c; c++) antwort[n++] = *c == ' ' ? '_' : *c;
    }
    antwort[n] = 0;
}

static void messen(void) {
    loeser_init();
    for (int i = 0; i < 200 && !zeit_um(); i++) {
        uint32_t rest = ALLE, hand[3], skat;
        for (int p = 0; p < 3; p++) hand[p] = ziehe_n(&rest, 10);
        skat = rest;
        gewinnt(i % 5, i % 3, 0, hand, skat);
    }
}

const Spiel SKAT = { "skat", zug, regeln, messen };
