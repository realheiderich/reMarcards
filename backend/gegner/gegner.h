// Gemeinsames des Computergegners. Protokoll: BAUENTWURF.md, "Hintergrundprogramm".
#ifndef GEGNER_H
#define GEGNER_H
#include <stddef.h>
#include <stdint.h>

// ---------- Auftrag ----------
// Felder der Sicht als Text: Listen mit ",", Listen von Listen mit "/", Leerzeichen als "_".

const char *feld(const char *name);         // Wert oder "" (leer und fehlend sind gleich)
int feld_zahl(const char *name, int sonst);
// Teil i von s, getrennt durch "trenner"; Länge nach *n. NULL, wenn es ihn nicht gibt. "" hat keinen Teil, "a,,b" drei.
const char *teil(const char *s, char trenner, int i, int *n);
int teile(const char *s, char trenner);     // Zahl der Teile

// ---------- Uhr und Zufall ----------
double jetzt_ms(void);
extern double frist_ms;                     // Ende der Rechenzeit (jetzt_ms-Zeit); setzt gegner.c je Auftrag
int zeit_um(void);                          // Frist erreicht oder neue Zeile da. Kostet einen Systemaufruf: nur etwa alle 1.000 Knoten fragen
void saee(uint64_t saat);                   // gleiche Saat = gleiche Folge
uint32_t zufall(uint32_t n);                // gleichverteilt 0 … n-1
extern uint64_t knoten;                     // zählt jeder Löser hoch, für "messen"

// ---------- Je Spiel eine Datei ----------
typedef struct {
    const char *art;
    void (*zug)(char *antwort, size_t platz);       // eine Handlung als Text mit Leerzeichen, z. B. "spiele kD"
    void (*regeln)(char *antwort, size_t platz);    // alle erlaubten Handlungen, mit "," getrennt, Leerzeichen als "_"; nur für Tests
    void (*messen)(void);                           // rechnet feste Lagen durch und zählt knoten hoch; darf NULL sein
} Spiel;
extern const Spiel OFFIZIER, SECHS, SKAT, DOKO;

#endif
