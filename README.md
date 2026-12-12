# Lichthaus-Generator

Ein Generator für schlichte Lichthäuser zum 3D-Drucken: kleine Häuser ohne Boden, unten offen, in die man ein
LED-Teelicht stellt. Er läuft ganz im Browser, ohne Installation und ohne Server. Das Ergebnis lädt man als STL
herunter und slict es wie gewohnt.

*A browser-based generator for simple 3D-printable lantern houses (open bottom, for an LED tea light). Adjust size,
roof, floors, windows, door and chimney, then download an STL. The interface is in German.*

## Was man einstellen kann

- Breite, Tiefe, Traufhöhe, Wandstärke (0,8 bis 2,0 mm, passend zu 2 bis 5 Linien einer 0,4er Düse), 1 bis 6 Stockwerke
- Dach: Sattel-, Walm-, Krüppelwalm-, Mansard-, Pult- oder Flachdach, Neigung, Giebel vorn/hinten oder seitlich
- Fenster: Rechteck, Rundbogen, Spitzbogen, rund, Herz oder Stern, mit Sprossen. Die Anzahl je Wand und Stockwerk steht in einer Tabelle
- Giebelmotiv, Tür bis zum Boden, Dachfenster, Kamin (eckig oder rund, auf Wunsch hohl) und eine Lochreihe am Sockel
- Vorlagen, Rückgängig, Einstellungen als Datei sichern und laden, 3D-Vorschau mit Lichtmodus
- Bearbeiten in der Vorschau: Fenster, Giebelmotive und Tür antippen und mit Finger oder Maus verschieben, neue Fenster setzen, löschen, Form und Größe je Fenster ändern

Was nicht passt, lässt der Generator weg und nennt es. Ist das Dach flacher als 45°, setzt er innen eine 45°-Decke,
damit das Haus ohne Stützen druckt.

## Benutzen

- `index.html` im Browser öffnen (braucht `kern.js` im selben Ordner) oder das Repository mit GitHub Pages veröffentlichen.
- Eine einzelne Datei zum Weitergeben baut `python bauen.py lichthaus-generator.html`.

## Drucken

Aufrecht auf die offene Unterseite stellen, ohne Stützen. 0,2 mm Lagen, Wandlinien passend zur Wandstärke
(1,6 mm = 4 Linien), dann leuchtet die Wand gleichmäßig. Weißes PLA wirkt am schönsten.

**Nur LED-Teelichter verwenden, keine echten Kerzen.** PLA wird ab etwa 55 °C weich.

## Aufbau

- `kern.js`: Geometrie. Außen- und Innenkörper sind konvexe Körper aus Halbräumen. Fenster und Türen werden als
  Tunnel durch die Wand direkt ins Netz gebaut, ohne CSG. Jede Kante gehört genau zwei Dreiecken.
- `index.html`: Oberfläche und WebGL-Vorschau.
- `test/test.js`: Selbsttest mit allen Vorlagen und 400 Zufallshäusern. Prüft, ob das Netz dicht ist und das Volumen
  zur Rechnung passt. Aufruf `node test/test.js [Ordner für STL]`.

## Lizenz

MIT, siehe [LICENSE](LICENSE). Die Triangulierung ist nach [earcut](https://github.com/mapbox/earcut) von Mapbox
angepasst und steht unter der ISC-Lizenz, siehe [THIRD_PARTY.md](THIRD_PARTY.md).
