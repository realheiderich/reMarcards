// Computergegner für Offiziersskat, siehe spiele/offizier.md, Abschnitt 8.
// Verdeckte Karten werden gleichverteilt neu gemischt, jede Verteilung wird durchgerechnet.
#include "gegner.h"
#include <math.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

typedef uint32_t u32;

enum { FAUSTSTICHE = 5 };           // so weit spielen beide nach Faustregel, danach wird genau gerechnet
enum { MITTEL = 4, MINDESTENS = 37, HOECHSTENS = 1000 };    // Verteilungen
enum { ANSAGE_WELTEN = 40, ANSAGE_MS = 1500 };

#ifndef TABELLE_BITS
#define TABELLE_BITS 16             // die Tests rechnen auch mit winziger Tabelle
#endif

// ---------- Karten als Bits ----------
// Je Spielart so nummeriert, dass in einer Gruppe die höhere Nummer die stärkere Karte ist:
// Farben in Siebenerblöcken (7 8 9 D K 10 A), die Trumpffarbe auf 21–27, die Buben auf 28–31 (o h p k).

static const char FARBEN[] = "kpho", RAENGE[] = "789DKZA";
static const int AUGEN_RANG[] = { 0, 0, 0, 3, 4, 10, 11 };

static char spielart;               // k p h o, g = Grand
static u32 truempfe;
static int augen_von[32];
static char name_von[32][3];
static int nummer[4][8];            // [Farbe][Rang 0–6, 7 = Bube]

static void waehle_spielart(char t) {
    spielart = t;
    truempfe = t == 'g' ? 0xF0000000u : 0xFFE00000u;
    int block = 0;
    for (int f = 0; f < 4; f++) {
        int start = FARBEN[f] == t ? 21 : 7 * block++;
        for (int r = 0; r < 7; r++) {
            int c = start + r;
            nummer[f][r] = c;
            augen_von[c] = AUGEN_RANG[r];
            snprintf(name_von[c], 3, "%c%c", FARBEN[f], RAENGE[r]);
        }
        int b = 31 - f;
        nummer[f][7] = b;
        augen_von[b] = 2;
        snprintf(name_von[b], 3, "%cB", FARBEN[f]);
    }
}

// Spielartunabhängige Kennung 0–31 (Farbe * 8 + Rang); -1: keine Karte
static int lies_karte(const char *s, int n) {
    if (!s || n != 2) return -1;
    const char *f = memchr(FARBEN, s[0], 4), *r = memchr(RAENGE, s[1], 7);
    if (!f || (!r && s[1] != 'B')) return -1;
    return (int)(f - FARBEN) * 8 + (r ? (int)(r - RAENGE) : 7);
}

static int in_bits(int kennung) {
    return nummer[kennung / 8][kennung % 8];
}

#define BIT(c) (1u << (c))

static int unterste(u32 m) { return __builtin_ctz(m); }
static int oberste(u32 m) { return 31 - __builtin_clz(m); }

static u32 gruppe(int c) {
    return truempfe & BIT(c) ? truempfe : 0x7Fu << (c / 7 * 7);
}

static int schlaegt(int neu, int alt) {
    return gruppe(alt) & BIT(neu) ? neu > alt : (truempfe & BIT(neu)) != 0;
}

static u32 darf(u32 offen, int erste) {
    if (erste < 0) return offen;
    u32 passend = offen & gruppe(erste);
    return passend ? passend : offen;
}

static int summe(u32 m) {
    int s = 0;
    for (; m; m &= m - 1) s += augen_von[unterste(m)];
    return s;
}

// ---------- Eine angenommene Verteilung ----------

static signed char unter[32];       // verdeckte Karte unter der offenen Karte, -1 = keine

static u32 darunter(u32 offen) {
    u32 v = 0;
    for (; offen; offen &= offen - 1) {
        int u = unter[unterste(offen)];
        if (u >= 0) v |= BIT(u);
    }
    return v;
}

// Spielt den Stich aus c (von "wer") und d. Schreibt die neue Auslage nach nach[] und gibt den Gewinner zurück.
static int stich(const u32 *o, int wer, int c, int d, u32 *nach) {
    nach[wer] = o[wer] & ~BIT(c);
    nach[1 - wer] = o[1 - wer] & ~BIT(d);
    if (unter[c] >= 0) nach[wer] |= BIT(unter[c]);
    if (unter[d] >= 0) nach[1 - wer] |= BIT(unter[d]);
    return schlaegt(d, c) ? 1 - wer : wer;
}

// ---------- Löser: künftige Augen von Platz 0 ----------

typedef struct { u32 a, b, salz; unsigned char lo, hi, beste, info; } Eintrag;
static Eintrag tabelle[(size_t)4 << TABELLE_BITS];
static u32 salz;                    // zählt je Verteilung hoch: alte Einträge gelten nicht mehr

static int suche(const u32 *o, int wer, int al, int be, int rest);

// c liegt, der andere antwortet so, wie es für ihn am besten ist.
static int antwort(const u32 *o, int wer, int c, int al, int be, int rest) {
    int q = 1 - wer, max = q == 0, beste = max ? -1 : 999;
    int z[16], w[16], n = 0;
    for (u32 a = darf(o[q], c); a; a &= ~BIT(z[n - 1])) {
        int d = oberste(a);
        w[n] = schlaegt(d, c) ? 200 + 4 * (augen_von[c] + augen_von[d]) - (truempfe & BIT(d) ? 6 + d % 7 : 0) : 100 - 4 * augen_von[d];
        z[n++] = d;
    }
    for (int i = 0; i < n; i++) {
        int b = i;
        for (int j = i + 1; j < n; j++) if (w[j] > w[b]) b = j;
        int d = z[b];
        z[b] = z[i];
        w[b] = w[i];
        knoten++;
        u32 nach[2];
        int s = stich(o, wer, c, d, nach), punkte = augen_von[c] + augen_von[d], fuer0 = s == 0 ? punkte : 0;
        int v = fuer0 + suche(nach, s, al - fuer0, be - fuer0, rest - punkte);
        if (max) {
            if (v > beste) beste = v;
            if (beste > al) al = beste;
        } else {
            if (v < beste) beste = v;
            if (beste < be) be = beste;
        }
        if (al >= be) break;
    }
    return beste;
}

// Augen der Trümpfe, die höher sind als jeder des Gegners: die sind nicht zu verlieren.
static int sicher(u32 meine, u32 seine) {
    u32 t = seine & truempfe, m = meine & truempfe;
    if (t) m &= ~((BIT(oberste(t)) << 1) - 1);
    return summe(m);
}

// Stichanfang. rest = Augen, die noch im Spiel sind.
static int suche(const u32 *o, int wer, int al, int be, int rest) {
    if (!(o[0] | o[1])) return 0;
    if (al >= rest) return rest;
    if (be <= 0 || rest == 0) return 0;
    knoten++;
    u32 g0 = o[0] | darunter(o[0]), g1 = o[1] | darunter(o[1]);
    int hat0 = sicher(g0, g1), hat1 = sicher(g1, g0);
    if (hat0 >= be) return hat0;
    if (rest - hat1 <= al) return rest - hat1;

    int karten = __builtin_popcount(g0), info = karten << 1 | wer;
    uint64_t x = (o[0] ^ ((uint64_t)o[1] << 32)) * 0x9E3779B97F4A7C15u;
    x = (x ^ x >> 29 ^ salz ^ ((uint64_t)wer << 40)) * 0xBF58476D1CE4E5B9u;
    x ^= x >> 32;
    Eintrag *platz = &tabelle[(x & (((uint64_t)1 << TABELLE_BITS) - 1)) * 4];
    int al0 = al, be0 = be, tipp = -1;
    for (int i = 0; i < 4; i++) {
        const Eintrag *e = &platz[i];
        if (e->a != o[0] || e->b != o[1] || e->salz != salz || e->info != info) continue;
        if (e->lo >= be) return e->lo;
        if (e->hi <= al) return e->hi;
        if (e->lo == e->hi) return e->lo;
        if (e->lo > al) al = e->lo;
        if (e->hi < be) be = e->hi;
        tipp = e->beste;
        break;
    }

    int p = wer, q = 1 - wer, z[16], w[16], n = 0;
    u32 alle = g0 | g1;
    for (u32 m = o[p]; m; m &= ~BIT(oberste(m))) {
        int c = oberste(m);
        if (unter[c] < 0) {     // gleichwertig mit der nächsthöheren eigenen Karte: nur eine prüfen
            u32 hoeher = alle & gruppe(c) & ~(BIT(c) | (BIT(c) - 1));
            if (hoeher) {
                int d = unterste(hoeher);
                if (o[p] >> d & 1 && unter[d] < 0 && augen_von[c] == augen_von[d]) continue;
            }
        }
        u32 a = darf(o[q], c), g = gruppe(c);
        int kann = a & g ? (a & g & ~(BIT(c) | (BIT(c) - 1))) != 0 : (a & truempfe) != 0;
        w[n] = c == tipp ? 9999 : kann ? 50 - 3 * augen_von[c] - (g == truempfe ? 5 : 0) : 100 + augen_von[c] + (g == truempfe ? 10 : 0);
        z[n++] = c;
    }
    int max = p == 0, beste = max ? -1 : 999, karte = z[0];
    for (int i = 0; i < n; i++) {
        int b = i;
        for (int j = i + 1; j < n; j++) if (w[j] > w[b]) b = j;
        int c = z[b];
        z[b] = z[i];
        w[b] = w[i];
        int v = antwort(o, p, c, al, be, rest);
        if (max) {
            if (v > beste) { beste = v; karte = c; }
            if (beste > al) al = beste;
        } else {
            if (v < beste) { beste = v; karte = c; }
            if (beste < be) be = beste;
        }
        if (al >= be) break;
    }

    // Der Eintrag kann inzwischen verdrängt sein: neu suchen.
    Eintrag *e = NULL;
    for (int i = 0; i < 4; i++)
        if (platz[i].a == o[0] && platz[i].b == o[1] && platz[i].salz == salz && platz[i].info == info) e = &platz[i];
    if (!e) {
        e = platz;
        for (int i = 1; i < 4; i++)
            if (platz[i].salz != salz || (e->salz == salz && platz[i].info < e->info)) e = &platz[i];
        *e = (Eintrag){ o[0], o[1], salz, 0, 120, 0, (unsigned char)info };
    }
    if (beste <= al0) {
        if (beste < e->hi) e->hi = (unsigned char)beste;
    } else if (beste >= be0) {
        if (beste > e->lo) e->lo = (unsigned char)beste;
    } else {
        e->lo = e->hi = (unsigned char)beste;
    }
    e->beste = (unsigned char)karte;
    return beste;
}

// ---------- Faustregel ----------

static int regel(const u32 *o, int p, int liegt) {
    u32 gegner = o[1 - p];
    int beste = -1;
    double wert = 0;
    for (u32 m = darf(o[p], liegt); m; m &= m - 1) {
        int c = unterste(m), trumpf = (truempfe & BIT(c)) != 0;
        double s;
        if (liegt < 0) {
            u32 a = darf(gegner, c), g = gruppe(c);
            int kann = a & g ? (a & g & ~(BIT(c) | (BIT(c) - 1))) != 0 : (a & truempfe) != 0;
            s = kann ? -augen_von[c] - (trumpf ? 2 : 0) : 4 + augen_von[c] * .8 - (trumpf ? 2 : 0);
        } else if (schlaegt(c, liegt)) {
            s = augen_von[c] * (trumpf ? .2 : .8) + augen_von[liegt] + 2 - (trumpf ? 4 : 0);
        } else {
            s = -augen_von[c] - augen_von[liegt] * .5 - (trumpf ? 2 : 0);
        }
        s += zufall(1000) * .0005;
        if (beste < 0 || s > wert) {
            wert = s;
            beste = c;
        }
    }
    return beste;
}

// ---------- Lage aus dem Auftrag ----------

enum { TRUMPF_PHASE, SPIEL_PHASE };

static struct {
    int phase, platz, amZug, geber;
    int oben[2][8], unten[2][8];    // Kennungen; oben -1 = leer; unten: 1 = verdeckte Karte
    int liegt;                      // ausgespielte Karte im laufenden Stich oder -1
    int augen0, stiche;
    int unbekannt[32], unbekannt_n;
} L;

static const char *reihe(const char *s, char trenner, int i, int j, char *puffer, int platz) {
    int n = 0;
    const char *r = teil(s, trenner, i, &n);
    if (!r || n >= platz) return "";
    memcpy(puffer, r, (size_t)n);
    puffer[n] = 0;
    int m = 0;
    const char *k = teil(puffer, ',', j, &m);
    static char wort[8];
    if (!k || m >= (int)sizeof wort) return "";
    memcpy(wort, k, (size_t)m);
    wort[m] = 0;
    return wort;
}

static int lies_lage(void) {
    const char *phase = feld("phase");
    if (strcmp(phase, "trumpf") && strcmp(phase, "spiel")) return 0;
    L.phase = strcmp(phase, "trumpf") ? SPIEL_PHASE : TRUMPF_PHASE;
    L.platz = feld_zahl("platz", -1);
    L.amZug = feld_zahl("amZug", -1);
    L.geber = feld_zahl("geber", 0) == 1;
    if (L.amZug < 0 || L.amZug > 1) return 0;
    char puffer[64];
    u32 gesehen = 0;                // Bits sind hier Kennungen
    for (int q = 0; q < 2; q++) {
        for (int i = 0; i < 8; i++) {
            const char *k = reihe(feld("oben"), '/', q, i, puffer, sizeof puffer);
            L.oben[q][i] = lies_karte(k, (int)strlen(k));
            if (L.oben[q][i] >= 0) gesehen |= BIT(L.oben[q][i]);
            L.unten[q][i] = !strcmp(reihe(feld("unten"), '/', q, i, puffer, sizeof puffer), "x");
        }
        for (int i = 0; i < 16; i++) {
            const char *k = reihe(feld("gelegt"), '/', q, i, puffer, sizeof puffer);
            int c = lies_karte(k, (int)strlen(k));
            if (c >= 0) gesehen |= BIT(c);
        }
    }
    int n = 0;
    const char *s = teil(feld("stich"), ',', 0, &n);
    L.liegt = lies_karte(s, n);
    if (L.liegt >= 0) gesehen |= BIT(L.liegt);
    s = teil(feld("augen"), ',', 0, &n);
    L.augen0 = s ? atoi(s) : 0;
    L.stiche = teile(feld("gewinner"), ',');
    L.unbekannt_n = 0;
    for (int c = 0; c < 32; c++) if (!(gesehen >> c & 1)) L.unbekannt[L.unbekannt_n++] = c;
    return 1;
}

static char trumpf_feld(void) {
    char t = feld("trumpf")[0];
    return t && strchr("kphog", t) ? t : 'k';
}

// Verteilt die unbekannten Karten (in "karten") auf die verdeckten und die noch nicht gegebenen Plätze.
static void baue_welt(const int *karten, int n, u32 *o) {
    int naechste = 0;
    memset(unter, -1, sizeof unter);
    o[0] = o[1] = 0;
    int offen[2][8];
    for (int q = 0; q < 2; q++)
        for (int i = 0; i < 8; i++) {
            offen[q][i] = L.oben[q][i] >= 0 ? in_bits(L.oben[q][i]) : -1;
            if (L.phase == TRUMPF_PHASE && offen[q][i] < 0 && naechste < n) offen[q][i] = in_bits(karten[naechste++]);
            if (offen[q][i] >= 0) o[q] |= BIT(offen[q][i]);
        }
    for (int q = 0; q < 2; q++)
        for (int i = 0; i < 8; i++) {
            int verdeckt = L.unten[q][i] || L.phase == TRUMPF_PHASE;
            if (!verdeckt || naechste >= n) continue;
            int k = in_bits(karten[naechste++]);
            if (offen[q][i] >= 0) unter[offen[q][i]] = (signed char)k;
            // Unter der gerade gespielten Karte liegt noch die verdeckte.
            else if (L.liegt >= 0 && q != L.amZug) unter[in_bits(L.liegt)] = (signed char)k;
            else o[q] |= BIT(k);
        }
}

// ---------- Bewerten ----------

// Erreicht Platz 0 am Ende "ziel" Augen? o = Stichanfang, augen0 = bisherige.
static int erreicht(const u32 *o, int wer, int augen0, int rest, int ziel) {
    int noetig = ziel - augen0;
    if (noetig <= 0) return 1;
    return suche(o, wer, noetig - 1, noetig, rest) >= noetig;
}

// Nach der Karte c von "p" (liegt = ausgespielte Karte oder -1): Ausgang aus Sicht von Platz 0.
// *haupt: 2 gewonnen, 1 unentschieden, 0 verloren. *neben: eine Stufe je Schwelle 31 und 90 (3 Punkte).
static void bewerte(const u32 *start, int p, int c, int liegt, int *haupt, int *neben) {
    u32 o[2] = { start[0], start[1] }, nach[2];
    int augen0 = L.augen0, stiche = L.stiche, wer, offene = -1, fuehrt = 0;
    if (liegt >= 0) {
        wer = stich(o, 1 - p, liegt, c, nach);
        if (wer == 0) augen0 += augen_von[c] + augen_von[liegt];
        o[0] = nach[0];
        o[1] = nach[1];
        stiche++;
    } else if (stiche < FAUSTSTICHE) {
        o[p] &= ~BIT(c);                        // der andere sieht die Karte, nicht, was darunter liegt
        int d = regel(o, 1 - p, c);
        o[p] |= BIT(c);
        wer = stich(o, p, c, d, nach);
        if (wer == 0) augen0 += augen_von[c] + augen_von[d];
        o[0] = nach[0];
        o[1] = nach[1];
        stiche++;
    } else {
        offene = c;
        wer = p;
        fuehrt = 1;
    }
    while (!fuehrt && stiche < FAUSTSTICHE && (o[0] | o[1])) {
        int a = regel(o, wer, -1);
        o[wer] &= ~BIT(a);
        int b = regel(o, 1 - wer, a);
        o[wer] |= BIT(a);
        int s = stich(o, wer, a, b, nach);
        if (s == 0) augen0 += augen_von[a] + augen_von[b];
        o[0] = nach[0];
        o[1] = nach[1];
        wer = s;
        stiche++;
    }
    int rest = summe(o[0] | o[1] | darunter(o[0]) | darunter(o[1]));
    #define AB(ziel) (!fuehrt ? erreicht(o, wer, augen0, rest, ziel) : (ziel) - augen0 <= 0 ? 1 \
        : antwort(o, wer, offene, (ziel) - augen0 - 1, (ziel) - augen0, rest) >= (ziel) - augen0)
    if (!AB(60)) {
        *haupt = 0;
        *neben = AB(31);
    } else if (!AB(61)) {
        *haupt = 1;
        *neben = 1;
    } else {
        *haupt = 2;
        *neben = 1 + AB(90);
    }
    #undef AB
}

static void mische(int *k, int n) {
    for (int i = n - 1; i > 0; i--) {
        int j = (int)zufall((uint32_t)i + 1), t = k[i];
        k[i] = k[j];
        k[j] = t;
    }
}

// ---------- Ansage ----------

static char waehle_trumpf(void) {
    static const char ARTEN[] = "kphog";
    double haupt[5] = { 0 }, neben[5] = { 0 };
    int p = L.amZug, karten[32];
    double ende = jetzt_ms() + ANSAGE_MS;
    if (frist_ms > ende) frist_ms = ende;
    for (int w = 0; w < ANSAGE_WELTEN; w++) {
        if (w > 0 && zeit_um()) break;
        memcpy(karten, L.unbekannt, sizeof karten);
        mische(karten, L.unbekannt_n);
        for (int t = 0; t < 5; t++) {
            waehle_spielart(ARTEN[t]);
            u32 o[2];
            baue_welt(karten, L.unbekannt_n, o);
            salz++;
            // Erste Karte nach Faustregel, wie im Spiel bis Stich 5.
            int h, n;
            bewerte(o, p, regel(o, p, -1), -1, &h, &n);
            haupt[t] += p ? 2 - h : h;
            neben[t] += p ? 2 - n : n;
        }
    }
    int beste = 0;
    for (int t = 1; t < 5; t++)
        if (haupt[t] > haupt[beste] || (haupt[t] == haupt[beste] && neben[t] > neben[beste])) beste = t;
    return ARTEN[beste];
}

// ---------- Kartenwahl ----------

static int waehle_karte(void) {
    int p = L.amZug;
    waehle_spielart(trumpf_feld());
    int liegt = L.liegt >= 0 ? in_bits(L.liegt) : -1;
    u32 offen[2] = { 0, 0 };
    for (int q = 0; q < 2; q++)
        for (int i = 0; i < 8; i++) if (L.oben[q][i] >= 0) offen[q] |= BIT(in_bits(L.oben[q][i]));
    if (!offen[p]) return -1;
    u32 m = darf(offen[p], liegt);
    if (!(m & (m - 1))) return unterste(m);

    memset(unter, -1, sizeof unter);
    const char *stufe = feld("stufe");
    if (!strcmp(stufe, "leicht")) return regel(offen, p, liegt);

    int verdeckt = 0;
    for (int q = 0; q < 2; q++)
        for (int i = 0; i < 8; i++) verdeckt += L.unten[q][i];
    int karten_n = 0, karte[16];
    for (u32 x = m; x; x &= x - 1) karte[karten_n++] = unterste(x);

    static signed char note[16][HOECHSTENS];
    double haupt[16] = { 0 }, neben[16] = { 0 };
    int ist_mittel = !strcmp(stufe, "mittel");
    int hoechstens = !verdeckt ? 1 : ist_mittel ? MITTEL : HOECHSTENS;
    int w = 0, k[32];
    for (; w < hoechstens; w++) {
        if (w > 0 && !ist_mittel && zeit_um() && (w >= MINDESTENS || jetzt_ms() > frist_ms + 500 || jetzt_ms() < frist_ms)) break;
        memcpy(k, L.unbekannt, sizeof k);
        mische(k, L.unbekannt_n);
        u32 o[2];
        baue_welt(k, L.unbekannt_n, o);
        salz++;
        for (int i = 0; i < karten_n; i++) {
            int h, n;
            bewerte(o, p, karte[i], liegt, &h, &n);
            if (p) { h = 2 - h; n = 2 - n; }
            haupt[i] += h;
            neben[i] += n;
            note[i][w] = (signed char)h;
        }
        // Aufhören, wenn eine Karte um mehr als drei Standardfehler führt.
        if (w + 1 >= 20) {
            int b = 0, klar = 1;
            for (int i = 1; i < karten_n; i++) if (haupt[i] > haupt[b]) b = i;
            for (int i = 0; i < karten_n && klar; i++) {
                if (i == b) continue;
                double s = 0, q = 0;
                for (int j = 0; j <= w; j++) {
                    double d = note[b][j] - note[i][j];
                    s += d;
                    q += d * d;
                }
                double mittel = s / (w + 1), streuung = q / (w + 1) - mittel * mittel;
                klar = mittel > 0 && mittel > 3 * sqrt(streuung / (w + 1));
            }
            if (klar) break;
        }
    }

    // Gleich gute Karten: erst die Schwelle 90, dann kein Trumpf, bei eigenem Stich viele Augen, sonst wenige.
    int beste = 0;
    double wert = 0;
    for (int i = 0; i < karten_n; i++) {
        int c = karte[i], sticht = liegt >= 0 && schlaegt(c, liegt);
        double s = haupt[i] * 1e8 + neben[i] * 1e4 - (truempfe & BIT(c) ? 100 : 0)
            + (sticht ? augen_von[c] : -augen_von[c]) + zufall(1000) * .0005;
        if (i == 0 || s > wert) {
            wert = s;
            beste = i;
        }
    }
    return karte[beste];
}

// ---------- Schnittstelle ----------

static void zug(char *aus, size_t platz) {
    if (!lies_lage()) return;
    if (L.phase == TRUMPF_PHASE) {
        waehle_spielart('k');
        snprintf(aus, platz, "trumpf %c", waehle_trumpf());
        return;
    }
    int c = waehle_karte();
    if (c >= 0) snprintf(aus, platz, "spiele %s", name_von[c]);
}

static void regeln(char *aus, size_t platz) {
    if (!lies_lage() || L.platz != L.amZug) return;
    if (L.phase == TRUMPF_PHASE) {
        snprintf(aus, platz, "trumpf_k,trumpf_p,trumpf_h,trumpf_o,trumpf_g");
        return;
    }
    waehle_spielart(trumpf_feld());
    u32 offen = 0;
    for (int i = 0; i < 8; i++) if (L.oben[L.platz][i] >= 0) offen |= BIT(in_bits(L.oben[L.platz][i]));
    size_t n = 0;
    for (u32 m = darf(offen, L.liegt >= 0 ? in_bits(L.liegt) : -1); m && n + 12 < platz; m &= m - 1)
        n += (size_t)snprintf(aus + n, platz - n, "%sspiele_%s", n ? "," : "", name_von[unterste(m)]);
}

// Feste Lagen: je 11 Karten offen und verdeckt gemischt, genau gerechnet.
static void messen(void) {
    waehle_spielart('h');
    int k[32];
    for (int welt = 0; welt < 1000 && !zeit_um(); welt++) {
        for (int i = 0; i < 32; i++) k[i] = i;
        mische(k, 32);
        u32 o[2] = { 0, 0 };
        memset(unter, -1, sizeof unter);
        for (int q = 0; q < 2; q++)
            for (int i = 0; i < 8; i++) {
                int c = k[q * 8 + i];
                o[q] |= BIT(c);
                if (i < 3) unter[c] = (signed char)k[16 + q * 3 + i];
            }
        salz++;
        int rest = summe(o[0] | o[1] | darunter(o[0]) | darunter(o[1]));
        suche(o, welt & 1, rest / 2, rest / 2 + 1, rest);
    }
}

const Spiel OFFIZIER = { "offizier", zug, regeln, messen };
