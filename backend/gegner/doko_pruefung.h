// Nur für tests/doko_gegner.test.js (-DDOKO_PRUEFEN): Löser und Ziehen der Welten gegen vollständige Aufzählung.
// Auftrag "probe=…", die Antwort ist eine Zeile mit Zahlen.
#ifndef DOKO_PRUEFUNG_H
#define DOKO_PRUEFUNG_H

static int ohne_abkuerzung(const Stand *s) {
    if (s->nr == s->stiche) {
        int augen = 0;
        for (int p = 0; p < 4; p++)
            if (ist_re(s, p)) augen += s->augen[p];
        return GEWICHT * punkte(s) + augen - 120;
    }
    int re = ist_re(s, s->wer), beste = re ? -UNENDLICH : UNENDLICH;
    for (uint32_t m = erlaubte(s); m; m &= m - 1) {
        Stand x = *s;
        lege(&x, niedrigste(m));
        int v = ohne_abkuerzung(&x);
        if (re ? v > beste : v < beste) beste = v;
    }
    return beste;
}

static int irgendeine(uint32_t m) {
    for (uint32_t i = zufall((uint32_t)__builtin_popcount(m)); i; i--) m &= m - 1;
    return niedrigste(m);
}

// Zufällige Gabe in jeder Spielart, bis auf "karten" zufällig heruntergespielt
static void zufallsstand(Stand *s, int art, int neunen, int karten, int regel) {
    const Art *a = &ARTEN_TAFEL[neunen][art];
    int blatt[48], n = 0, je = neunen ? 12 : 10;
    for (int c = 0; c < 24; c++)
        if (a->voll >> c & 1) {
            blatt[n++] = c;
            blatt[n++] = c;
        }
    for (int i = n - 1; i > 0; i--) {
        int j = (int)zufall((uint32_t)i + 1), t = blatt[i];
        blatt[i] = blatt[j];
        blatt[j] = t;
    }
    uint64_t hand[4] = { 0 };
    for (int i = 0; i < n; i++) hand[i / je] = dazu(hand[i / je], blatt[i]);
    int hochzeit = -1, allein = -1;
    if (art != NORMAL) allein = (int)zufall(4);
    else
        for (int p = 0; p < 4; p++)
            if (hand[p] >> (32 + a->kd) & 1 && zufall(2)) hochzeit = p;
    beginne(s, a, neunen, hand, (int)zufall(4), hochzeit, allein, (int)zufall(2));
    while (s->nr * 4 + s->n < n - karten) {
        if (regel && zufall(3)) lege(s, regelzug(s));
        else lege(s, irgendeine(erlaubte(s)));
    }
}

static void pruefe_loeser(char *antwort, size_t platz) {
    int n = feld_zahl("n", 100), bits = feld_zahl("tabelle", TABELLE_BITS), fehler = 0, mitten = 0, solo = 0;
    TABELLE_MASKE = (1u << bits) - 1;
    for (int i = 0; i < n; i++) {
        Stand s;
        int stiche = i % 10 ? 2 : 3;
        zufallsstand(&s, zufall(3) ? NORMAL : (int)zufall(ARTEN), (int)zufall(2), stiche * 4 - (int)zufall(4), 0);
        for (int p = 0; p < 2; p++) s.ansage[p] = zufall(2) ? (int)zufall(6) : 0;
        mitten += s.n > 0;
        solo += s.solo;
        fehler += endwert(&s) != ohne_abkuerzung(&s);
    }
    TABELLE_MASKE = (1u << TABELLE_BITS) - 1;
    snprintf(antwort, platz, "%d %d %d", fehler, mitten, solo);
}

// ---------- Welten ----------

typedef struct { const Stand *s; int ich, n, karte[16], an[16], frei[3], passend, wenige; uint64_t schluessel[4000]; int anzahl[4000], sorten; double zahl; } Probe;

static uint64_t schluessel_von(const uint64_t hand[4], int ich) {
    uint64_t k = 1;
    for (int p = 0; p < 4; p++)
        if (p != ich) k = mische_bits(k ^ hand[p]) + (uint64_t)p;
    return k;
}

// Jede Karte einzeln verteilen, die Regeln hier noch einmal für sich geschrieben
static void zaehle_einzeln(Probe *x, int i) {
    const Stand *s = x->s;
    if (i == x->n) {
        uint64_t hand[4] = { 0 };
        for (int j = 0; j < x->n; j++) {
            int q = (x->ich + 1 + x->an[j]) & 3;
            hand[q] = dazu(hand[q], x->karte[j]);
        }
        if (s->art->nr == NORMAL && s->hochzeit < 0)
            for (int q = 0; q < 4; q++)
                if (q != x->ich && s->zeigt[q] == 1 && !s->kd_gelegt[q] && !(hand[q] >> s->art->kd & 1)) return;
        x->zahl++;
        uint64_t k = schluessel_von(hand, x->ich);
        int a = 0;
        while (a < x->sorten && x->schluessel[a] != k) a++;
        if (a == 4000) return;
        if (a == x->sorten) {
            x->schluessel[x->sorten] = k;
            x->anzahl[x->sorten++] = 0;
        }
        x->anzahl[a]++;
        return;
    }
    int c = x->karte[i];
    for (int w = 0; w < 3; w++) {
        int q = (x->ich + 1 + w) & 3;
        if (!x->frei[w] || s->frei[q] >> s->art->gruppe[c] & 1) continue;
        if (c == s->art->kd && s->art->nr == NORMAL) {
            if (s->hochzeit >= 0 && q != s->hochzeit) continue;
            if (s->hochzeit < 0 && s->zeigt[q] == 2) continue;
        }
        x->frei[w]--;
        x->an[i] = w;
        zaehle_einzeln(x, i + 1);
        x->frei[w]++;
    }
}

static void zaehle_besuch(const uint64_t hand[4], void *mit) {
    Probe *x = mit;
    uint64_t k = schluessel_von(hand, x->ich);
    for (int a = 0; a < x->sorten; a++)
        if (x->schluessel[a] == k) {
            x->passend++;
            return;
        }
    x->wenige++;                     // eine Welt, die es nicht gibt
}

static void pruefe_welten(char *antwort, size_t platz) {
    static Probe x;
    static Zieher z;
    static double gezogen[4000];
    int n = feld_zahl("n", 100), fehler = 0, verteilt = 0, luecken = 0, angesagt = 0;
    double groesste = 0;
    for (int i = 0; i < n; i++) {
        Stand s;
        int neunen = (int)zufall(2);
        zufallsstand(&s, zufall(5) ? NORMAL : (int)zufall(ARTEN), neunen, 12 - (int)zufall(5), 1);
        if (s.art->nr == NORMAL && s.hochzeit < 0 && zufall(2)) {
            int p = (int)zufall(4);
            sage_an(&s, p, !ist_re(&s, p), 1);
            angesagt++;
        }
        memset(&x, 0, sizeof x);
        x.s = &s;
        x.ich = s.wer;
        uint64_t unbekannt = ohne_menge(s.art->voll, vereinigt(s.gefallen, s.hand[x.ich]));
        for (int c = 0; c < 24; c++)
            for (int b = 0; b < 2; b++)
                if (unbekannt >> (c + 32 * b) & 1 && x.n < 16) x.karte[x.n++] = c;
        int zahl[4];
        for (int p = 0; p < 4; p++) zahl[p] = anzahl(s.hand[p]);
        for (int w = 0; w < 3; w++) x.frei[w] = zahl[(x.ich + 1 + w) & 3];
        zaehle_einzeln(&x, 0);
        double viele = zaehle_welten(&z, &s, x.ich, zahl);
        for (int q = 0; q < 4; q++) luecken += q != x.ich && s.frei[q];
        if (fabs(viele - x.zahl) > 1e-6 * x.zahl || x.zahl <= 0) {
            fehler++;
            continue;
        }
        alle_welten(&z, zaehle_besuch, &x);
        fehler += x.passend != (int)viele || x.wenige;
        // Gleichverteilung in einigen Lagen
        if (i % 50 || x.sorten < 2 || x.sorten >= 4000) continue;
        enum { ZUEGE = 20000 };
        memset(gezogen, 0, sizeof gezogen);
        for (int d = 0; d < ZUEGE; d++) {
            uint64_t hand[4] = { 0 };
            ziehe_welt(&z, hand);
            uint64_t k = schluessel_von(hand, x.ich);
            int a = 0;
            while (a < x.sorten && x.schluessel[a] != k) a++;
            if (a == x.sorten) fehler++;
            else gezogen[a]++;
        }
        double chi = 0;
        for (int a = 0; a < x.sorten; a++) {
            double soll = ZUEGE * x.anzahl[a] / x.zahl;
            chi += (gezogen[a] - soll) * (gezogen[a] - soll) / soll;
        }
        double t = (chi - (x.sorten - 1)) / sqrt(2. * (x.sorten - 1));
        if (t > groesste) groesste = t;
        verteilt++;
    }
    snprintf(antwort, platz, "%d %d %d %d %.0f", fehler, luecken, angesagt, verteilt, groesste * 10);
}

static void pruefe(char *antwort, size_t platz) {
    const char *was = feld("probe");
    if (!strcmp(was, "loeser")) pruefe_loeser(antwort, platz);
    else if (!strcmp(was, "welten")) pruefe_welten(antwort, platz);
    else if (!strcmp(was, "hand")) {        // Handformel: blatt=kA,… als Kontra, ohne Ausspiel
        int k[12], n = karten(feld("blatt"), (int)strlen(feld("blatt")), k, 12);
        const Art *a = &ARTEN_TAFEL[1][NORMAL];
        snprintf(antwort, platz, "%.1f", hand_augen(a, 1, menge(a, k, n), 0, 0));
    } else if (!strcmp(was, "abrechnung")) { // fertiges Spiel: Punkte je Platz
        static Sicht s;
        lies_sicht(&s);
        uint64_t hand[4];
        const Art *a = &ARTEN_TAFEL[s.neunen][s.art];
        for (int p = 0; p < 4; p++) hand[p] = menge(a, s.gelegt[p], s.gelegtzahl[p]);
        Stand st;
        anfang(&s, hand, &st);
        for (int i = 0; i < s.zuegezahl; i++) spiele_nach(&st, &s.zuege[i]);
        for (int p = 0; p < 2; p++) st.ansage[p] = s.ansage[p];
        int wert = punkte(&st);
        snprintf(antwort, platz, "%d,%d,%d,%d", fuer_platz(&st, 0, wert), fuer_platz(&st, 1, wert),
                 fuer_platz(&st, 2, wert), fuer_platz(&st, 3, wert));
    }
}

#endif
