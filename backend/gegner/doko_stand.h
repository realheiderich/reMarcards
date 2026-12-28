// Ein Spielstand, in dem gespielt werden kann: für die gedachten Partien und das Nachspielen des bisherigen Spiels.
#ifndef DOKO_STAND_H
#define DOKO_STAND_H
#include "doko_karten.h"
#include "gegner.h"

typedef struct {
    const Art *art;
    int stiche;                      // Stiche im ganzen Spiel: 12 oder 10
    uint64_t hand[4], gefallen;
    int nr;                          // fertige Stiche
    int vorne, wer;                  // wer ausgespielt hat, wer dran ist
    int n, stich[4], beste, bei;     // laufender Stich, seine höchste Sorte und deren Platz
    int liegt;                       // Augen im laufenden Stich
    int augen[4], stichzahl[4], doppelkopf[4];
    int fuchs_an[4], fuchs_von[4], fuechse, karlchen;    // karlchen: Platz oder -1
    int frei[4];                     // Gruppen, die ein Platz schon nicht bedient hat
    int zeigt[4];                    // 0 nichts, 1 Re, 2 Kontra: angesagt oder Kreuz-Dame gelegt
    int kd_gelegt[4];
    unsigned re;                     // Plätze der Re-Partei
    int hochzeit, klaer, allein;     // Platz oder -1; klaer: Nummer des Klärungsstichs, 0 = offen
    int still, still_offen, solo;
    int ansage[2];                   // Stand von Re und Kontra
    int zweite;                      // zweite Herz-Zehn sticht
    float partner[4][4];             // partner[p][q]: wie sicher p den Platz q für seinen Partner halten darf
} Stand;

static inline int ist_re(const Stand *s, int p) { return s->re >> p & 1; }

// Wer hält wen für seinen Partner: aus dem, was offen liegt, und dem eigenen Blatt
static void schaetze_partner(Stand *s) {
    for (int p = 0; p < 4; p++)
        for (int q = 0; q < 4; q++) s->partner[p][q] = p == q;
    for (int p = 0; p < 4; p++) {
        int seite = ist_re(s, p) ? 1 : 2, gefunden = -1, offen = 0;
        for (int q = 0; q < 4; q++) {
            if (q == p) continue;
            if (s->zeigt[q] == seite) gefunden = q;
            else if (!s->zeigt[q]) offen++;
        }
        for (int q = 0; q < 4; q++) {
            if (q == p) continue;
            float f;
            if (s->allein >= 0) f = (p == s->allein) == (q == s->allein);
            else if (s->hochzeit >= 0 && !s->klaer) f = 1.f / 3;
            else if (s->hochzeit >= 0 || s->still_offen) f = ist_re(s, p) == ist_re(s, q);
            else if (s->still && seite == 1) f = 0;                  // das eigene stille Solo
            else if (gefunden >= 0) f = q == gefunden;
            else f = s->zeigt[q] ? 0 : 1.f / (float)offen;
            s->partner[p][q] = f;
        }
    }
}

// Parteien aus den Kreuz-Damen (in der Hand oder schon gelegt). Bei Solo und Hochzeit stehen sie anders fest.
static void parteien_aus_damen(Stand *s) {
    if (s->allein >= 0 || s->hochzeit >= 0) return;
    s->re = 0;
    for (int p = 0; p < 4; p++)
        if (s->hand[p] >> s->art->kd & 1 || s->kd_gelegt[p]) s->re |= 1u << p;
    s->still = s->solo = __builtin_popcount(s->re) == 1;
}

static void beginne(Stand *s, const Art *art, int neunen, const uint64_t hand[4], int vorne, int hochzeit, int allein, int dulle2) {
    memset(s, 0, sizeof *s);
    s->art = art;
    s->stiche = neunen ? 12 : 10;
    memcpy(s->hand, hand, sizeof s->hand);
    s->vorne = s->wer = vorne;
    s->beste = -1;
    s->karlchen = -1;
    s->hochzeit = hochzeit;
    s->allein = allein;
    s->zweite = dulle2 && allein < 0;      // im stillen Solo gilt sie weiter, sonst wüssten es alle
    if (allein >= 0) {
        s->re = 1u << allein;
        s->solo = 1;
    } else if (hochzeit >= 0) {
        s->re = 1u << hochzeit;
    } else {
        parteien_aus_damen(s);
    }
    schaetze_partner(s);
}

// Sorten, die der Platz am Zug legen darf
static inline uint32_t erlaubte(const Stand *s) {
    uint32_t m = (uint32_t)s->hand[s->wer];
    if (s->n) {
        uint32_t passend = m & s->art->von[s->art->gruppe[s->stich[0]]];
        if (passend) m = passend;
    }
    return m;
}

static void beende_stich(Stand *s) {
    int w = s->bei;
    s->augen[w] += s->liegt;
    s->stichzahl[w]++;
    s->nr++;
    if (s->liegt >= 40) s->doppelkopf[w]++;
    if (s->art->nr == NORMAL) {
        for (int i = 0; i < 4; i++) {
            int von = (s->vorne + i) & 3;
            if (s->stich[i] == s->art->fuchs && von != w) {
                s->fuchs_an[s->fuechse] = w;
                s->fuchs_von[s->fuechse++] = von;
            }
        }
        if (s->nr == s->stiche && s->beste == s->art->kb) s->karlchen = w;
    }
    if (s->hochzeit >= 0 && !s->klaer && (w != s->hochzeit || s->nr == 3)) {
        s->klaer = s->nr;
        if (w != s->hochzeit) s->re = 1u << s->hochzeit | 1u << w;
        else s->solo = 1;
        schaetze_partner(s);
    }
    s->n = s->liegt = 0;
    s->beste = -1;
    s->vorne = s->wer = w;
}

static void lege(Stand *s, int sorte) {
    const Art *a = s->art;
    int p = s->wer;
    knoten++;
    s->hand[p] = weg(s->hand[p], sorte);
    s->gefallen = dazu(s->gefallen, sorte);
    s->liegt += a->augen[sorte];
    s->stich[s->n] = sorte;
    if (!s->n) {
        s->beste = sorte;
        s->bei = p;
    } else {
        int gefordert = a->gruppe[s->stich[0]];
        if (a->gruppe[sorte] != gefordert) s->frei[p] |= 1 << gefordert;
        if (schlaegt(a, sorte, s->beste, s->zweite)) {
            s->beste = sorte;
            s->bei = p;
        }
    }
    if (sorte == a->kd && a->nr == NORMAL && s->hochzeit < 0) {
        if (++s->kd_gelegt[p] == 2) s->still_offen = 1;
        s->zeigt[p] = 1;
        schaetze_partner(s);
    }
    if (++s->n < 4) s->wer = (p + 1) & 3;
    else beende_stich(s);
}

static void sage_an(Stand *s, int platz, int seite, int stand) {
    s->ansage[seite] = stand;
    s->zeigt[platz] = seite + 1;
    schaetze_partner(s);
}

// Sonderpunkte Re minus Kontra, nach den endgültigen Parteien
static int sonderpunkte(const Stand *s) {
    int sonder = 0;
    for (int p = 0; p < 4; p++) sonder += ist_re(s, p) ? s->doppelkopf[p] : -s->doppelkopf[p];
    for (int i = 0; i < s->fuechse; i++) {
        int an = ist_re(s, s->fuchs_an[i]), von = ist_re(s, s->fuchs_von[i]);
        if (an != von) sonder += an ? 1 : -1;
    }
    if (s->karlchen >= 0) sonder += ist_re(s, s->karlchen) ? 1 : -1;
    return sonder;
}

// Wert des fertigen Spiels aus Sicht von Re
static int punkte(const Stand *s) {
    int augen = 0, re = 0;
    for (int p = 0; p < 4; p++) {
        if (!ist_re(s, p)) continue;
        augen += s->augen[p];
        re += s->stichzahl[p];
    }
    return wertung(augen, re > 0, re < s->stiche, s->ansage[0], s->ansage[1], sonderpunkte(s), s->solo);
}

// Was ein Wert aus Sicht von Re für den Platz p bedeutet
static inline int fuer_platz(const Stand *s, int p, int wert) {
    return ist_re(s, p) ? (s->solo ? 3 * wert : wert) : -wert;
}

#endif
