// Hintergrundprogramm: speichert für die Oberfläche (AppLoad), führt den Computergegner als eigenen Prozess und meldet
// Einschalttaste und Klapphülle, damit ein offenes Blatt zugedeckt ist, bevor das Tablet schläft.
// Protokoll: BAUENTWURF.md, "Hintergrundprogramm".

#define _GNU_SOURCE
#define _DARWIN_C_SOURCE
#include <errno.h>
#include <fcntl.h>
#include <poll.h>
#include <signal.h>
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <sys/ioctl.h>
#include <sys/socket.h>
#include <sys/stat.h>
#include <sys/un.h>
#include <sys/wait.h>
#include <time.h>
#include <unistd.h>
#ifdef __linux__
#include <sys/prctl.h>
#endif

#ifndef MSG_NOSIGNAL
#define MSG_NOSIGNAL 0
#endif

enum { EIN_MAX = 128 * 1024 };          // größtes Paket von der Oberfläche
enum { TEIL_MAX = 8000 };               // Dateiinhalt je Nachricht
enum { DATEI_MAX = 4 * 1024 * 1024 };
enum { TASTEN_MAX = 4 };
enum { AUFTRAG_MAX = 32 * 1024 };       // längste Zeile, die der Gegner annimmt
enum { ZEILE_MAX = 16 * 1024 };         // längste Antwort des Gegners
enum { STAU_MAX = 256 * 1024 };         // so viel Ungesendetes, dann wird der Gegner nicht mehr gelesen
#ifdef TEST_FD
enum { WARTEN_MS = 1000 };  // am Mac weckt das Verschwinden der Gegenseite poll nicht
#else
enum { WARTEN_MS = -1 };
#endif

#ifndef TEST_FD
static void schlafe_ms(int ms) {
    struct timespec t = { ms / 1000, (ms % 1000) * 1000000L };
    nanosleep(&t, NULL);
}

#endif

static void *speicher(void *alt, size_t n) {
    void *p = realloc(alt, n);
    if (!p) exit(1);
    return p;
}

static void stelle_fd_ein(int fd) {
    fcntl(fd, F_SETFD, FD_CLOEXEC);
    fcntl(fd, F_SETFL, fcntl(fd, F_GETFL) | O_NONBLOCK);
}

// ---------- Nachrichten an die Oberfläche ----------

struct paket { struct paket *weiter; size_t n; char daten[]; };
static struct paket *erstes, *letztes;
static size_t stau;
static int sock = -1;
static int sock_voll;   // ENOBUFS (nur Datagramm am Mac): kurz warten statt auf POLLOUT
static int sock_tot;    // Senden geht nicht mehr; schon Angekommenes wird noch ausgeführt

static void reihe_ein(const void *a, size_t na, const void *b, size_t nb) {
    struct paket *p = speicher(NULL, sizeof *p + na + nb);
    p->weiter = NULL;
    p->n = na + nb;
    memcpy(p->daten, a, na);
    if (nb) memcpy(p->daten + na, b, nb);
    if (letztes) letztes->weiter = p; else erstes = p;
    letztes = p;
    stau += p->n;
}

// Nachricht aus Vorspann und Inhalt; zusammen nie leer und < 32 KB.
static void sende2(int32_t typ, const char *a, size_t na, const char *b, size_t nb) {
    if (na + nb == 0 || sock_tot) return;
    int32_t kopf[2] = { typ, (int32_t)(na + nb) };
    reihe_ein(kopf, sizeof kopf, NULL, 0);
    reihe_ein(a, na, b, nb);
}

static void sende(int32_t typ, const char *text) {
    sende2(typ, text, strlen(text), NULL, 0);
}

static void schreibe_an_oberflaeche(void) {
    sock_voll = 0;
    while (erstes) {
        ssize_t r = send(sock, erstes->daten, erstes->n, MSG_NOSIGNAL);
        if (r < 0) {
            if (errno == EINTR) continue;
            if (errno == ENOBUFS) sock_voll = 1;
            else if (errno != EAGAIN && errno != EWOULDBLOCK) sock_tot = 1;
            return;
        }
        struct paket *p = erstes;
        erstes = p->weiter;
        if (!erstes) letztes = NULL;
        stau -= p->n;
        free(p);
    }
}

// ---------- Computergegner ----------

static pid_t gegner_pid = -1;
static int gegner_ein = -1, gegner_aus = -1;    // stdin und stdout
static char gegner_pfad[1024];
static char an_gegner[2 * AUFTRAG_MAX];
static size_t an_gegner_n;
static char zeile[ZEILE_MAX];
static size_t zeile_n;
static int zeile_zu_lang;
static int lief;                        // lief schon und wurde nicht gewollt beendet: nächster Start ist ein Neustart
static long long neustarts[3];          // Zeitpunkte der letzten Neustarts, 0 = frei

static long long uhr_ms(void) {
    struct timespec t;
    clock_gettime(CLOCK_MONOTONIC, &t);
    return t.tv_sec * 1000LL + t.tv_nsec / 1000000;
}

static int starte_gegner(void) {
    int ein[2], aus[2];
    if (pipe(ein)) return 0;
    if (pipe(aus)) {
        close(ein[0]);
        close(ein[1]);
        return 0;
    }
    pid_t eltern = getpid();
    pid_t pid = fork();
    if (pid == 0) {
        dup2(ein[0], 0);
        dup2(aus[1], 1);
        for (int fd = 3; fd < 1024; fd++) close(fd);    // auch Geerbtes, das entry nicht kennt
        signal(SIGPIPE, SIG_DFL);
#ifdef __linux__
        prctl(PR_SET_PDEATHSIG, SIGKILL);
        if (getppid() != eltern) _exit(1);
#else
        (void)eltern;
#endif
        execl(gegner_pfad, gegner_pfad, (char *)NULL);
        _exit(127);
    }
    close(ein[0]);
    close(aus[1]);
    if (pid < 0) {
        close(ein[1]);
        close(aus[0]);
        return 0;
    }
    gegner_pid = pid;
    gegner_ein = ein[1];
    gegner_aus = aus[0];
    stelle_fd_ein(gegner_ein);
    stelle_fd_ein(gegner_aus);
    lief = 1;
    return 1;
}

// Er merkt sich nichts Wichtiges: immer hart beenden und gleich einsammeln.
static void beende_gegner(void) {
    if (gegner_pid < 0) return;
    kill(gegner_pid, SIGKILL);
    while (waitpid(gegner_pid, NULL, 0) < 0 && errno == EINTR) {}
    close(gegner_ein);
    close(gegner_aus);
    gegner_pid = -1;
    gegner_ein = gegner_aus = -1;
    an_gegner_n = zeile_n = 0;
    zeile_zu_lang = 0;
}

// Höchstens 3 Neustarts in 60 s.
static int starte_neu(void) {
    beende_gegner();
    if (!lief) return starte_gegner();
    long long t = uhr_ms();
    for (int i = 0; i < 3; i++) {
        if (neustarts[i] && t - neustarts[i] < 60000) continue;
        neustarts[i] = t;
        return starte_gegner();
    }
    return 0;
}

// Unerwartet gestorben oder liest nicht mehr: "neu" heißt, der Auftrag muss noch einmal geschickt werden.
static void gegner_gestorben(void) {
    sende(104, starte_neu() ? "neu" : "aus");
}

// Liest, was da ist; jede Zeile wird eine Nachricht. Rückgabe 0: er hat seine Ausgabe geschlossen.
static int lies_gegner(void) {
    char puffer[4096];
    ssize_t r = read(gegner_aus, puffer, sizeof puffer);
    if (r < 0) return errno == EAGAIN || errno == EINTR;
    if (r == 0) return 0;
    for (ssize_t i = 0; i < r; i++) {
        if (puffer[i] == '\n') {
            if (!zeile_zu_lang) sende2(101, zeile, zeile_n, NULL, 0);
            zeile_n = 0;
            zeile_zu_lang = 0;
        } else if (zeile_n < sizeof zeile) {
            zeile[zeile_n++] = puffer[i];
        } else {
            zeile_zu_lang = 1;
        }
    }
    return 1;
}

static void schreibe_an_gegner(void) {
    while (an_gegner_n) {
        ssize_t r = write(gegner_ein, an_gegner, an_gegner_n);
        if (r < 0) {
            if (errno == EINTR) continue;
            if (errno != EAGAIN) an_gegner_n = 0;   // er ist weg: das merkt das Lesende
            return;
        }
        an_gegner_n -= (size_t)r;
        memmove(an_gegner, an_gegner + r, an_gegner_n);
    }
}

static void zum_gegner(const char *d, size_t n) {
    if (n == 0 || n >= AUFTRAG_MAX) return;
    if (gegner_pid < 0 && !starte_neu()) {
        sende(104, "aus");
        return;
    }
    size_t zusatz = d[n - 1] != '\n';
    if (an_gegner_n + n + zusatz > sizeof an_gegner) {
        gegner_gestorben();
        return;
    }
    memcpy(an_gegner + an_gegner_n, d, n);
    an_gegner_n += n;
    if (zusatz) an_gegner[an_gegner_n++] = '\n';
}

// ---------- Ablage ----------

static char ordner[1024];

static int name_gueltig(const char *s, size_t n) {
    if (n < 1 || n > 32) return 0;
    for (size_t i = 0; i < n; i++)
        if (!((s[i] >= 'a' && s[i] <= 'z') || (s[i] >= '0' && s[i] <= '9') || s[i] == '-')) return 0;
    return 1;
}

static void pfad_zu(char *ziel, size_t platz, const char *name, const char *endung) {
    snprintf(ziel, platz, "%s/%s%s", ordner, name, endung);
}

static void lege_ordner_an(void) {
    char p[sizeof ordner];
    memcpy(p, ordner, sizeof p);
    for (char *s = p + 1; *s; s++) {
        if (*s != '/') continue;
        *s = 0;
        mkdir(p, 0755);
        *s = '/';
    }
    mkdir(p, 0755);
}

// NULL, wenn nicht lesbar (errno ENOENT nur, wenn es sie nicht gibt); sonst mit free freigeben.
static char *lies_datei(const char *pfad, size_t *n, off_t max) {
    int fd = open(pfad, O_RDONLY | O_CLOEXEC);
    if (fd < 0) return NULL;
    struct stat st;
    if (fstat(fd, &st) || !S_ISREG(st.st_mode) || st.st_size > max) {
        close(fd);
        errno = EIO;
        return NULL;
    }
    char *d = speicher(NULL, (size_t)st.st_size + 1);
    size_t da = 0;
    while (da < (size_t)st.st_size) {
        ssize_t r = read(fd, d + da, (size_t)st.st_size - da);
        if (r < 0 && errno == EINTR) continue;
        if (r <= 0) break;
        da += (size_t)r;
    }
    close(fd);
    if (da < (size_t)st.st_size) {
        free(d);
        errno = EIO;
        return NULL;
    }
    d[da] = 0;
    *n = da;
    return d;
}

// Fehlt die Datei, ist sie unlesbar oder leer, gilt die vorige Fassung. NULL mit errno ENOENT nur, wenn es beide nicht gibt.
static char *lies_fassung(const char *name, size_t *n) {
    char p[1100];
    pfad_zu(p, sizeof p, name, "");
    char *d = lies_datei(p, n, DATEI_MAX);
    if (d && *n) return d;
    int grund = d ? 0 : errno;
    size_t alt_n = 0;
    pfad_zu(p, sizeof p, name, ".alt");
    char *alt = lies_datei(p, &alt_n, DATEI_MAX);
    if (!alt || (d && !alt_n)) {
        free(alt);
        if (grund && grund != ENOENT) errno = grund;
        return d;
    }
    free(d);
    *n = alt_n;
    return alt;
}

static int schreibe_alles(int fd, const char *d, size_t n) {
    while (n) {
        ssize_t r = write(fd, d, n);
        if (r < 0 && errno == EINTR) continue;
        if (r <= 0) return 0;
        d += r;
        n -= (size_t)r;
    }
    return 1;
}

static int schreibe_datei(const char *name, const char *d, size_t n) {
    char ziel[1100], neu[1100], alt[1100];
    pfad_zu(ziel, sizeof ziel, name, "");
    pfad_zu(neu, sizeof neu, name, ".neu");
    pfad_zu(alt, sizeof alt, name, ".alt");
    lege_ordner_an();
    int fd = open(neu, O_WRONLY | O_CREAT | O_TRUNC | O_CLOEXEC, 0644);
    if (fd < 0) return 0;
    int gut = schreibe_alles(fd, d, n) && fsync(fd) == 0;
    if (close(fd)) gut = 0;
    if (gut && rename(ziel, alt) && errno != ENOENT) gut = 0;
    if (gut && rename(neu, ziel)) gut = 0;
    if (!gut) {
        unlink(neu);
        return 0;
    }
    // Erst damit überstehen auch die Umbenennungen einen Stromausfall.
    fd = open(ordner, O_RDONLY | O_CLOEXEC);
    if (fd < 0) return 0;
    gut = fsync(fd) == 0;
    close(fd);
    return gut;
}

static void melde_gespeichert(const char *name, size_t n, int gut) {
    if (n > 100) n = 100;
    sende2(102, name, n, "\nfehler", gut ? 0 : 7);
}

static int naechstes_feld(const char **d, size_t *n, const char **feld, size_t *feld_n) {
    const char *e = memchr(*d, '\n', *n);
    if (!e) return 0;
    *feld = *d;
    *feld_n = (size_t)(e - *d);
    *n -= *feld_n + 1;
    *d = e + 1;
    return 1;
}

static long zahl(const char *s, size_t n) {
    long z = 0;
    if (n < 1 || n > 6) return -1;
    for (size_t i = 0; i < n; i++) {
        if (s[i] < '0' || s[i] > '9') return -1;
        z = z * 10 + (s[i] - '0');
    }
    return z;
}

// Das gerade in Teilen ankommende Speichern.
static struct {
    char name[33];
    long teil, von;     // nächster erwarteter Teil; von = 0: keins
    char *daten;
    size_t n;
} eingang;

static void speichern(const char *d, size_t n) {
    const char *name, *a, *b;
    size_t name_n, a_n, b_n;
    if (!naechstes_feld(&d, &n, &name, &name_n)) {
        melde_gespeichert(d, n, 0);
        return;
    }
    if (!name_gueltig(name, name_n) || !naechstes_feld(&d, &n, &a, &a_n) || !naechstes_feld(&d, &n, &b, &b_n)) {
        melde_gespeichert(name, name_n, 0);
        return;
    }
    long teil = zahl(a, a_n), von = zahl(b, b_n);
    if (teil == 0 && von > 0) {
        memcpy(eingang.name, name, name_n);
        eingang.name[name_n] = 0;
        eingang.teil = 0;
        eingang.von = von;
        eingang.n = 0;
    }
    if (!eingang.von || teil != eingang.teil || von != eingang.von || strlen(eingang.name) != name_n
        || memcmp(eingang.name, name, name_n) || eingang.n + n > DATEI_MAX) {
        eingang.von = 0;
        melde_gespeichert(name, name_n, 0);
        return;
    }
    eingang.daten = speicher(eingang.daten, eingang.n + n + 1);
    memcpy(eingang.daten + eingang.n, d, n);
    eingang.n += n;
    if (++eingang.teil < eingang.von) return;
    eingang.von = 0;
    melde_gespeichert(name, name_n, schreibe_datei(eingang.name, eingang.daten, eingang.n));
}

static void melde_geladen(const char *name, size_t name_n, int teil, int von, const char *d, size_t n) {
    char kopf[200];
    int k = snprintf(kopf, sizeof kopf, "%.*s\n%d\n%d\n", (int)name_n, name, teil, von);
    sende2(103, kopf, (size_t)k, d, n);
}

// Länge des Teils ab d: höchstens TEIL_MAX, nie mitten in einem UTF-8-Zeichen.
static size_t teil_laenge(const char *d, size_t rest) {
    if (rest <= TEIL_MAX) return rest;
    size_t n = TEIL_MAX;
    while (n > TEIL_MAX - 3 && ((unsigned char)d[n] & 0xC0) == 0x80) n--;
    return n;
}

// Schickt den Inhalt in Teilen; NULL: gibt es nicht.
static void sende_inhalt(const char *name, size_t name_n, const char *inhalt, size_t inhalt_n) {
    if (!inhalt) {
        melde_geladen(name, name_n > 100 ? 100 : name_n, 0, 0, NULL, 0);
        return;
    }
    int von = 0;
    size_t i = 0;
    do {
        i += teil_laenge(inhalt + i, inhalt_n - i);
        von++;
    } while (i < inhalt_n);
    i = 0;
    for (int teil = 0; teil < von; teil++) {
        size_t l = teil_laenge(inhalt + i, inhalt_n - i);
        melde_geladen(name, name_n, teil, von, inhalt + i, l);
        i += l;
    }
}

static void laden(const char *d, size_t n) {
    char name[33];
    size_t datei_n = 0;
    char *inhalt = NULL;
    errno = ENOENT;
    if (name_gueltig(d, n)) {
        memcpy(name, d, n);
        name[n] = 0;
        inhalt = lies_fassung(name, &datei_n);
    }
    if (!inhalt && errno != ENOENT) {
        melde_geladen(d, n, 0, 0, "fehler", 6);
        return;
    }
    sende_inhalt(d, n, inhalt, datei_n);
    free(inhalt);
}

// ---------- Einschalttaste und Klapphülle ----------

// Wie struct input_event des Kernels auf 64-Bit-Geräten.
struct ereignis { int64_t zeit[2]; uint16_t art, nummer; int32_t wert; };
enum { ART_TASTE = 1, ART_SCHALTER = 5, TASTE_AUS = 116, TASTE_SCHLAF = 142, SCHALTER_HUELLE = 0 };

static int tasten[TASTEN_MAX];
static int tasten_n;

static void nimm_taste(const char *pfad) {
    int fd = tasten_n < TASTEN_MAX ? open(pfad, O_RDONLY | O_NONBLOCK) : -1;
    if (fd < 0) return;
#ifndef TEST_FD
    // Nur Geräte mit Einschalttaste oder Schalter, nicht Finger und Stift.
    unsigned char arten[4] = { 0 }, nummern[96] = { 0 };
    ioctl(fd, _IOC(_IOC_READ, 'E', 0x20, sizeof arten), arten);
    ioctl(fd, _IOC(_IOC_READ, 'E', 0x20 + ART_TASTE, sizeof nummern), nummern);
    if (!(arten[0] >> ART_SCHALTER & 1) && !(nummern[TASTE_AUS / 8] >> TASTE_AUS % 8 & 1)) {
        close(fd);
        return;
    }
#endif
    stelle_fd_ein(fd);
    tasten[tasten_n++] = fd;
}

static void suche_tasten(void) {
#ifdef TEST_FD
    const char *pfad = getenv("KARTEN_TASTEN");
    if (pfad && *pfad) nimm_taste(pfad);
#else
    for (int i = 0; i < 16; i++) {
        char pfad[32];
        snprintf(pfad, sizeof pfad, "/dev/input/event%d", i);
        nimm_taste(pfad);
    }
#endif
}

static void lies_taste(int i) {
    struct ereignis e;
    ssize_t r;
    while ((r = read(tasten[i], &e, sizeof e)) == (ssize_t)sizeof e) {
        if (e.art == ART_TASTE && e.wert == 1 && (e.nummer == TASTE_AUS || e.nummer == TASTE_SCHLAF)) sende(105, "Taste");
        else if (e.art == ART_SCHALTER && e.nummer == SCHALTER_HUELLE) sende(105, "Hülle");
    }
    if (r < 0 && (errno == EAGAIN || errno == EWOULDBLOCK || errno == EINTR)) return;
    close(tasten[i]);       // Gerät weg
    tasten[i] = -1;
}

// ---------- Ablauf ----------

static volatile sig_atomic_t offen;     // die Oberfläche ist da

// Für werkzeuge/geraet.sh: endet nur bei geschlossener App, sonst risse es die Tablet-Oberfläche mit.
static void hoere_auf(int signal_nr) {
    (void)signal_nr;
    if (!offen) _exit(0);
}

static void verarbeite(int32_t typ, const char *d, size_t n) {
    char text[16];
    switch (typ) {
    case -1:
        exit(0);
    case -2:
        offen = 1;
        snprintf(text, sizeof text, "%d", tasten_n);
        sende(100, text);
        break;
    case -3:
        if (n == 1 && d[0] == '0') {
            offen = 0;
            beende_gegner();
            lief = 0;
        }
        break;
    case 1: zum_gegner(d, n); break;
    case 5:                     // hängt: die Oberfläche schickt den Auftrag selbst noch einmal
        if (!starte_neu()) sende(104, "aus");
        break;
    case 2: speichern(d, n); break;
    case 3: laden(d, n); break;
    }
}

// Liest ein Paket: abwechselnd Kopf und Inhalt.
static void lies_oberflaeche(void) {
    static char puffer[EIN_MAX];
    static int inhalt_folgt;
    static int32_t typ, laenge;
    struct iovec iov = { puffer, sizeof puffer };
    struct msghdr m = { 0 };
    m.msg_iov = &iov;
    m.msg_iovlen = 1;
    ssize_t r = recvmsg(sock, &m, 0);
    if (r < 0) {
        if (errno == EINTR) return;
        if (errno == ECONNRESET) {  // Gegenseite weg; was sie noch geschickt hat, bleibt lesbar
            sock_tot = 1;
            return;
        }
        if (!sock_tot && (errno == EAGAIN || errno == EWOULDBLOCK)) return;
        exit(0);
    }
    if (!inhalt_folgt) {
        if (r == 0) exit(0);                 // Verbindung zu
        if (r != 8) return;
        memcpy(&typ, puffer, 4);
        memcpy(&laenge, puffer + 4, 4);
        inhalt_folgt = 1;
        return;
    }
    // Das zweite Paket darf leer sein.
    inhalt_folgt = 0;
    if (r == 0 && laenge > 0) exit(0);
    if (m.msg_flags & MSG_TRUNC) return;
    verarbeite(typ, puffer, laenge <= 0 ? 0 : (size_t)r);
}

static int verbinde(const char *pfad) {
#ifdef TEST_FD
    if (strncmp(pfad, "fd:", 3)) return -1;
    int fd = atoi(pfad + 3);
    int gross = 256 * 1024;     // macOS erlaubt sonst nur 2 KB je Datagramm
    setsockopt(fd, SOL_SOCKET, SO_SNDBUF, &gross, sizeof gross);
    setsockopt(fd, SOL_SOCKET, SO_RCVBUF, &gross, sizeof gross);
    return fd;
#else
    struct sockaddr_un a = { 0 };
    a.sun_family = AF_UNIX;
    if (strlen(pfad) >= sizeof a.sun_path) return -1;
    strcpy(a.sun_path, pfad);
    for (int i = 0; i < 100; i++) {
        int fd = socket(AF_UNIX, SOCK_SEQPACKET, 0);
        if (fd < 0) return -1;
        if (!connect(fd, (struct sockaddr *)&a, sizeof a)) return fd;
        close(fd);
        schlafe_ms(20);
    }
    return -1;
#endif
}

int main(int argc, char **argv) {
    // 0 bis 2 müssen belegt sein, sonst geraten die Leitungen zum Gegner dorthin.
    int null = open("/dev/null", O_RDWR);
    while (null >= 0 && null <= 2) null = dup(null);
    if (null > 2) close(null);

    // Durch ein Signal sterben hieße für AppLoad Absturz: Dann räumt es doppelt ab und reißt die Tablet-Oberfläche mit,
    // beim Ausschalten startet das Tablet dadurch neu. Darum endet hier alles erst mit der Verbindung.
    signal(SIGTERM, SIG_IGN);
    signal(SIGUSR1, hoere_auf);
    signal(SIGPIPE, SIG_IGN);
    signal(SIGCHLD, SIG_DFL);   // könnte ignoriert geerbt sein, dann fände waitpid nichts
    const char *gegner = getenv("KARTEN_GEGNER");
    const char *strich = argc ? strrchr(argv[0], '/') : NULL;
    if (gegner && *gegner) snprintf(gegner_pfad, sizeof gegner_pfad, "%s", gegner);
    else if (strich) snprintf(gegner_pfad, sizeof gegner_pfad, "%.*s/gegner", (int)(strich - argv[0]), argv[0]);
    else snprintf(gegner_pfad, sizeof gegner_pfad, "./backend/gegner");
    atexit(beende_gegner);
    const char *daten = getenv("KARTEN_DATEN");
    snprintf(ordner, sizeof ordner, "%s", daten && *daten ? daten : "/home/root/.local/share/remarcards");

    if (argc < 2 || (sock = verbinde(argv[1])) < 0) {
        fprintf(stderr, "entry: keine Verbindung\n");
        return 1;
    }
    stelle_fd_ein(sock);
    suche_tasten();

    for (;;) {
        // Die Oberfläche wird immer gelesen: sonst warteten bei Stau beide Seiten aufeinander.
        struct pollfd p[3 + TASTEN_MAX] = {
            { sock, (short)(POLLIN | (erstes && !sock_voll ? POLLOUT : 0)), 0 },
            { an_gegner_n ? gegner_ein : -1, POLLOUT, 0 },
            { stau < STAU_MAX ? gegner_aus : -1, POLLIN, 0 },
        };
        for (int i = 0; i < tasten_n; i++) p[3 + i] = (struct pollfd){ tasten[i], POLLIN, 0 };
        if (poll(p, (nfds_t)(3 + tasten_n), sock_voll ? 5 : WARTEN_MS) < 0) {
            if (errno == EINTR) continue;
            exit(0);
        }
        for (int i = 0; i < tasten_n; i++) if (p[3 + i].revents) lies_taste(i);
        // Erst der Gegner: eine Nachricht der Oberfläche kann ihn beenden oder neu starten.
        if (p[1].revents) schreibe_an_gegner();
        if (p[2].revents && !lies_gegner()) gegner_gestorben();
        if (p[0].revents & POLLIN) lies_oberflaeche();
        else if (p[0].revents & (POLLHUP | POLLERR | POLLNVAL)) exit(0);
        schreibe_an_oberflaeche();
        while (sock_tot) lies_oberflaeche();    // endet dort
    }
}
