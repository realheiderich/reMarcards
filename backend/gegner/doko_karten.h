// Doppelkopf: Karten, Spielarten und Abrechnung.
//
// Eine "Karte" ist Farbe*6 + Wert (Farbe k p h o, Wert A Z K D B 9). Jede Spielart ordnet die 24 Karten
// neu zu "Sorten" 0..23: je höher, desto stärker innerhalb der Gruppe (vier Fehlfarben, Trumpf).
// Eine Menge ist ein uint64: Bit i = mindestens eine Karte der Sorte i, Bit 32+i = beide.
#ifndef DOKO_KARTEN_H
#define DOKO_KARTEN_H
#include <stdint.h>
#include <string.h>

enum { NORMAL, SOLO_KREUZ, SOLO_PIK, SOLO_HERZ, SOLO_KARO, SOLO_DAMEN, SOLO_BUBEN, FLEISCHLOS, ARTEN };
enum { TRUMPF = 4 };                 // Gruppe: 0..3 = Fehlfarbe k p h o, 4 = Trumpf
enum { W_A, W_Z, W_K, W_D, W_B, W_9 };

#define KARTE(farbe, wert) ((farbe) * 6 + (wert))
#define BIT(s) (1u << (s))
#define BEIDE(maske) ((uint64_t)(maske) | (uint64_t)(maske) << 32)    // Sorten einer Maske, je beide Karten

static const char *const TRUMPFNAME[ARTEN] = { "normal", "k", "p", "h", "o", "d", "b", "a" };

typedef struct {
    int nr;                          // NORMAL .. FLEISCHLOS
    int augen[24], gruppe[24], karte[24], sorte[24];    // sorte[karte]
    uint32_t von[5];                 // Sorten je Gruppe
    uint32_t hoeher[24];             // stärkere Sorten derselben Gruppe
    uint64_t voll;                   // das ganze Blatt
    int hz, fuchs, kb, kd, dame;     // Sorten, -1 = hier ohne Bedeutung; dame = niedrigste Dame der Trümpfe
} Art;

static Art ARTEN_TAFEL[2][ARTEN];    // [mit Neunen][Spielart]

static inline int anzahl(uint64_t m) { return __builtin_popcountll(m); }
static inline int hoechste(uint32_t m) { return 31 - __builtin_clz(m); }
static inline int niedrigste(uint32_t m) { return __builtin_ctz(m); }
static inline uint64_t dazu(uint64_t h, int s) { return h | (h & 1ull << s ? 1ull << (s + 32) : 1ull << s); }
static inline uint64_t weg(uint64_t h, int s) { return h & ~(h & 1ull << (s + 32) ? 1ull << (s + 32) : 1ull << s); }
static inline uint64_t vereinigt(uint64_t a, uint64_t b) {       // zusammen höchstens zwei je Sorte
    uint32_t al = (uint32_t)a, bl = (uint32_t)b;
    return (uint64_t)(al | bl) | (uint64_t)((uint32_t)(a >> 32) | (uint32_t)(b >> 32) | (al & bl)) << 32;
}
static inline uint64_t ohne_menge(uint64_t voll, uint64_t a) {
    uint32_t eine = (uint32_t)a, zwei = (uint32_t)(a >> 32), v = (uint32_t)voll;
    return (uint64_t)(v & ~zwei) | (uint64_t)(v & ~eine) << 32;
}

static void lege_sorte(Art *a, int *n, int karte, int gruppe, int neunen) {
    static const int AUGEN[6] = { 11, 10, 4, 3, 2, 0 };
    if (karte % 6 != W_9 || neunen) a->voll |= BEIDE(BIT(*n));
    a->karte[*n] = karte;
    a->sorte[karte] = *n;
    a->augen[*n] = AUGEN[karte % 6];
    a->gruppe[*n] = gruppe;
    a->von[gruppe] |= BIT(*n);
    (*n)++;
}

static void baue_art(Art *a, int nr, int neunen) {
    // Rang in der Fehlfarbe, von niedrig nach hoch
    static const int FARBSPIEL[] = { W_9, W_K, W_Z, W_A, -1 }, DAMEN[] = { W_9, W_B, W_K, W_Z, W_A, -1 };
    static const int BUBEN[] = { W_9, W_D, W_K, W_Z, W_A, -1 }, LOS[] = { W_9, W_B, W_D, W_K, W_Z, W_A, -1 };
    int farbspiel = nr <= SOLO_KARO;
    int trumpffarbe = nr == NORMAL ? 3 : farbspiel ? nr - SOLO_KREUZ : -1;
    const int *reihe = farbspiel ? FARBSPIEL : nr == SOLO_DAMEN ? DAMEN : nr == SOLO_BUBEN ? BUBEN : LOS;
    int n = 0;
    memset(a, 0, sizeof *a);
    a->nr = nr;
    memset(a->sorte, -1, sizeof a->sorte);
    for (int f = 0; f < 4; f++) {
        if (f == trumpffarbe) continue;
        for (int i = 0; reihe[i] >= 0; i++)
            if (!(farbspiel && f == 2 && reihe[i] == W_Z)) lege_sorte(a, &n, KARTE(f, reihe[i]), f, neunen);
    }
    int dame = -1;
    if (farbspiel) {
        for (int i = 0; reihe[i] >= 0; i++)
            if (!(trumpffarbe == 2 && reihe[i] == W_Z)) lege_sorte(a, &n, KARTE(trumpffarbe, reihe[i]), TRUMPF, neunen);
    }
    if (farbspiel || nr == SOLO_BUBEN)
        for (int f = 3; f >= 0; f--) lege_sorte(a, &n, KARTE(f, W_B), TRUMPF, neunen);
    if (farbspiel || nr == SOLO_DAMEN) {
        dame = n;
        for (int f = 3; f >= 0; f--) lege_sorte(a, &n, KARTE(f, W_D), TRUMPF, neunen);
    }
    if (farbspiel) lege_sorte(a, &n, KARTE(2, W_Z), TRUMPF, neunen);
    a->dame = dame;
    a->hz = farbspiel ? a->sorte[KARTE(2, W_Z)] : -1;
    a->fuchs = nr == NORMAL ? a->sorte[KARTE(3, W_A)] : -1;
    a->kb = a->sorte[KARTE(0, W_B)];
    a->kd = a->sorte[KARTE(0, W_D)];
    for (int s = 0; s < 24; s++) a->hoeher[s] = a->von[a->gruppe[s]] & ~((2u << s) - 1);
}

static void baue_arten(void) {
    for (int neunen = 0; neunen < 2; neunen++)
        for (int nr = 0; nr < ARTEN; nr++) baue_art(&ARTEN_TAFEL[neunen][nr], nr, neunen);
}

// Schlägt die später gelegte Sorte die bisher höchste? zweite: die zweite Herz-Zehn sticht die erste.
static inline int schlaegt(const Art *a, int s, int beste, int zweite) {
    if (a->gruppe[s] == a->gruppe[beste]) return s > beste || (s == beste && zweite && s == a->hz);
    return a->gruppe[s] == TRUMPF;
}

// ---------- Karten als Text ----------

static int karte_aus(const char *s, int n) {      // -1 = keine
    static const char FARBE[] = "kpho", WERT[] = "AZKDB9";
    if (n != 2 || !s[0] || !s[1]) return -1;
    const char *f = strchr(FARBE, s[0]), *w = strchr(WERT, s[1]);
    return f && w ? KARTE((int)(f - FARBE), (int)(w - WERT)) : -1;
}

static void karte_text(int karte, char t[3]) {
    t[0] = "kpho"[karte / 6];
    t[1] = "AZKDB9"[karte % 6];
    t[2] = 0;
}

// ---------- Abrechnung ----------

// Wert eines Spiels aus Sicht von Re, noch ohne Solofaktor. re = Augen der Re-Partei; *_stich: hat die Partei
// mindestens einen Stich; an_*: Stand 0..5; sonder = Sonderpunkte Re minus Kontra (im Solo ohne Belang).
static int wertung(int re, int re_stich, int ko_stich, int an_re, int an_ko, int sonder, int solo) {
    static const int ZIEL[] = { 0, 0, 151, 181, 211 }, HALT[] = { 0, 0, 90, 60, 30 }, GEGEN[] = { 120, 90, 60, 30 };
    int augen[2] = { re, 240 - re }, stich[2] = { re_stich, ko_stich }, stand[2] = { an_re, an_ko }, erreicht[2];
    for (int p = 0; p < 2; p++) {
        int eigen = stand[p], fremd = stand[!p];
        if (eigen > 1) erreicht[p] = eigen == 5 ? !stich[!p] : augen[p] >= ZIEL[eigen];
        else if (fremd > 1) erreicht[p] = fremd == 5 ? stich[p] : augen[p] >= HALT[fremd];
        else erreicht[p] = augen[p] >= ((p == 0) != (an_ko > 0 && !an_re) ? 121 : 120);
    }
    // Was Partei p dafür bekommt, dass die andere tief blieb, und dafür, gegen deren Absagen gehalten zu haben
    int tief[2], dagegen[2] = { 0, 0 };
    for (int p = 0; p < 2; p++) {
        int verlierer = augen[!p];
        tief[p] = (verlierer < 90) + (verlierer < 60) + (verlierer < 30) + !stich[!p];
        for (int i = 2; i <= stand[!p]; i++) dagegen[p] += augen[p] >= GEGEN[i - 2];
    }
    int wert;
    if (erreicht[0] || erreicht[1]) {
        int sieger = erreicht[0] ? 0 : 1;
        wert = 1 + tief[sieger] + dagegen[sieger];
        for (int p = 0; p < 2; p++) wert += (stand[p] ? 2 : 0) + (stand[p] > 1 ? stand[p] - 1 : 0);
        if (sieger == 1) {
            wert = -wert;
            if (!solo) wert--;                   // gegen die Kreuz-Damen
        }
    } else {
        wert = tief[0] + dagegen[0] - tief[1] - dagegen[1];
    }
    return wert + (solo ? 0 : sonder);
}

#endif
