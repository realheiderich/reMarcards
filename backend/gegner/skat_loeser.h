// Stichspiel mit offenen Karten: Der Alleinspieler holt möglichst viele Augen, die Gegner möglichst wenige.
// Nur von skat.c eingebunden.
//
// Ein Blatt ist eine Bitmaske, je höher das Bit, desto stärker die Karte in ihrer Gruppe:
//   Farbspiel und Grand: viermal 7,8,9,D,K,10,A (Bits 0-27), dann die Buben Karo bis Kreuz (28-31).
//     Beim Farbspiel sind die Bits 21-27 die Trumpffarbe.
//   Null: vier Farben zu je 7,8,9,10,B,D,K,A. Der Wert ist 1, sobald der Alleinspieler einen Stich hat.
#ifndef SKAT_LOESER_H
#define SKAT_LOESER_H
#include "gegner.h"
#include <string.h>

enum { FARBE, GRAND, NULLSPIEL };
enum { TABELLE_LOG = 18 };

#define BIT(c) (1u << (c))
#define ANZAHL(m) __builtin_popcount(m)
#define TIEFSTE(m) __builtin_ctz(m)
#define HOECHSTE(m) (31 - __builtin_clz(m))

static const unsigned char AUGEN_FARBE[32] = { 0,0,0,3,4,10,11, 0,0,0,3,4,10,11, 0,0,0,3,4,10,11, 0,0,0,3,4,10,11, 2,2,2,2 };
static unsigned char AUGEN[3][32];
static uint32_t GRUPPE[3][32];                                      // alle Karten, die zur Karte gehören
static const uint32_t TRUMPF[3] = { 0xFFE00000u, 0xF0000000u, 0 };
static unsigned char KN[8][8], KNZ[8][3], KB[16][16], KBZ[16][4];  // 7/8/9 und Buben ohne Lücken zusammenschieben

typedef struct { uint32_t h[3]; unsigned char lo, hi, best, info; } Eintrag;   // info: Stiche<<4 | Art<<2 | Ausspieler
static Eintrag tabelle[1 << TABELLE_LOG];
static uint32_t tabelle_maske = (1 << (TABELLE_LOG - 2)) - 1;

static int ART, SOLO;
static uint64_t deckel;         // Knotenstand, ab dem abgebrochen wird
static int abbruch;             // Deckel oder Zeit: alles Gerechnete ist dann wertlos
static int ohne_uhr;            // beim Prüfen: die nächste Zeile darf schon warten

static void loeser_init(void) {
    static int fertig;
    if (fertig) return;
    fertig = 1;
    for (int c = 0; c < 32; c++) {
        AUGEN[FARBE][c] = AUGEN[GRAND][c] = AUGEN_FARBE[c];
        uint32_t m = c < 28 ? 0x7Fu << (7 * (c / 7)) : 0xF0000000u;
        GRUPPE[GRAND][c] = m;
        GRUPPE[FARBE][c] = c >= 21 ? 0xFFE00000u : m;
        GRUPPE[NULLSPIEL][c] = 0xFFu << (c / 8 * 8);
    }
    for (int u = 0; u < 8; u++) for (int h = 0; h < 8; h++) {
        int k = 0, r = 0;
        for (int i = 0; i < 3; i++) if (u >> i & 1) {
            if (h >> i & 1) r |= 1 << k;
            KNZ[u][k++] = (unsigned char)i;
        }
        KN[u][h] = (unsigned char)r;
    }
    for (int u = 0; u < 16; u++) for (int h = 0; h < 16; h++) {
        int k = 3, r = 0;
        for (int i = 3; i >= 0; i--) if (u >> i & 1) {
            if (h >> i & 1) r |= 1 << k;
            KBZ[u][k--] = (unsigned char)i;
        }
        KB[u][h] = (unsigned char)r;
    }
}

// Zum Prüfen lässt sich die Tabelle winzig machen; der Inhalt wird dabei verworfen.
static void tabelle_groesse(int log2) {
    static int jetzt = TABELLE_LOG;
    if (log2 < 3 || log2 > TABELLE_LOG) log2 = TABELLE_LOG;
    if (log2 == jetzt) return;
    jetzt = log2;
    tabelle_maske = (1u << (log2 - 2)) - 1;
    memset(tabelle, 0, sizeof tabelle);
}

static int zaehle(void) {
    if ((++knoten & 1023) == 0 && !ohne_uhr && zeit_um()) abbruch = 1;
    if (knoten >= deckel) abbruch = 1;
    return abbruch;
}

// Gleiche Lagen mit anderen 7/8/9 oder Buben teilen sich einen Tabelleneintrag.
static uint32_t kanon(uint32_t u, uint32_t h) {
    uint32_t r = h & 0x0F1E3C78u;
    for (int s = 0; s < 28; s += 7) r |= (uint32_t)KN[u >> s & 7][h >> s & 7] << s;
    return r | (uint32_t)KB[u >> 28][h >> 28] << 28;
}

static int kanon_zurueck(uint32_t u, int b) {
    if (b >= 28) return 28 + KBZ[u >> 28][b - 28];
    int f = b / 7, r = b % 7;
    return r < 3 ? f * 7 + KNZ[u >> (f * 7) & 7][r] : b;
}

static int augen(uint32_t m) {
    if (ART == NULLSPIEL) return 0;
    return 2 * ANZAHL(m & 0xF0000000u) + 3 * ANZAHL(m & 0x01020408u) + 4 * ANZAHL(m & 0x02040810u)
        + 10 * ANZAHL(m & 0x04081020u) + 11 * ANZAHL(m & 0x08102040u);
}

static int sticht(int neu, int alt) {
    if (GRUPPE[ART][alt] >> neu & 1) return neu > alt;
    return TRUMPF[ART] >> neu & 1;
}

// Erlaubte Karten; von gleichwertigen Nachbarn nur eine.
static int zuege(const uint32_t *h, int wer, uint32_t led, uint32_t tisch, int *z) {
    uint32_t m = h[wer], alle = h[0] | h[1] | h[2] | tisch;
    if (led && (m & led)) m &= led;
    int n = 0;
    while (m) {
        int c = HOECHSTE(m);
        m &= ~BIT(c);
        uint32_t hoeher = alle & GRUPPE[ART][c] & ~(BIT(c) | (BIT(c) - 1));
        if (hoeher) {
            int d = TIEFSTE(hoeher);
            if ((h[wer] >> d & 1) && AUGEN[ART][d] == AUGEN[ART][c]) continue;
        }
        z[n++] = c;
    }
    return n;
}

// Liegt zwischen c und d keine fremde Karte, unterscheiden sich ihre Werte höchstens um den Augenunterschied.
static int benachbart(uint32_t fremd, int c, int d) {
    uint32_t g = GRUPPE[ART][c];
    if (!(g >> d & 1)) return 0;
    int a = c < d ? c : d, b = c < d ? d : c;
    return !(fremd & g & (BIT(b) - 1) & ~(BIT(a) | (BIT(a) - 1)));
}

// Überspringt Zug i, wenn ein benachbarter schon zeigt, dass er nichts mehr ändern kann.
static int ueberfluessig(int i, const int *z, int *wert, uint32_t fremd, int max, int alpha, int beta, int *best) {
    if (ART == NULLSPIEL) return 0;
    int c = z[i];
    for (int j = 0; j < i; j++) {
        if (!benachbart(fremd, c, z[j])) continue;
        int d = AUGEN[ART][c] - AUGEN[ART][z[j]];
        if (d < 0) d = -d;
        if (max ? wert[j] + d > alpha : wert[j] - d < beta) continue;
        int q = max ? wert[j] + d : wert[j] - d;
        if (max ? q > *best : q < *best) *best = q;
        wert[i] = q;
        return 1;
    }
    return 0;
}

static void naechstbester(int *z, int *w, int i, int n) {
    int b = i;
    for (int j = i + 1; j < n; j++) if (w[j] > w[b]) b = j;
    int t = z[i]; z[i] = z[b]; z[b] = t;
    t = w[i]; w[i] = w[b]; w[b] = t;
}

static int stich_anfang(uint32_t *h, int wer, int alpha, int beta, int rest);

// Im laufenden Stich liegen n Karten; bk ist die bisher stärkste, bp ihr Platz. rest = Augen in Händen und auf dem Tisch.
static int im_stich(uint32_t *h, int n, int bk, int bp, int pts, int wer, uint32_t led, int alpha, int beta, int rest, uint32_t tisch) {
    if (zaehle()) return 0;
    int z[11], w[11], wert[11];
    int nz = zuege(h, wer, led, tisch, z), max = wer == SOLO, n3 = (wer + 1) % 3;
    const unsigned char *A = AUGEN[ART];
    uint32_t T = TRUMPF[ART];
    for (int i = 0; nz > 1 && i < nz; i++) {
        int c = z[i], s, sieg = sticht(c, bk), fuehrt = sieg ? wer : bp, staerkste = sieg ? c : bk;
        if (n == 1) {       // danach noch einer: kann der darüber?
            uint32_t darf = (h[n3] & led) ? (h[n3] & led) : h[n3], ueber = ~(BIT(staerkste) - 1);
            int kann = GRUPPE[ART][staerkste] & T ? (darf & T & ueber) != 0 : (darf & led & ueber) != 0 || (darf & T) != 0;
            if (kann && (n3 == SOLO) != (fuehrt == SOLO)) fuehrt = n3;
        }
        int fuer_mich = (fuehrt == SOLO) == max;
        s = fuer_mich ? 200 + 4 * A[c] : 100 - 4 * A[c];
        if (sieg && fuehrt == wer) s += 20 - (GRUPPE[ART][c] & T ? 10 : 0);
        s -= (c & 7) >> 1;
        if (ART == NULLSPIEL) s = max ? (fuer_mich ? 0 : 200 + c % 8) : (fuehrt == SOLO ? 300 : 100) + c % 8;
        w[i] = s;
    }
    int best = max ? -1 : 999;
    uint32_t fremd = (h[0] | h[1] | h[2] | tisch) & ~h[wer];
    for (int i = 0; i < nz; i++) {
        if (nz > 1) naechstbester(z, w, i, nz);
        if (i && ueberfluessig(i, z, wert, fremd, max, alpha, beta, &best)) continue;
        int c = z[i], sieg = sticht(c, bk), nbk = sieg ? c : bk, nbp = sieg ? wer : bp, np = pts + A[c], v;
        uint32_t alt = h[wer];
        h[wer] &= ~BIT(c);
        if (n == 1) {
            v = im_stich(h, 2, nbk, nbp, np, n3, led, alpha, beta, rest, tisch | BIT(c));
        } else if (ART == NULLSPIEL) {
            v = nbp == SOLO ? 1 : stich_anfang(h, nbp, alpha, beta, 0);
        } else {
            int g = nbp == SOLO ? np : 0;
            v = g + stich_anfang(h, nbp, alpha - g, beta - g, rest - np);
        }
        h[wer] = alt;
        if (abbruch) return 0;
        wert[i] = v;
        if (max) { if (v > best) best = v; if (best > alpha) alpha = best; }
        else { if (v < best) best = v; if (best < beta) beta = best; }
        if (alpha >= beta) break;
    }
    return best;
}

static uint32_t hoechste_ueber(uint32_t eigen, uint32_t fremd) {
    return fremd ? eigen & ~(BIT(HOECHSTE(fremd)) | (BIT(HOECHSTE(fremd)) - 1)) : eigen;
}

// Augen aus Stichen, die dem Ausspieler (bei Gegnern: seiner Partei) niemand nehmen kann.
static int sichere_augen(const uint32_t *h, int wer) {
    uint32_t T = TRUMPF[ART], e = h[wer];
    int farben = ART == FARBE ? 3 : 4;
    if (wer != SOLO) {
        uint32_t s = h[SOLO];
        if (s & T) return augen(hoechste_ueber(e & T, s & T));
        uint32_t gew = e & T;
        for (int f = 0; f < farben; f++) {
            uint32_t g = 0x7Fu << (7 * f);
            gew |= hoechste_ueber(e & g, s & g);
        }
        return augen(gew);
    }
    uint32_t a = h[(wer + 1) % 3], b = h[(wer + 2) % 3], o = a | b, et = e & T, oben = hoechste_ueber(et, o & T);
    int m = ANZAHL(a & T), mb = ANZAHL(b & T);
    if (mb > m) m = mb;
    if (ANZAHL(oben) < m) return augen(oben);
    uint32_t gew = et;
    for (int f = 0; f < farben; f++) {
        uint32_t g = 0x7Fu << (7 * f), eg = e & g;
        if (!eg) continue;
        uint32_t w = hoechste_ueber(eg, o & g);
        int l = ANZAHL(a & g), lb = ANZAHL(b & g);
        if (lb > l) l = lb;
        if (ANZAHL(w) >= l) w = eg;
        gew |= w;
    }
    int t = ANZAHL(gew), p = augen(gew);
    const uint32_t NIEDRIG = 7u | 7u << 7 | 7u << 14 | 7u << 21;
    int x = t - ANZAHL(a & NIEDRIG);
    if (x > 0) p += 2 * x;
    x = t - ANZAHL(b & NIEDRIG);
    if (x > 0) p += 2 * x;
    return p;
}

static int eintrag_passt(const Eintrag *e, uint32_t k0, uint32_t k1, uint32_t k2, int info) {
    return e->h[0] == k0 && e->h[1] == k1 && e->h[2] == k2 && e->info == info && (e->best >> 6) == SOLO + 1;
}

// Künftige Augen des Alleinspielers ab einem neuen Stich (mit Fenster: eine Schranke genügt außerhalb).
static int stich_anfang(uint32_t *h, int wer, int alpha, int beta, int rest) {
    if (!h[wer]) return 0;
    if (ART != NULLSPIEL) {
        if (alpha >= rest) return rest;
        if (beta <= 0 || rest == 0) return 0;
    }
    if (zaehle()) return 0;
    uint32_t T = TRUMPF[ART], u = h[0] | h[1] | h[2], k0 = h[0], k1 = h[1], k2 = h[2];
    int stiche = ANZAHL(h[wer]), a0 = alpha, b0 = beta, tipp = -1, info = stiche << 4 | ART << 2 | wer;
    Eintrag *fach = NULL;
    if (ART != NULLSPIEL) {
        k0 = kanon(u, k0);
        k1 = kanon(u, k1);
        k2 = kanon(u, k2);
    }
    if (stiche > 1) {
        uint64_t x = (k0 ^ ((uint64_t)k1 << 32)) * 0x9E3779B97F4A7C15ull;
        x = (x ^ (x >> 29) ^ k2 ^ ((uint64_t)info << 40) ^ ((uint64_t)SOLO << 50)) * 0xBF58476D1CE4E5B9ull;
        x ^= x >> 32;
        fach = &tabelle[(size_t)(x & tabelle_maske) * 4];
        for (int i = 0; i < 4; i++) {
            Eintrag *e = &fach[i];
            if (!eintrag_passt(e, k0, k1, k2, info)) continue;
            if (e->lo >= beta) return e->lo;
            if (e->hi <= alpha) return e->hi;
            if (e->lo == e->hi) return e->lo;
            if (e->lo > alpha) alpha = e->lo;
            if (e->hi < beta) beta = e->hi;
            tipp = e->best & 31;
            if (ART != NULLSPIEL) tipp = kanon_zurueck(u, tipp);
            break;
        }
    }
    if (ART != NULLSPIEL) {
        // Unschlagbare Trümpfe gehen nie verloren.
        uint32_t st = h[SOLO] & T, ot = u & ~h[SOLO] & T;
        int solo_hat = augen(hoechste_ueber(st, ot)), gegner_hat = augen(hoechste_ueber(ot, st)), q = sichere_augen(h, wer);
        if (wer == SOLO) { if (q > solo_hat) solo_hat = q; }
        else if (q > gegner_hat) gegner_hat = q;
        if (solo_hat >= beta) return solo_hat;
        if (rest - gegner_hat <= alpha) return rest - gegner_hat;
    }
    int z[11], w[11], wert[11];
    int nz = zuege(h, wer, 0, 0, z), max = wer == SOLO, p1 = (wer + 1) % 3, p2 = (wer + 2) % 3;
    const unsigned char *A = AUGEN[ART];
    for (int i = 0; nz > 1 && i < nz; i++) {
        int c = z[i], s;
        if (c == tipp) { w[i] = 10000; continue; }
        uint32_t g = GRUPPE[ART][c], hoch = g & ~(BIT(c) | (BIT(c) - 1));
        #define KANN(p) ((h[p] & g) ? (h[p] & hoch) != 0 : (g & T) ? 0 : (h[p] & T) != 0)
        if (ART == NULLSPIEL) {
            if (max) s = -(c % 8);
            else s = (h[SOLO] & g) ? 100 - c % 8 - 20 * ANZAHL(h[SOLO] & g) : -50;
        } else if (max) {
            s = KANN(p1) || KANN(p2) ? 50 - 3 * A[c] - ((g & T) ? 5 : 0) : 100 + A[c] + ((g & T) ? 15 : 0);
        } else {
            int partner = wer == p1 ? p2 : p1 == SOLO ? p2 : p1;
            s = !KANN(SOLO) ? 100 + A[c] : KANN(partner) ? 60 - 2 * A[c] : 40 - 3 * A[c];
            if (g & T) s -= 30;
        }
        #undef KANN
        w[i] = s;
    }
    int best = max ? -1 : 999, bz = z[0];
    uint32_t fremd = u & ~h[wer];
    for (int i = 0; i < nz; i++) {
        if (nz > 1) naechstbester(z, w, i, nz);
        if (i && ueberfluessig(i, z, wert, fremd, max, alpha, beta, &best)) continue;
        int c = z[i];
        uint32_t alt = h[wer];
        h[wer] &= ~BIT(c);
        int v = im_stich(h, 1, c, wer, A[c], p1, GRUPPE[ART][c], alpha, beta, rest, BIT(c));
        h[wer] = alt;
        if (abbruch) return 0;
        wert[i] = v;
        if (max) { if (v > best) { best = v; bz = c; } if (best > alpha) alpha = best; }
        else { if (v < best) { best = v; bz = c; } if (best < beta) beta = best; }
        if (alpha >= beta) break;
    }
    if (fach) {     // neu suchen: Der Eintrag kann während der Rechnung verdrängt worden sein.
        Eintrag *e = NULL;
        for (int i = 0; i < 4; i++) if (eintrag_passt(&fach[i], k0, k1, k2, info)) e = &fach[i];
        if (!e) {
            e = fach;
            for (int i = 1; i < 4; i++) if ((fach[i].info >> 4) < (e->info >> 4)) e = &fach[i];
            if ((e->info >> 4) > stiche && fach[3].info) e = &fach[knoten & 3];
            e->h[0] = k0; e->h[1] = k1; e->h[2] = k2;
            e->info = (unsigned char)info;
            e->lo = 0;
            e->hi = ART == NULLSPIEL ? 1 : 120;
        }
        if (best < b0 && best < e->hi && best <= a0) e->hi = (unsigned char)best;
        else if (best >= b0) { if (best > e->lo) e->lo = (unsigned char)best; }
        else if (best > a0 && best < b0) e->lo = e->hi = (unsigned char)best;
        int kb = ART != NULLSPIEL ? HOECHSTE(kanon(u, BIT(bz))) : bz;
        e->best = (unsigned char)(kb | (SOLO + 1) << 6);
    }
    return best;
}

// ---------- Lage ----------

typedef struct { uint32_t h[3]; int n, k[2], wer; } Lage;      // n Karten auf dem Tisch, wer = am Zug

// Augen, die der Alleinspieler aus Tisch und Rest noch holt (bei Null: ob er einen Stich bekommt), im Fenster a..b.
static int wert_ab(const Lage *L, int a, int b) {
    uint32_t h[3] = { L->h[0], L->h[1], L->h[2] };
    int rest = augen(h[0] | h[1] | h[2]);
    if (L->n == 0) return stich_anfang(h, L->wer, a, b, rest);
    const unsigned char *A = AUGEN[ART];
    int bp = (L->wer + 3 - L->n) % 3, bk = L->k[0], pts = A[bk];
    uint32_t led = GRUPPE[ART][bk], tisch = BIT(bk);
    if (L->n == 2) {
        int c = L->k[1];
        pts += A[c];
        tisch |= BIT(c);
        if (sticht(c, bk)) { bk = c; bp = (bp + 1) % 3; }
    }
    return im_stich(h, L->n, bk, bp, pts, L->wer, led, a, b, rest + augen(tisch), tisch);
}

// Genauer Wert durch wiederholtes Einengen (MTD)
static int wert_genau(const Lage *L) {
    if (ART == NULLSPIEL) return wert_ab(L, 0, 1) >= 1;
    int lo = 0, hi = 120, g = 60;
    while (lo < hi && !abbruch) {
        int b = g > lo ? g : lo + 1, v = wert_ab(L, b - 1, b);
        if (v < b) hi = v;
        else lo = v;
        g = v;
    }
    return lo;
}

// Spielt die Karte; bei vollem Stich Augen, die der Alleinspieler damit holt (bei Null 1 für einen Stich)
static int ziehe_karte(Lage *L, int c) {
    L->h[L->wer] &= ~BIT(c);
    if (L->n < 2) {
        L->k[L->n++] = c;
        L->wer = (L->wer + 1) % 3;
        return -1;
    }
    int a = (L->wer + 1) % 3, bk = L->k[0], bp = a;
    if (sticht(L->k[1], bk)) { bk = L->k[1]; bp = (a + 1) % 3; }
    if (sticht(c, bk)) bp = L->wer;
    int p = AUGEN[ART][L->k[0]] + AUGEN[ART][L->k[1]] + AUGEN[ART][c];
    L->n = 0;
    L->wer = bp;
    if (bp != SOLO) return 0;
    return ART == NULLSPIEL ? 1 : p;
}

// Holt der Alleinspieler noch mindestens "brauche" Augen (bei Null: irgendeinen Stich)?
static int holt(const Lage *L, int brauche) {
    if (ART == NULLSPIEL) return wert_ab(L, 0, 1) >= 1;
    if (brauche <= 0) return 1;
    if (!(L->h[0] | L->h[1] | L->h[2]) && !L->n) return 0;
    return wert_ab(L, brauche - 1, brauche) >= brauche;
}

#endif
