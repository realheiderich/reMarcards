// Computergegner für Doppelkopf, nach spiele/doko.md Abschnitt 8. Bekommt nur die Sicht eines Platzes.
#include "doko_loeser.h"
#include "doko_welten.h"
#include <stdio.h>
#include <stdlib.h>

enum { WELTEN_MITTEL = 40, ALLE_BIS_STARK = 1000, PAKET_GEZOGEN = 250, PAKET_GEWAEHLT = 50, WELTEN_MAX = 5000,
       MINDESTENS = 40, FRUEHESTENS = 50, LETZTE_GENAU = 4, ENDE_GENAU = 3, VORSPRUNG_REGEL = GEWICHT / 10 };
static const float TAU = 20, MISCHUNG = .1f;            // wie scharf das bisherige Spiel die Welten gewichtet
static const double ANTEIL_ANSAGE = .70, SOLO_VORSPRUNG = .3;

static void vorbereiten(void) {
    static int fertig;
    if (fertig) return;
    fertig = 1;
    baue_arten();
    baue_spieler();
    baue_welten();
}

// ---------- Die Sicht lesen ----------

typedef struct { int platz, ansage, sorte, seite, stand; } Zug;      // eine gelegte Karte oder eine Ansage

typedef struct {
    int platz, amzug, geber, spielphase, neunen, dulle2, art, allein, hochzeit, klaer;
    int ansage[2], spaet[2], zahl[4], partei;       // partei: die eigene, 1 Re, 2 Kontra, 0 noch offen
    int hand[12], handzahl, gelegt[4][12], gelegtzahl[4], stich[4], stichzahl, gewinner[12], gewinnerzahl;
    Zug zuege[64];
    int zuegezahl, vollstaendig;                    // vollstaendig: die Reihenfolge samt Ansagen ist bekannt
} Sicht;

static int ist(const char *s, int n, const char *wort) { return (int)strlen(wort) == n && !memcmp(s, wort, (size_t)n); }

static int liste_zahlen(const char *name, int *ziel, int max) {
    const char *s = feld(name);
    int n = 0, l;
    for (const char *t; n < max && (t = teil(s, ',', n, &l)); n++) ziel[n] = atoi(t);
    return n;
}

// Kartenliste "kA,hZ,…" bis zum nächsten "/" oder Ende
static int karten(const char *s, int laenge, int *ziel, int max) {
    int n = 0;
    for (int i = 0; i + 2 <= laenge && n < max; i += 3) {
        int k = karte_aus(s + i, 2);
        if (k >= 0) ziel[n++] = k;
    }
    return n;
}

static int seite_aus(const char *s, int n) { return ist(s, n, "re") ? 0 : ist(s, n, "kontra") ? 1 : -1; }

// Ansage Nummer i aus "ansagen": "platz,seite,stand/…"
static int ansage_nr(int i, Zug *z) {
    int l, m;
    const char *a = teil(feld("ansagen"), '/', i, &l);
    if (!a) return 0;
    char eine[32];
    snprintf(eine, sizeof eine, "%.*s", l, a);
    const char *p = teil(eine, ',', 0, &m), *seite = teil(eine, ',', 1, &m);
    if (!p || !seite) return 0;
    z->seite = seite_aus(seite, m);
    const char *stand = teil(eine, ',', 2, &m);
    if (!stand || z->seite < 0) return 0;
    z->platz = atoi(p) & 3;
    z->stand = atoi(stand);
    z->ansage = 1;
    return 1;
}

// Die Züge in ihrer Reihenfolge: aus dem Verlauf, wenn er ganz da ist, sonst aus den gelegten Karten.
static void lies_zuege(Sicht *s, const Art *a) {
    s->vollstaendig = !feld_zahl("vorher", 0);
    int ansagen = 0;
    if (s->vollstaendig) {
        const char *v = feld("verlauf");
        int l;
        for (int i = 0; s->zuegezahl < 64; i++) {
            const char *e = teil(v, ',', i, &l);
            if (!e) break;
            Zug z = { .platz = (e[0] - '0') & 3 };
            if (l == 11 && !memcmp(e + 2, "spiele_", 7)) {
                int k = karte_aus(e + 9, 2);
                if (k < 0 || a->sorte[k] < 0) continue;
                z.sorte = a->sorte[k];
            } else if (l > 7 && !memcmp(e + 2, "sage_", 5)) {
                if (!ansage_nr(ansagen++, &z)) continue;
            } else continue;
            s->zuege[s->zuegezahl++] = z;
        }
        return;
    }
    int vorne = (s->geber + 1) & 3;
    for (int i = 0; i < 12; i++) {
        if (i) vorne = i <= s->gewinnerzahl ? s->gewinner[i - 1] : vorne;
        for (int j = 0; j < 4; j++) {
            int q = (vorne + j) & 3;
            if (i >= s->gelegtzahl[q]) break;
            s->zuege[s->zuegezahl++] = (Zug){ .platz = q, .sorte = a->sorte[s->gelegt[q][i]] };
        }
    }
    Zug z;
    while (s->zuegezahl < 64 && ansage_nr(ansagen++, &z)) s->zuege[s->zuegezahl++] = z;
}

static void lies_sicht(Sicht *s) {
    memset(s, 0, sizeof *s);
    s->platz = feld_zahl("platz", -1);
    s->amzug = feld_zahl("amZug", -1);
    s->geber = feld_zahl("geber", 0) & 3;
    s->neunen = feld_zahl("neunen", 1) != 0;
    s->dulle2 = feld_zahl("dulle2", 0) != 0;
    s->allein = feld_zahl("allein", -1);
    s->hochzeit = feld_zahl("hochzeit", -1);
    s->klaer = feld_zahl("klaer", 0);
    s->spielphase = !strcmp(feld("phase"), "spiel");
    s->art = NORMAL;
    for (int i = 0; i < ARTEN; i++)
        if (!strcmp(feld("trumpf"), TRUMPFNAME[i])) s->art = i;
    liste_zahlen("ansage", s->ansage, 2);
    liste_zahlen("spaet", s->spaet, 2);
    liste_zahlen("zahl", s->zahl, 4);
    s->gewinnerzahl = liste_zahlen("gewinner", s->gewinner, 12);
    for (int i = 0; i < s->gewinnerzahl; i++) s->gewinner[i] &= 3;
    s->handzahl = karten(feld("hand"), (int)strlen(feld("hand")), s->hand, 12);
    s->stichzahl = karten(feld("stich"), (int)strlen(feld("stich")), s->stich, 4);
    for (int p = 0, l; p < 4; p++) {
        const char *t = teil(feld("gelegt"), '/', p, &l);
        if (t) s->gelegtzahl[p] = karten(t, l, s->gelegt[p], 12);
    }
    if (s->platz >= 0 && s->platz < 4) {
        int l;
        const char *t = teil(feld("partei"), ',', s->platz, &l);
        if (t) s->partei = seite_aus(t, l) + 1;
    }
    lies_zuege(s, &ARTEN_TAFEL[s->neunen][s->art]);
}

// ---------- Der Stand ----------

// Karten als Menge in der Ordnung einer Spielart
static uint64_t menge(const Art *a, const int *k, int n) {
    uint64_t h = 0;
    for (int i = 0; i < n; i++)
        if (a->sorte[k[i]] >= 0) h = dazu(h, a->sorte[k[i]]);
    return h;
}

static void spiele_nach(Stand *st, const Zug *z) {
    if (z->ansage) sage_an(st, z->platz, z->seite, z->stand);
    else if (st->nr < st->stiche) lege(st, z->sorte);
}

// Stand vor der ersten Karte; hand = die vier Anfangsblätter in der Ordnung der Spielart
static void anfang(const Sicht *s, const uint64_t hand[4], Stand *st) {
    beginne(st, &ARTEN_TAFEL[s->neunen][s->art], s->neunen, hand, (s->geber + 1) & 3, s->hochzeit, s->allein, s->dulle2);
}

// Eigenes Anfangsblatt: was noch in der Hand ist und was schon liegt
static int anfangsblatt(const Sicht *s, int k[12]) {
    int n = 0;
    for (int i = 0; i < s->handzahl && n < 12; i++) k[n++] = s->hand[i];
    for (int i = 0; i < s->gelegtzahl[s->platz] && n < 12; i++) k[n++] = s->gelegt[s->platz][i];
    return n;
}

static int damen(const int *k, int n) {
    int d = 0;
    for (int i = 0; i < n; i++) d += k[i] == KARTE(0, W_D);
    return d;
}

// Der jetzige Stand, wie ihn dieser Platz kennt: Von den anderen sind nur die gelegten Karten da.
static void jetzt(const Sicht *s, Stand *st) {
    const Art *a = &ARTEN_TAFEL[s->neunen][s->art];
    uint64_t hand[4];
    int eigen[12], n = anfangsblatt(s, eigen), ich = s->platz;
    for (int p = 0; p < 4; p++) hand[p] = menge(a, s->gelegt[p], s->gelegtzahl[p]);
    hand[ich] = menge(a, eigen, n);
    anfang(s, hand, st);
    for (int i = 0; i < s->zuegezahl; i++) spiele_nach(st, &s->zuege[i]);
    if (st->allein < 0 && st->hochzeit < 0) {       // nur was er selbst weiß
        st->re = 0;
        for (int p = 0; p < 4; p++)
            if (st->kd_gelegt[p] || st->zeigt[p] == 1 || (p == ich && damen(eigen, n))) st->re |= 1u << p;
        st->still = st->solo = damen(eigen, n) == 2;
        schaetze_partner(st);
    }
}

// Eine Welt: die Hände der anderen eingesetzt, Parteien neu aus den Kreuz-Damen
static void setze_welt(Stand *w, const uint64_t hand[4], int ich) {
    for (int p = 0; p < 4; p++)
        if (p != ich) w->hand[p] = hand[p];
    parteien_aus_damen(w);
    schaetze_partner(w);
}

// ---------- Wie gut passt eine Welt zum bisherigen Spiel? ----------

static double passt(const Sicht *s, const Stand *welt) {
    uint64_t hand[4];
    int ich = s->platz;
    const Art *a = welt->art;
    for (int p = 0; p < 4; p++)
        hand[p] = p == ich ? 0 : vereinigt(welt->hand[p], menge(a, s->gelegt[p], s->gelegtzahl[p]));
    int eigen[12], n = anfangsblatt(s, eigen);
    hand[ich] = menge(a, eigen, n);
    Stand x;
    anfang(s, hand, &x);
    double log_p = 0;
    for (int i = 0; i < s->zuegezahl; i++) {
        const Zug *z = &s->zuege[i];
        int q = z->platz;
        if (q != ich && z->ansage) {
            if (a->nr == NORMAL && s->hochzeit < 0 && z->stand == 1) {
                double e = hand_augen(a, s->neunen, hand[q], z->seite == 0, ((s->geber + 1) & 3) == q);
                double schwelle = z->seite == 0 ? SCHWELLE_RE : SCHWELLE_KONTRA;
                log_p += log(.05 + .95 / (1 + exp(-(e - schwelle) / 8)));
            }
        } else if (q != ich && x.wer == q && x.nr < x.stiche) {
            uint32_t m = erlaubte(&x);
            if (m & (m - 1)) {
                int sorten[13], anzahl_zuege;
                float note[13], hoechste_note = -1e9f;
                anzahl_zuege = noten(&x, sorten, note);
                for (int j = 0; j < anzahl_zuege; j++)
                    if (note[j] > hoechste_note) hoechste_note = note[j];
                double summe = 0, gelegt = 0;
                for (int j = 0; j < anzahl_zuege; j++) {
                    double g = exp((note[j] - hoechste_note) / TAU);
                    summe += g;
                    if (sorten[j] == z->sorte) gelegt = g;
                }
                log_p += log((1 - MISCHUNG) * gelegt / summe + MISCHUNG / anzahl_zuege);
            }
        }
        spiele_nach(&x, z);
    }
    return log_p;
}

// ---------- Kartenwahl ----------

typedef struct { int n, sorten[13], zahl[13]; int glieder[13][13]; } Wahl;    // gleichwertige Karten zusammen

static void sammle(const Stand *s, Wahl *w) {
    const Art *a = s->art;
    uint32_t dazwischen = (uint32_t)ohne_menge(a->voll, vereinigt(s->gefallen, s->hand[s->wer]));
    for (int i = 0; i < s->n; i++) dazwischen |= BIT(s->stich[i]);
    w->n = 0;
    for (uint32_t m = erlaubte(s); m; ) {
        int c = hoechste(m);
        m &= ~BIT(c);
        if (w->n) {
            int d = w->glieder[w->n - 1][w->zahl[w->n - 1] - 1];
            int besonders = a->nr == NORMAL && (c == a->kb || d == a->kb || c == a->kd || d == a->kd);
            if (a->gruppe[d] == a->gruppe[c] && a->augen[d] == a->augen[c] && !besonders
                && !(dazwischen & ((2u << d) - (1u << c)))) {
                w->glieder[w->n - 1][w->zahl[w->n - 1]++] = c;
                continue;
            }
        }
        w->sorten[w->n] = c;
        w->glieder[w->n][0] = c;
        w->zahl[w->n++] = 1;
    }
}

// Unter gleichwertigen zufällig, sonst verriete die Wahl etwas
static int eine_von(const Wahl *w, int i) { return w->glieder[i][zufall((uint32_t)w->zahl[i])]; }

static float WERT[WELTEN_MAX][13], WELTGEWICHT[WELTEN_MAX];

typedef struct { const Sicht *s; const Stand *st; const Wahl *wahl; int welten; } Suche;

// Jede Kandidatenkarte in dieselbe Welt legen und zu Ende spielen
static void bewerte(Suche *x, const uint64_t hand[4], double gewicht) {
    if (x->welten >= WELTEN_MAX) return;
    int ich = x->s->platz, rest = x->st->stiche - x->st->nr;
    Stand welt = *x->st;
    setze_welt(&welt, hand, ich);
    for (int i = 0; i < x->wahl->n; i++) {
        Stand y = welt;
        lege(&y, x->wahl->sorten[i]);
        int v = rest <= LETZTE_GENAU ? endwert(&y) : spiele_zu_ende(&y, ENDE_GENAU);
        WERT[x->welten][i] = (float)fuer_platz(&y, ich, v);
    }
    WELTGEWICHT[x->welten++] = (float)gewicht;
}

static void mittelwerte(const Suche *x, double *mittel) {
    for (int i = 0; i < x->wahl->n; i++) {
        double summe = 0, g = 0;
        for (int w = 0; w < x->welten; w++) {
            summe += (double)WELTGEWICHT[w] * WERT[w][i];
            g += WELTGEWICHT[w];
        }
        mittel[i] = g ? summe / g : 0;
    }
}

static int beste_von(const double *mittel, int n) {
    int b = 0;
    for (int i = 1; i < n; i++)
        if (mittel[i] > mittel[b]) b = i;
    return b;
}

// Führt die beste Karte vor jeder anderen mit mehr als drei Standardfehlern?
static int entschieden(const Suche *x) {
    double mittel[13];
    mittelwerte(x, mittel);
    int b = beste_von(mittel, x->wahl->n);
    for (int i = 0; i < x->wahl->n; i++) {
        if (i == b) continue;
        double vorsprung = mittel[b] - mittel[i], quadrate = 0, g = 0, g2 = 0;
        for (int w = 0; w < x->welten; w++) {
            double d = WERT[w][b] - WERT[w][i] - vorsprung, gw = WELTGEWICHT[w];
            quadrate += gw * d * d;
            g += gw;
            g2 += gw * gw;
        }
        if (g <= 0 || vorsprung <= 3 * sqrt(quadrate / g * g2 / (g * g))) return 0;
    }
    return 1;
}

typedef struct { int n; uint64_t hand[ALLE_BIS_STARK][4]; } Sammlung;

static void merke_welt(const uint64_t hand[4], void *mit) {
    Sammlung *s = mit;
    if (s->n < ALLE_BIS_STARK) memcpy(s->hand[s->n++], hand, sizeof s->hand[0]);
}

// Alle möglichen Welten, in zufälliger Reihenfolge (falls die Zeit nicht für alle reicht)
static void bewerte_alle(Suche *x, const Zieher *z, int gewichtet) {
    static Sammlung alle;
    static double log_p[ALLE_BIS_STARK];
    alle.n = 0;
    alle_welten(z, merke_welt, &alle);
    double hoch = -1e300;
    for (int i = alle.n - 1; i > 0; i--) {
        int j = (int)zufall((uint32_t)i + 1);
        uint64_t t[4];
        memcpy(t, alle.hand[i], sizeof t);
        memcpy(alle.hand[i], alle.hand[j], sizeof t);
        memcpy(alle.hand[j], t, sizeof t);
    }
    for (int i = 0; i < alle.n; i++) {
        Stand w = *x->st;
        setze_welt(&w, alle.hand[i], x->s->platz);
        log_p[i] = gewichtet ? passt(x->s, &w) : 0;
        if (log_p[i] > hoch) hoch = log_p[i];
    }
    for (int i = 0; i < alle.n; i++) {
        bewerte(x, alle.hand[i], exp(log_p[i] - hoch));
        if (gewichtet && i >= MINDESTENS && zeit_um()) break;
    }
}

// Viele Welten ziehen und nach ihrem Gewicht einige auswählen, die dann gleich zählen
static int ziehe_paket(const Suche *x, const Zieher *z, uint64_t gewaehlt[PAKET_GEWAEHLT][4]) {
    static uint64_t hand[PAKET_GEZOGEN][4];
    static double p[PAKET_GEZOGEN];
    double hoch = -1e300, summe = 0;
    for (int i = 0; i < PAKET_GEZOGEN; i++) {
        Stand w = *x->st;
        ziehe_welt(z, hand[i]);
        hand[i][x->s->platz] = 0;
        setze_welt(&w, hand[i], x->s->platz);
        p[i] = passt(x->s, &w);
        if (p[i] > hoch) hoch = p[i];
    }
    for (int i = 0; i < PAKET_GEZOGEN; i++) summe += p[i] = exp(p[i] - hoch);
    double schritt = summe / PAKET_GEWAEHLT, marke = zufall(1u << 30) / (double)(1u << 30) * schritt, bis = 0;
    for (int i = 0, j = 0; i < PAKET_GEWAEHLT; i++, marke += schritt) {
        while (j < PAKET_GEZOGEN - 1 && bis + p[j] < marke) bis += p[j++];
        memcpy(gewaehlt[i], hand[j], sizeof gewaehlt[i]);
    }
    return PAKET_GEWAEHLT;
}

// Sorte, die gelegt wird
static int waehle_karte(const Sicht *s, const Stand *st, int stark) {
    Wahl wahl;
    sammle(st, &wahl);
    if (wahl.n == 1) return eine_von(&wahl, 0);

    static Zieher z;
    double moeglich = zaehle_welten(&z, st, s->platz, s->zahl);
    if (moeglich <= 0) return regelzug(st);

    Suche x = { .s = s, .st = st, .wahl = &wahl };
    int alle = moeglich <= (stark ? ALLE_BIS_STARK : WELTEN_MITTEL) + .5;
    int fest = feld_zahl("welten", 0);          // nur Tests: genau so viele, ohne Uhr
    if (alle) {
        bewerte_alle(&x, &z, stark);
    } else if (!stark) {
        uint64_t hand[4];
        for (int i = 0; i < WELTEN_MITTEL; i++) {
            ziehe_welt(&z, hand);
            bewerte(&x, hand, 1);
            if (zeit_um()) break;
        }
    } else {
        static uint64_t paket[PAKET_GEWAEHLT][4];
        int soll = fest > 0 && fest < WELTEN_MAX ? fest : WELTEN_MAX, gewichtet = s->vollstaendig && s->zuegezahl >= 2;
        while (x.welten < soll && (fest || !zeit_um())) {
            int n = PAKET_GEWAEHLT;
            if (gewichtet) n = ziehe_paket(&x, &z, paket);
            else for (int i = 0; i < n; i++) ziehe_welt(&z, paket[i]);
            for (int i = 0; i < n && x.welten < soll; i++) {
                bewerte(&x, paket[i], 1);
                if (!fest && i % 4 == 3 && zeit_um()) break;
            }
            if (!fest && x.welten >= FRUEHESTENS && entschieden(&x)) break;
        }
    }

    int zahl_noetig = alle ? (moeglich < MINDESTENS ? (int)moeglich : MINDESTENS) : MINDESTENS;
    if (fest && fest < zahl_noetig) zahl_noetig = fest;
    if (x.welten < zahl_noetig) return regelzug(st);        // zu wenig gerechnet ist schlechter als die Regel

    double mittel[13];
    mittelwerte(&x, mittel);
    int b = beste_von(mittel, wahl.n), regel = regelzug(st);
    for (int i = 0; i < wahl.n; i++)
        for (int j = 0; j < wahl.zahl[i]; j++)
            if (wahl.glieder[i][j] == regel && mittel[b] - mittel[i] <= VORSPRUNG_REGEL) return regel;
    return eine_von(&wahl, b);
}

// ---------- Vorbehalt ----------

// Mittlere Punkte und Gewinnanteil aus Sicht von "ich", alle spielen nach der Faustregel
static double nachspielen(const Sicht *s, const int *eigen, int n, int art, int hochzeit, int allein, int welten, double *anteil) {
    const Art *a = &ARTEN_TAFEL[s->neunen][art];
    int ich = s->platz, je = s->neunen ? 12 : 10, zahl[4] = { je, je, je, je };
    uint64_t hand[4] = { 0 };
    hand[ich] = menge(a, eigen, n);
    Stand start;
    beginne(&start, a, s->neunen, hand, (s->geber + 1) & 3, hochzeit, allein, s->dulle2);
    static Zieher z;
    zaehle_welten(&z, &start, ich, zahl);
    double summe = 0, gewonnen = 0;
    for (int i = 0; i < welten; i++) {
        uint64_t welt[4];
        Stand x = start;
        ziehe_welt(&z, welt);
        setze_welt(&x, welt, ich);
        while (x.nr < x.stiche) lege(&x, regelzug(&x));
        int p = fuer_platz(&x, ich, punkte(&x));
        summe += p;
        gewonnen += p > 0;
    }
    if (anteil) *anteil = gewonnen / welten;
    return summe / welten;
}

// Gleiches Blatt, gleiche Rechnung: So muss sich der Prozess den Gewinnanteil nicht merken.
static void saee_nach_blatt(const Sicht *s, const int *eigen, int n) {
    uint64_t h = 0;
    for (int k = 0; k < 24; k++) {
        int c = 0;
        for (int i = 0; i < n; i++) c += eigen[i] == k;
        h = h * 3 + (uint64_t)c;
    }
    saee(mische_bits(h * 64 + (uint64_t)(s->platz * 16 + s->geber * 4 + s->neunen * 2 + s->dulle2) + 1));
}

typedef struct { int hochzeit, solo; double anteil_gesund, anteil_hochzeit, anteil_solo; } Vorbehalt;

static Vorbehalt pruefe_vorbehalt(const Sicht *s) {
    int eigen[12], n = anfangsblatt(s, eigen);
    Vorbehalt v = { 0 };
    saee_nach_blatt(s, eigen, n);
    double bestes = nachspielen(s, eigen, n, NORMAL, -1, -1, 200, &v.anteil_gesund);
    if (damen(eigen, n) == 2) {
        double e = nachspielen(s, eigen, n, NORMAL, s->platz, -1, 200, &v.anteil_hochzeit);
        if (e > bestes) {
            v.hochzeit = 1;
            bestes = e;
        }
    }
    // Jedes Solo kurz, die besten zwei genauer
    double kurz[ARTEN];
    int erster = -1, zweiter = -1;
    for (int art = SOLO_KREUZ; art < ARTEN; art++) {
        kurz[art] = nachspielen(s, eigen, n, art, -1, s->platz, 33, NULL);
        if (erster < 0 || kurz[art] > kurz[erster]) {
            zweiter = erster;
            erster = art;
        } else if (zweiter < 0 || kurz[art] > kurz[zweiter]) zweiter = art;
    }
    for (int j = 0; j < 2; j++) {
        int art = j ? zweiter : erster;
        if (kurz[art] < bestes - 1.5) continue;
        double anteil, x = nachspielen(s, eigen, n, art, -1, s->platz, 200, &anteil);
        if (x > bestes + SOLO_VORSPRUNG) {
            v.solo = art;
            v.anteil_solo = anteil;
            bestes = x - SOLO_VORSPRUNG;
        }
    }
    return v;
}

// ---------- Ansagen ----------

static int frist(const Sicht *s, int stand) {
    return (s->neunen ? 12 : 10) - stand - (s->hochzeit >= 0 && s->klaer ? s->klaer - 1 : 0);
}

// Wie staende() in doko.js: Bit x = Stand x darf die Partei noch nennen, wenn der Sprecher n Karten hält
static unsigned staende(const Sicht *s, int seite, int n) {
    if (!s->spielphase || (s->hochzeit >= 0 && !s->klaer)) return 0;
    int hat = s->ansage[seite], gegen = s->ansage[!seite];
    if (hat < 5 && !s->spaet[seite] && n >= frist(s, hat + 1)) return 63u & ~((2u << hat) - 1);
    return !hat && gegen && n >= frist(s, gegen) - 1 ? 2u : 0;
}

// Re oder Kontra jetzt? Nur am eigenen Zug, Absagen nie. Gibt die Partei (1 Re, 2 Kontra) oder 0.
static int ansagen(const Sicht *s) {
    int ich = s->platz, seite = s->partei - 1;
    if (seite < 0 || s->ansage[seite] || !(staende(s, seite, s->zahl[ich]) & 2)) return 0;
    int eigen[12], n = anfangsblatt(s, eigen), liegt = s->gelegtzahl[ich];
    int allein = s->allein == ich || (s->allein < 0 && s->hochzeit < 0 && damen(eigen, n) == 2);
    if (allein || s->hochzeit == ich) {
        // Vor der ersten Karte, bei Hochzeit am ersten eigenen Zug nach der Klärung
        if (liegt != (s->hochzeit == ich ? s->klaer : 0)) return 0;
        uint64_t danach = (uint64_t)zufall(~0u) << 32 | zufall(~0u);
        Vorbehalt v = pruefe_vorbehalt(s);
        saee(danach);
        double anteil = s->hochzeit == ich ? v.anteil_hochzeit : s->allein == ich ? v.anteil_solo : v.anteil_gesund;
        if (s->allein == ich && v.solo != s->art) {      // ein anderes Solo, als er selbst gewählt hätte
            saee_nach_blatt(s, eigen, n);
            nachspielen(s, eigen, n, s->art, -1, ich, 200, &anteil);
            saee(danach);
        }
        return anteil >= ANTEIL_ANSAGE ? seite + 1 : 0;
    }
    if (s->allein >= 0 || s->hochzeit >= 0 || liegt) return 0;
    double e = hand_augen(&ARTEN_TAFEL[s->neunen][NORMAL], s->neunen,
                          menge(&ARTEN_TAFEL[s->neunen][NORMAL], eigen, n), seite == 0, ((s->geber + 1) & 3) == ich);
    return e >= (seite == 0 ? SCHWELLE_RE : SCHWELLE_KONTRA) ? seite + 1 : 0;
}

// ---------- Aufträge ----------

#ifdef DOKO_PRUEFEN
#include "doko_pruefung.h"
#endif

static void zug(char *antwort, size_t platz) {
    vorbereiten();
#ifdef DOKO_PRUEFEN
    if (*feld("probe")) {
        pruefe(antwort, platz);
        return;
    }
#endif
    static Sicht s;
    lies_sicht(&s);
    if (s.platz < 0 || s.platz > 3 || s.platz != s.amzug) return;
    if (!strcmp(feld("phase"), "vorbehalt")) {
        Vorbehalt v = pruefe_vorbehalt(&s);
        if (v.solo) snprintf(antwort, platz, "solo %s", TRUMPFNAME[v.solo]);
        else snprintf(antwort, platz, "%s", v.hochzeit ? "hochzeit" : "gesund");
        return;
    }
    if (!s.spielphase || !s.handzahl) return;
    int seite = ansagen(&s);
    if (seite) {
        snprintf(antwort, platz, "sage %s", seite == 1 ? "re" : "kontra");
        return;
    }
    static Stand st;
    jetzt(&s, &st);
    if (st.wer != s.platz || !erlaubte(&st)) return;        // die Sicht passt nicht zusammen
    const char *stufe = feld("stufe");
    Wahl wahl;
    sammle(&st, &wahl);
    int sorte;
    if (!strcmp(stufe, "leicht")) {
        int regel = regelzug(&st);
        sorte = regel;
        for (int i = 0; i < wahl.n; i++)
            for (int j = 0; j < wahl.zahl[i]; j++)
                if (wahl.glieder[i][j] == regel) sorte = eine_von(&wahl, i);
    } else {
        sorte = waehle_karte(&s, &st, strcmp(stufe, "mittel") != 0);
    }
    char k[3];
    karte_text(st.art->karte[sorte], k);
    snprintf(antwort, platz, "spiele %s", k);
}

static void haenge(char *antwort, size_t platz, const char *handlung) {
    size_t n = strlen(antwort);
    snprintf(antwort + n, platz - n, "%s%s", n ? "," : "", handlung);
}

static void regeln(char *antwort, size_t platz) {
    vorbereiten();
    static Sicht s;
    lies_sicht(&s);
    antwort[0] = 0;
    int ich = s.platz;
    if (ich < 0 || ich > 3 || s.amzug < 0) return;
    char t[24], k[3];
    if (!strcmp(feld("phase"), "vorbehalt")) {
        if (ich != s.amzug) return;
        haenge(antwort, platz, "gesund");
        if (damen(s.hand, s.handzahl) == 2) haenge(antwort, platz, "hochzeit");
        static const int SOLI[] = { SOLO_KARO, SOLO_HERZ, SOLO_PIK, SOLO_KREUZ, SOLO_DAMEN, SOLO_BUBEN, FLEISCHLOS };
        for (int i = 0; i < 7; i++) {
            snprintf(t, sizeof t, "solo_%s", TRUMPFNAME[SOLI[i]]);
            haenge(antwort, platz, t);
        }
        return;
    }
    if (ich == s.amzug) {
        const Art *a = &ARTEN_TAFEL[s.neunen][s.art];
        uint32_t hand = (uint32_t)menge(a, s.hand, s.handzahl);
        if (s.stichzahl) {
            uint32_t passend = hand & a->von[a->gruppe[a->sorte[s.stich[0]]]];
            if (passend) hand = passend;
        }
        while (hand) {
            int c = hoechste(hand);
            hand &= ~BIT(c);
            karte_text(a->karte[c], k);
            snprintf(t, sizeof t, "spiele_%s", k);
            haenge(antwort, platz, t);
        }
    }
    if (!s.partei) return;
    unsigned m = staende(&s, s.partei - 1, s.zahl[ich]);
    static const char *const WORT[] = { "", "", "90", "60", "30", "schwarz" };
    for (int x = 1; x <= 5; x++) {
        if (!(m >> x & 1)) continue;
        snprintf(t, sizeof t, "sage_%s", x > 1 ? WORT[x] : s.partei == 1 ? "re" : "kontra");
        haenge(antwort, platz, t);
    }
}

// Feste Lagen: je ein Spiel nach der Faustregel, dann das Endspiel ab fünf Stichen ausrechnen
static void messen(void) {
    vorbereiten();
    const Art *a = &ARTEN_TAFEL[1][NORMAL];
    double ende = jetzt_ms() + 2000;
    while (jetzt_ms() < ende) {
        int blatt[48];
        for (int i = 0; i < 48; i++) blatt[i] = i / 2;
        for (int i = 47; i > 0; i--) {
            int j = (int)zufall((uint32_t)i + 1), t = blatt[i];
            blatt[i] = blatt[j];
            blatt[j] = t;
        }
        uint64_t hand[4];
        for (int p = 0; p < 4; p++) hand[p] = menge(a, blatt + 12 * p, 12);
        Stand s;
        beginne(&s, a, 1, hand, 0, -1, -1, 0);
        spiele_zu_ende(&s, 5);
    }
}

const Spiel DOKO = { "doko", zug, regeln, messen };
