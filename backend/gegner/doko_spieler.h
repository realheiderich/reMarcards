// Faustregel-Spieler (Stufe Leicht und alle vier Plätze in den gedachten Partien) und die Handformel für Ansagen.
// Er sieht nur, was offen liegt, und sein Blatt; spiele/doko.md, Abschnitt 8. Die Gewichte sind im Selbstspiel gefunden.
#ifndef DOKO_SPIELER_H
#define DOKO_SPIELER_H
#include "doko_stand.h"
#include <math.h>

typedef struct {
    float gegner_sticht, partner_sticht, je_folgendem, fuchs_verloren, fuchs_heim, doppelkopf,
          trumpf, trumpf_grund, ass, blank, ausspiel_re, ausspiel_kontra, dame_zeigen, karlchen,
          ausspiel_fehl, ausspiel_blank;
} Gewichte;

static const Gewichte NORMALSPIEL =
    { .74f, .9f, -.3f, 18, 9.5f, 19, 30, 1.5f, 0, 2.7f, 1.5f, 4.4f, 15.8f, 7.7f, 0, 0 };

// Angesagtes Solo: [Farbe, Damen, Buben, Fleischlos][Gegenspieler, Alleinspieler]
static const Gewichte SOLOSPIEL[4][2] = {
    { { .81f, .90f, -.30f, 18, 10.68f, 19, 25.70f, 1.50f, 0, 6.36f, .38f, 1.98f, 17.45f, 7.70f, 3.12f, .58f },
      { .59f, .90f, -.30f, 18, 8.38f, 16.50f, 30, -1.35f, 0, 2.75f, 1.50f, 4.40f, 15.80f, 7.70f, -.15f, -.31f } },
    { { .91f, .90f, 7.25f, 18.57f, 8.28f, 16.76f, 27.61f, -2.55f, 3.66f, 2.70f, .99f, -.59f, 12.33f, 2.40f, 4.35f, 0 },
      { .74f, .90f, 8.66f, 16.08f, 9.53f, 13.79f, 32.31f, 1.50f, 1.11f, -.86f, 1.50f, 6.10f, 15.80f, 6.53f, 0, 0 } },
    { { .98f, .75f, 8.35f, 20.62f, 9.50f, 16.06f, 34.04f, .42f, 2.80f, 2.59f, 2.10f, 3.57f, 15.80f, 10.40f, -1.24f, 1.23f },
      { .54f, .72f, 11.39f, 18.97f, 14.40f, 20.93f, 28.36f, -.26f, 1.35f, 2.70f, 6.39f, 4.43f, 10.72f, 5.94f, 0, 1.51f } },
    { { .80f, .81f, 12.85f, 21.56f, 4.54f, 17.54f, 32.05f, 4.13f, 2.31f, 6.49f, 1.90f, 1.38f, 15.80f, 8.67f, 0, 1.16f },
      { .94f, .90f, .21f, 18, 6.75f, 17.32f, 30, 1.50f, 3.30f, 2.70f, 3.53f, 3.11f, 19.03f, 7.70f, 1.39f, .35f } },
};

static float NICHT[49];              // (2/3)^n: Chance, dass ein bestimmter Spieler keine von n Karten hat

static void baue_spieler(void) {
    NICHT[0] = 1;
    for (int i = 1; i < 49; i++) NICHT[i] = NICHT[i - 1] * (2.f / 3);
}

// Note jeder erlaubten Sorte (von stark nach schwach); gibt ihre Zahl zurück
static int noten(const Stand *s, int sorten[13], float note[13]) {
    const Art *a = s->art;
    int p = s->wer;
    const Gewichte *g = &NORMALSPIEL;
    if (s->allein >= 0) g = &SOLOSPIEL[a->nr <= SOLO_KARO ? 0 : a->nr - SOLO_DAMEN + 1][p == s->allein];
    uint64_t eigen = s->hand[p];
    uint64_t ungesehen = ohne_menge(a->voll, vereinigt(s->gefallen, eigen));
    uint64_t truempfe = BEIDE(a->von[TRUMPF]);
    int offene_truempfe = anzahl(ungesehen & truempfe);
    int rest = s->stiche - s->nr, folgen = 3 - s->n;
    const float *f = s->partner[p];
    // Fuchs, Doppelkopf und Kreuz-Damen zählen nur, solange man nicht von einem Solo weiß
    int normal = a->nr == NORMAL && !s->still_offen && !(s->still && ist_re(s, p));
    int re = s->hochzeit >= 0 && !s->klaer ? p == s->hochzeit : ist_re(s, p);
    int kd_zeigt = normal && s->hochzeit < 0 && !s->zeigt[p];
    int n = 0;
    for (uint32_t m = erlaubte(s); m; ) {
        int c = hoechste(m);
        m &= ~BIT(c);
        int gc = a->gruppe[c], augen = a->augen[c];
        int fuehrt = !s->n || schlaegt(a, c, s->beste, s->zweite);
        int hoch = fuehrt ? c : s->beste, gefordert = s->n ? a->gruppe[s->stich[0]] : gc;
        // chance: dass der Stich an die eigene Partei geht
        float chance = f[fuehrt ? p : s->bei];
        if (folgen) {
            int trumpf_fuehrt = a->gruppe[hoch] == TRUMPF;
            float ein_trumpf = 1 - NICHT[offene_truempfe];
            float eine_hoehere = 1 - NICHT[anzahl(ungesehen & BEIDE(a->hoeher[hoch]))];
            float farbe_leer = gefordert == TRUMPF ? 0 : NICHT[anzahl(ungesehen & BEIDE(a->von[gefordert]))];
            for (int j = 1; j <= folgen; j++) {
                int q = (p + j) & 3;
                float ohne_farbe = s->frei[q] >> gefordert & 1 ? 1 : farbe_leer;
                int ohne_trumpf = s->frei[q] >> TRUMPF & 1;
                float sticht;
                if (trumpf_fuehrt)
                    sticht = ohne_trumpf ? 0 : gefordert == TRUMPF ? eine_hoehere : ohne_farbe * eine_hoehere;
                else
                    sticht = (ohne_trumpf ? 0 : ohne_farbe * ein_trumpf) + (1 - ohne_farbe) * eine_hoehere;
                chance = chance * (1 - sticht * (1 - f[q]) * g->gegner_sticht)
                       + (1 - chance) * sticht * f[q] * g->partner_sticht;
            }
        }
        float d = 2 * chance - 1;
        float wert = d * ((float)(s->liegt + augen) + (float)folgen * g->je_folgendem);
        if (normal) {
            if (c == a->fuchs) wert += chance * g->fuchs_heim - (1 - chance) * g->fuchs_verloren;
            for (int i = 0; i < s->n; i++) {
                if (s->stich[i] != a->fuchs) continue;
                float besitzer = f[(s->vorne + i) & 3];
                wert += (chance * (1 - besitzer) - (1 - chance) * besitzer) * g->fuchs_verloren;
            }
            if (s->liegt + augen + 7 * folgen >= 40) wert += d * g->doppelkopf;
        }
        if (rest > 1) {              // Kosten, außer im letzten Stich
            if (gc == TRUMPF) {
                int darunter = anzahl(ungesehen & truempfe & BEIDE((2u << c) - 1));
                wert -= g->trumpf_grund + g->trumpf * (offene_truempfe ? (float)darunter / (float)offene_truempfe : 1);
                if (normal && c == a->kb && rest <= 4) wert -= g->karlchen;
            } else {
                if (!(ungesehen & BEIDE(a->hoeher[c]))) {
                    float x = 1 - NICHT[anzahl(ungesehen & BEIDE(a->von[gc]))];
                    wert -= g->ass * x * x * x;
                }
                if (anzahl(eigen & BEIDE(a->von[gc])) == 1 && eigen & truempfe)
                    wert += g->blank + (s->n ? 0 : g->ausspiel_blank);
            }
        }
        if (!s->n) {
            if (gc != TRUMPF) wert += g->ausspiel_fehl;
            else {
                wert += re ? g->ausspiel_re : g->ausspiel_kontra;
                if (kd_zeigt && c == a->kd) wert += g->dame_zeigen;
            }
        } else if (kd_zeigt && c == a->kd) {
            wert += g->dame_zeigen * .5f;
        }
        sorten[n] = c;
        note[n++] = wert;
    }
    return n;
}

static int regelzug(const Stand *s) {
    uint32_t m = erlaubte(s);
    if (!(m & (m - 1))) return niedrigste(m);
    int sorten[13], beste = 0;
    float note[13];
    int n = noten(s, sorten, note);
    for (int i = 1; i < n; i++)
        if (note[i] > note[beste]) beste = i;
    return sorten[beste];
}

// ---------- Handformel ----------

// Erwartete Augen der eigenen Partei im Normalspiel, vor der ersten Karte; a = die Spielart NORMAL
static double hand_augen(const Art *a, int neunen, uint64_t hand, int re, int spielt_aus) {
    //                                Grund  Trumpf  hZ    kD pD  hD oD  oA   Ass  Doppelass  leer  spielt aus
    static const double G[2][2][10] = {
        { { 64.6, 6.1, 18.3, 4.7, 1.8, 1.8, 4.5, 3.5, 9.8, 4.2 },  { 44.2, 5.6, 17.0, 4.4, 1.6, 1.6, 4.3, 3.1, 11.3, 4.3 } },
        { { 66.0, 5.9, 16.9, 3.6, 1.3, 2.1, 5.3, 4.6, 8.9, 5.1 },  { 46.7, 5.6, 16.0, 3.5, 1.3, 1.9, 4.9, 4.8, 10.0, 5.2 } } };
    int ass = 0, doppel = 0, leer = 0;
    for (int farbe = 0; farbe < 3; farbe++) {      // Karo ist Trumpf
        int asse = anzahl(hand & BEIDE(BIT(hoechste(a->von[farbe]))));
        ass += asse > 0;
        doppel += asse == 2;
        leer += !(hand & BEIDE(a->von[farbe]));
    }
    int x[10] = { 1, anzahl(hand & BEIDE(a->von[TRUMPF])), anzahl(hand & BEIDE(BIT(a->hz))),
                  anzahl(hand & BEIDE(BIT(a->kd) | BIT(a->kd - 1))), anzahl(hand & BEIDE(3u << a->dame)),
                  anzahl(hand & BEIDE(BIT(a->fuchs))), ass, doppel, leer, spielt_aus };
    double summe = 0;
    for (int i = 0; i < 10; i++) summe += G[neunen][!re][i] * x[i];
    return summe;
}

static const double SCHWELLE_RE = 135, SCHWELLE_KONTRA = 122;

#endif
