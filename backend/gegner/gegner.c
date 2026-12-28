// Computergegner als eigener Prozess: liest Aufträge von stdin, antwortet auf stdout.
// Kennt nur, was in der Zeile steht, also die Sicht eines Platzes.
#define _GNU_SOURCE
#define _DARWIN_C_SOURCE
#include "gegner.h"
#include <errno.h>
#include <poll.h>
#include <signal.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <time.h>
#include <unistd.h>

double frist_ms;
uint64_t knoten;

double jetzt_ms(void) {
    struct timespec t;
    clock_gettime(CLOCK_MONOTONIC, &t);
    return (double)t.tv_sec * 1000 + (double)t.tv_nsec / 1e6;
}

// ---------- Zeilen ----------

static char puffer[32768];
static size_t voll;

static int zeile_da(void) {
    if (memchr(puffer, '\n', voll)) return 1;
    struct pollfd p = { 0, POLLIN, 0 };
    return poll(&p, 1, 0) > 0;
}

int zeit_um(void) {
    return jetzt_ms() >= frist_ms || zeile_da();
}

// Nächste Zeile ohne Zeilenende nach z; endet mit der Verbindung. Eine zu lange Zeile fällt weg.
static void lies_zeile(char *z, size_t platz) {
    int verwerfen = 0;
    for (;;) {
        char *e = memchr(puffer, '\n', voll);
        if (e) {
            size_t n = (size_t)(e - puffer), gut = !verwerfen && n < platz;
            memcpy(z, puffer, gut ? n : 0);
            z[gut ? n : 0] = 0;
            voll -= n + 1;
            memmove(puffer, e + 1, voll);
            return;
        }
        if (voll == sizeof puffer) {
            voll = 0;
            verwerfen = 1;
        }
        ssize_t r = read(0, puffer + voll, sizeof puffer - voll);
        if (r < 0 && errno == EINTR) continue;
        if (r <= 0) exit(0);
        voll += (size_t)r;
    }
}

// ---------- Felder ----------

enum { FELDER_MAX = 64 };
static struct { char *name, *wert; } felder[FELDER_MAX];
static int felder_n;

static void zerlege(char *z) {
    felder_n = 0;
    for (char *w = strtok(z, " "); w && felder_n < FELDER_MAX; w = strtok(NULL, " ")) {
        char *g = strchr(w, '=');
        if (!g) continue;
        *g = 0;
        felder[felder_n].name = w;
        felder[felder_n++].wert = g + 1;
    }
}

const char *feld(const char *name) {
    for (int i = 0; i < felder_n; i++) if (!strcmp(felder[i].name, name)) return felder[i].wert;
    return "";
}

int feld_zahl(const char *name, int sonst) {
    const char *w = feld(name);
    return *w ? atoi(w) : sonst;
}

const char *teil(const char *s, char trenner, int i, int *n) {
    if (!*s) return NULL;
    for (; i > 0; i--) {
        s = strchr(s, trenner);
        if (!s) return NULL;
        s++;
    }
    const char *e = strchr(s, trenner);
    *n = (int)(e ? (size_t)(e - s) : strlen(s));
    return s;
}

int teile(const char *s, char trenner) {
    if (!*s) return 0;
    int n = 1;
    for (; *s; s++) n += *s == trenner;
    return n;
}

// ---------- Zufall ----------

static uint64_t stand;

void saee(uint64_t saat) {
    stand = saat;
}

static uint64_t naechste(void) {      // splitmix64
    uint64_t z = stand += 0x9E3779B97F4A7C15u;
    z = (z ^ z >> 30) * 0xBF58476D1CE4E5B9u;
    z = (z ^ z >> 27) * 0x94D049BB133111EBu;
    return z ^ z >> 31;
}

uint32_t zufall(uint32_t n) {
    return (uint32_t)((naechste() >> 32) * n >> 32);
}

// ---------- Ablauf ----------

static const Spiel *const SPIELE[] = {
#ifndef OHNE_OFFIZIER
    &OFFIZIER,
#endif
#ifndef OHNE_SECHS
    &SECHS,
#endif
#ifndef OHNE_SKAT
    &SKAT,
#endif
#ifndef OHNE_DOKO
    &DOKO,
#endif
    NULL };

static const Spiel *spiel(void) {
    for (int i = 0; SPIELE[i]; i++) if (!strcmp(SPIELE[i]->art, feld("art"))) return SPIELE[i];
    return NULL;
}

int main(void) {
    static char z[sizeof puffer], antwort[8192];
    signal(SIGTERM, SIG_IGN);       // endet mit der Verbindung, siehe BAUENTWURF, "Fallen"
    signal(SIGPIPE, SIG_IGN);
    setvbuf(stdout, NULL, _IOLBF, 0);
    for (;;) {
        lies_zeile(z, sizeof z);
        long nr, ms;
        unsigned long long saat;
        if (sscanf(z, "zug %ld %ld %llu ", &nr, &ms, &saat) == 3) {
            frist_ms = jetzt_ms() + (double)ms;
            zerlege(z);
            saee(saat);
            const Spiel *s = spiel();
            antwort[0] = 0;
            if (s) s->zug(antwort, sizeof antwort);
            printf("zug %ld %s\n", nr, antwort[0] ? antwort : "-");
        } else if (sscanf(z, "regeln %ld ", &nr) == 1) {
            zerlege(z);
            const Spiel *s = spiel();
            antwort[0] = 0;
            if (s) s->regeln(antwort, sizeof antwort);
            printf("regeln %ld %s\n", nr, antwort);
        } else if (!strcmp(z, "messen")) {
            for (int i = 0; SPIELE[i]; i++) {
                if (!SPIELE[i]->messen) continue;
                knoten = 0;
                double start = jetzt_ms();
                frist_ms = start + 5000;
                saee(1);
                SPIELE[i]->messen();
                printf("messen %s %.0f\n", SPIELE[i]->art, (double)knoten * 1000 / (jetzt_ms() - start));
            }
        }                               // "halt" unterbricht schon durch sein Ankommen
        if (ferror(stdout)) return 0;
    }
}
