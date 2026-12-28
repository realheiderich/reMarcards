// Verteilungen der unbekannten Karten ("Welten"), gleichverteilt über alle, die zu Kartenzahl, gezeigten
// Lücken und Kreuz-Damen passen. Gleiche Karten werden dabei einzeln gezählt.
#ifndef DOKO_WELTEN_H
#define DOKO_WELTEN_H
#include "doko_spieler.h"

enum { DAMENGRUPPE = 5, GRUPPEN = 6 };     // die Kreuz-Damen ziehen im Normalspiel für sich

typedef struct {
    int platz[3], kap[3];            // die drei anderen und wie viele Karten sie halten
    int m[GRUPPEN], karte[GRUPPEN][26];     // unbekannte Karten (als Sorten) je Gruppe
    unsigned darf[GRUPPEN];          // Bit i: platz[i] kann aus der Gruppe halten
    unsigned muss;                   // Bit i: platz[i] hält mindestens eine Kreuz-Dame
    double zahl[GRUPPEN + 1][13][13];       // Möglichkeiten ab Gruppe g, wenn platz[0] noch a und platz[1] noch b braucht
} Zieher;

static double BINOM[27][27];

static void baue_welten(void) {
    for (int n = 0; n < 27; n++) {
        BINOM[n][0] = 1;
        for (int k = 1; k <= n; k++) BINOM[n][k] = BINOM[n - 1][k - 1] + (k < n ? BINOM[n - 1][k] : 0);
    }
}

// Darf die Gruppe so verteilt werden (x, y, z Karten an die drei)?
static int verteilung_passt(const Zieher *z, int g, int x, int y, int rest) {
    if ((x && !(z->darf[g] & 1)) || (y && !(z->darf[g] & 2)) || (rest && !(z->darf[g] & 4))) return 0;
    if (g != DAMENGRUPPE) return 1;
    return (!(z->muss & 1) || x) && (!(z->muss & 2) || y) && (!(z->muss & 4) || rest);
}

// Zahl der Welten aus Sicht von "ich"; zahl_karten: Kartenzahl je Platz
static double zaehle_welten(Zieher *z, const Stand *s, int ich, const int zahl_karten[4]) {
    const Art *a = s->art;
    memset(z, 0, sizeof *z);
    uint64_t unbekannt = ohne_menge(a->voll, vereinigt(s->gefallen, s->hand[ich]));
    for (int i = 0; i < 3; i++) {
        z->platz[i] = (ich + 1 + i) & 3;
        z->kap[i] = zahl_karten[z->platz[i]];
    }
    for (int c = 0; c < 24; c++)
        for (int b = 0; b < 2; b++) {
            if (!(unbekannt >> (c + 32 * b) & 1)) continue;
            int g = c == a->kd && a->nr == NORMAL ? DAMENGRUPPE : a->gruppe[c];
            z->karte[g][z->m[g]++] = c;
        }
    for (int g = 0; g < GRUPPEN; g++)
        for (int i = 0; i < 3; i++)
            if (!(s->frei[z->platz[i]] >> (g == DAMENGRUPPE ? TRUMPF : g) & 1)) z->darf[g] |= 1u << i;
    if (a->nr == NORMAL)
        for (int i = 0; i < 3; i++) {
            int q = z->platz[i];
            if (s->hochzeit >= 0) {
                if (q != s->hochzeit) z->darf[DAMENGRUPPE] &= ~(1u << i);
            } else {
                if (s->zeigt[q] == 2) z->darf[DAMENGRUPPE] &= ~(1u << i);
                if (s->zeigt[q] == 1 && !s->kd_gelegt[q]) z->muss |= 1u << i;
            }
        }
    z->zahl[GRUPPEN][0][0] = 1;
    int karten = 0;                  // Karten in den Gruppen ab g
    for (int g = GRUPPEN - 1; g >= 0; g--) {
        int m = z->m[g];
        karten += m;
        for (int a0 = 0; a0 <= z->kap[0]; a0++)
            for (int b0 = 0; b0 <= z->kap[1]; b0++) {
                int c0 = karten - a0 - b0;
                if (c0 < 0 || c0 > z->kap[2]) continue;
                double w = 0;
                for (int x = 0; x <= m && x <= a0; x++)
                    for (int y = 0; x + y <= m && y <= b0; y++) {
                        int rest = m - x - y;
                        if (rest > c0 || !verteilung_passt(z, g, x, y, rest)) continue;
                        w += BINOM[m][x] * BINOM[m - x][y] * z->zahl[g + 1][a0 - x][b0 - y];
                    }
                z->zahl[g][a0][b0] = w;
            }
    }
    return z->zahl[0][z->kap[0]][z->kap[1]];
}

static void ziehe_welt(const Zieher *z, uint64_t hand[4]) {
    int a = z->kap[0], b = z->kap[1];
    for (int i = 0; i < 3; i++) hand[z->platz[i]] = 0;
    for (int g = 0; g < GRUPPEN; g++) {
        int m = z->m[g];
        if (!m) continue;
        // erst die Anzahlen nach ihrem Gewicht, dann die Karten
        double r = (zufall(1u << 30) + .5) / (double)(1u << 30) * z->zahl[g][a][b];
        int nx = 0, ny = 0;
        for (int x = 0; x <= m && x <= a && r >= 0; x++)
            for (int y = 0; x + y <= m && y <= b; y++) {
                int rest = m - x - y;
                if (!verteilung_passt(z, g, x, y, rest)) continue;
                double q = BINOM[m][x] * BINOM[m - x][y] * z->zahl[g + 1][a - x][b - y];
                if (q <= 0) continue;
                nx = x;
                ny = y;
                r -= q;
                if (r < 0) break;
            }
        int k[26];
        memcpy(k, z->karte[g], sizeof k);
        for (int i = 0; i < nx + ny; i++) {
            int j = i + (int)zufall((uint32_t)(m - i)), t = k[i];
            k[i] = k[j];
            k[j] = t;
        }
        for (int i = 0; i < m; i++) {
            int q = z->platz[i < nx ? 0 : i < nx + ny ? 1 : 2];
            hand[q] = dazu(hand[q], k[i]);
        }
        a -= nx;
        b -= ny;
    }
}

// Alle Welten nacheinander (nur, wenn es wenige sind). besuche() bekommt die Hände der drei anderen.
typedef struct {
    const Zieher *z;
    int n, karte[36], gruppe[36], frei[3];
    uint64_t hand[4];
    void (*besuche)(const uint64_t hand[4], void *mit);
    void *mit;
} Aufzaehlung;

static void zaehle_auf(Aufzaehlung *x, int i, unsigned damen) {
    if (i == x->n) {
        if ((damen & x->z->muss) == x->z->muss) x->besuche(x->hand, x->mit);
        return;
    }
    for (int w = 0; w < 3; w++) {
        int q = x->z->platz[w];
        if (!x->frei[w] || !(x->z->darf[x->gruppe[i]] >> w & 1)) continue;
        uint64_t vorher = x->hand[q];
        x->hand[q] = dazu(vorher, x->karte[i]);
        x->frei[w]--;
        zaehle_auf(x, i + 1, x->gruppe[i] == DAMENGRUPPE ? damen | 1u << w : damen);
        x->frei[w]++;
        x->hand[q] = vorher;
    }
}

static void alle_welten(const Zieher *z, void (*besuche)(const uint64_t hand[4], void *mit), void *mit) {
    Aufzaehlung x = { .z = z, .besuche = besuche, .mit = mit };
    for (int g = 0; g < GRUPPEN; g++)
        for (int i = 0; i < z->m[g]; i++) {
            x.karte[x.n] = z->karte[g][i];
            x.gruppe[x.n++] = g;
        }
    for (int w = 0; w < 3; w++) x.frei[w] = z->kap[w];
    zaehle_auf(&x, 0, 0);
}

#endif
