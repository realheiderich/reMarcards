// Endspiel bei offenen Karten: Alpha-Beta mit Tabelle. Gerechnet wird aus Sicht von Re in
// 100 * Spielpunkte + Augen von Re; so entscheiden bei gleichen Punkten die Augen.
#ifndef DOKO_LOESER_H
#define DOKO_LOESER_H
#include "doko_spieler.h"

enum { GEWICHT = 100, UNENDLICH = 32000, TABELLE_BITS = 16 };

typedef struct { uint64_t schluessel; short unten, oben; } Eintrag;
static Eintrag TABELLE[1 << TABELLE_BITS];
static unsigned TABELLE_MASKE = (1 << TABELLE_BITS) - 1;    // nur die Prüfung macht die Tabelle kleiner

static struct {                      // was während einer Suche gleich bleibt
    const Art *art;
    unsigned re;
    int solo, sonder, zweite, an_re, an_ko;    // sonder: ob Fuchs, Doppelkopf und Karlchen zählen
} SUCHE;

static inline int suche_re(int p) { return SUCHE.re >> p & 1; }

static int ab_anfang(uint64_t h[4], int wer, int augen, int stich, int alpha, int beta);

// Erlaubte Sorten von stark nach schwach; gleichwertige nur einmal (gleiche Augen und keine fremde Karte
// dazwischen oder gleich). Der Kreuz-Bube bleibt wegen des Karlchens für sich.
static int zuege(uint32_t hand, int gefordert, uint32_t fremd, int sorten[13]) {
    const Art *a = SUCHE.art;
    if (gefordert >= 0 && hand & a->von[gefordert]) hand &= a->von[gefordert];
    int kb = SUCHE.sonder ? a->kb : -1, n = 0;
    while (hand) {
        int c = hoechste(hand);
        hand &= ~BIT(c);
        if (n) {
            int d = sorten[n - 1];
            if (a->gruppe[d] == a->gruppe[c] && a->augen[d] == a->augen[c] && c != kb && d != kb
                && !(fremd & ((2u << d) - (1u << c)))) continue;
        }
        sorten[n++] = c;
    }
    return n;
}

typedef struct {
    int n, beste, bei, liegt, gefordert;
    int fuchs_re, fuchs_ko;          // Füchse im laufenden Stich
    uint32_t tisch;
} Stich;

static int ab_zug(uint64_t h[4], const Stich *t, int wer, int augen, int stich, int alpha, int beta) {
    const Art *a = SUCHE.art;
    knoten++;
    uint32_t fremd = t->tisch;
    for (int p = 0; p < 4; p++)
        if (p != wer) fremd |= (uint32_t)h[p];
    int sorten[13], rang[13];
    int n = zuege((uint32_t)h[wer], t->n ? t->gefordert : -1, fremd, sorten);
    int max = suche_re(wer), best = max ? -UNENDLICH : UNENDLICH;
    for (int i = 0; n > 1 && i < n; i++) {      // Reihenfolge: was wahrscheinlich gut ist, zuerst
        int c = sorten[i];
        int fuehrt = !t->n || schlaegt(a, c, t->beste, SUCHE.zweite);
        int mein = suche_re(fuehrt ? wer : t->bei) == max;
        rang[i] = (mein ? 4 * a->augen[c] + (t->n == 3 ? 100 : fuehrt ? 50 : 0) : -4 * a->augen[c])
                - (a->gruppe[c] == TRUMPF ? c - 10 : 0);
    }
    for (int i = 0; i < n; i++) {
        if (n > 1) {
            int b = i;
            for (int j = i + 1; j < n; j++)
                if (rang[j] > rang[b]) b = j;
            int x = sorten[i]; sorten[i] = sorten[b]; sorten[b] = x;
            x = rang[i]; rang[i] = rang[b]; rang[b] = x;
        }
        int c = sorten[i];
        Stich u = *t;
        if (!u.n) u.gefordert = a->gruppe[c];
        if (!u.n || schlaegt(a, c, u.beste, SUCHE.zweite)) { u.beste = c; u.bei = wer; }
        u.liegt += a->augen[c];
        u.tisch |= BIT(c);
        if (SUCHE.sonder && c == a->fuchs) {
            if (max) u.fuchs_re++; else u.fuchs_ko++;
        }
        u.n++;
        uint64_t vorher = h[wer];
        h[wer] = weg(vorher, c);
        int v;
        if (u.n < 4) {
            v = ab_zug(h, &u, (wer + 1) & 3, augen, stich, alpha, beta);
        } else {
            int re = suche_re(u.bei), sonder = 0;
            if (SUCHE.sonder) {
                sonder = re ? u.fuchs_ko : -u.fuchs_re;
                if (u.liegt >= 40) sonder += re ? 1 : -1;
                if (!h[u.bei] && u.beste == a->kb) sonder += re ? 1 : -1;
            }
            sonder *= GEWICHT;
            v = sonder + ab_anfang(h, u.bei, augen + (re ? u.liegt : 0), stich | (re ? 1 : 2), alpha - sonder, beta - sonder);
        }
        h[wer] = vorher;
        if (max) {
            if (v > best) best = v;
            if (best > alpha) alpha = best;
        } else {
            if (v < best) best = v;
            if (best < beta) beta = best;
        }
        if (alpha >= beta) break;
    }
    return best;
}

static inline uint64_t mische_bits(uint64_t x) {
    x = (x ^ x >> 30) * 0xBF58476D1CE4E5B9u;
    x = (x ^ x >> 27) * 0x94D049BB133111EBu;
    return x ^ x >> 31;
}

// Stichgrenze: wer spielt aus. stich: Bit 0 = Re hat schon einen Stich, Bit 1 = Kontra.
static int ab_anfang(uint64_t h[4], int wer, int augen, int stich, int alpha, int beta) {
    if (!h[wer])
        return augen + GEWICHT * wertung(augen, stich & 1, stich >> 1 & 1, SUCHE.an_re, SUCHE.an_ko, 0, SUCHE.solo);
    Eintrag *e = NULL;
    uint64_t key = 0;
    int alpha0 = alpha, beta0 = beta;
    if (anzahl(h[wer]) > 1) {
        // Alles außer den Händen, wovon der Wert abhängt
        uint64_t rahmen = (uint64_t)wer | (uint64_t)SUCHE.re << 2 | (uint64_t)augen << 6 | (uint64_t)stich << 14
                        | (uint64_t)SUCHE.an_re << 16 | (uint64_t)SUCHE.an_ko << 19 | (uint64_t)SUCHE.solo << 22
                        | (uint64_t)SUCHE.zweite << 23 | (uint64_t)(SUCHE.art - &ARTEN_TAFEL[0][0]) << 24;
        key = mische_bits(rahmen + 1);
        for (int p = 0; p < 4; p++) key = mische_bits(key ^ h[p]) + (uint64_t)p;
        key |= 1;
        e = &TABELLE[key >> 16 & TABELLE_MASKE];
        if (e->schluessel == key) {
            if (e->unten >= beta || e->unten == e->oben) return e->unten;
            if (e->oben <= alpha) return e->oben;
            if (e->unten > alpha) alpha = e->unten;
            if (e->oben < beta) beta = e->oben;
        }
    }
    Stich leer = { .beste = -1, .gefordert = -1 };
    int v = ab_zug(h, &leer, wer, augen, stich, alpha, beta);
    if (e) {
        if (e->schluessel != key) {        // inzwischen kann ein anderer Stand den Platz belegt haben
            e->schluessel = key;
            e->unten = -UNENDLICH;
            e->oben = UNENDLICH;
        }
        if (v <= alpha0) { if (v < e->oben) e->oben = (short)v; }
        else if (v >= beta0) { if (v > e->unten) e->unten = (short)v; }
        else e->unten = e->oben = (short)v;
    }
    return v;
}

// Wert des Stands, wenn alle alle Karten sehen: 100 * Punkte + Augen von Re - 120.
// (Ohne die -120 bekäme jede Welt als Re 1,2 Punkte geschenkt, im Solo 3,6.)
static int endwert(const Stand *s) {
    SUCHE.art = s->art;
    SUCHE.re = s->re;
    SUCHE.solo = s->solo;
    SUCHE.sonder = s->art->nr == NORMAL && !s->solo;
    SUCHE.zweite = s->zweite;
    SUCHE.an_re = s->ansage[0];
    SUCHE.an_ko = s->ansage[1];
    int augen = 0, stich = 0;
    for (int p = 0; p < 4; p++) {
        if (ist_re(s, p)) augen += s->augen[p];
        if (s->stichzahl[p]) stich |= ist_re(s, p) ? 1 : 2;
    }
    if (s->nr == s->stiche) return augen - 120 + GEWICHT * punkte(s);
    uint64_t h[4];
    memcpy(h, s->hand, sizeof h);
    int v;
    if (!s->n) {
        v = ab_anfang(h, s->wer, augen, stich, -UNENDLICH, UNENDLICH);
    } else {
        Stich t = { .n = s->n, .beste = s->beste, .bei = s->bei, .liegt = s->liegt, .gefordert = s->art->gruppe[s->stich[0]] };
        for (int i = 0; i < s->n; i++) {
            t.tisch |= BIT(s->stich[i]);
            if (SUCHE.sonder && s->stich[i] == s->art->fuchs) {
                if (suche_re((s->vorne + i) & 3)) t.fuchs_re++; else t.fuchs_ko++;
            }
        }
        v = ab_zug(h, &t, s->wer, augen, stich, -UNENDLICH, UNENDLICH);
    }
    return (SUCHE.sonder ? GEWICHT * sonderpunkte(s) : 0) + v - 120;
}

// Mit der Faustregel weiterspielen, die letzten "genau" Stiche ausrechnen
static int spiele_zu_ende(Stand *s, int genau) {
    while (s->nr < s->stiche) {
        if (!s->n && s->stiche - s->nr <= genau) return endwert(s);
        lege(s, regelzug(s));
    }
    return endwert(s);
}

#endif
