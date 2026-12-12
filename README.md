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
- Vorlagen (auch Fachwerkhaus und Holzhaus), Rückgängig, Einstellungen als Datei sichern und laden (Knöpfe oben neben dem Export), einklappbare Bereiche, helles und dunkles Design
- 3D-Vorschau zum Drehen, Zoomen und Verschieben (rechte Maustaste, Umschalt oder zwei Finger), 3D-Maus von 3Dconnexion über WebHID in Chrome und Edge
- Lichtmodus: Die Wände leuchten durch, dickere Wände und Reliefs erscheinen dunkler, innere Details zeigen sich als Schatten
- Bearbeiten in der Vorschau: Fenster, Giebelmotive, Dachfenster, Tür, Kamin und LED-Teelicht antippen und mit Finger oder Maus verschieben, neue Fenster setzen, löschen, Größe am Griff ziehen. Beim Ziehen rasten Fenster an anderen ein, auch über Eck, rosa Linien zeigen woran
- Zwei Fenstertypen (A und B) je Stockwerk oder je Fenster
- Boden mit rundem Ausschnitt für ein LED-Teelicht, das Teelicht lässt sich in der Vorschau zeigen und verschieben (nur LED, keine echte Kerze)
- Runde Hausecken, Radius je Ecke einstellbar (0 = eckig), dazu runde Dachkanten an Traufe, Ortgang, First und Graten
- Kamin mit Spitze (Pyramide oder Kegel). Am Dachrand rastet er ein; zieht man ihn über die Außenwand hinaus, läuft er außen an der Wand vom Boden bis über das Dach, hohl mit Durchbruch in die Wand, damit er mitleuchtet
- Details außen als Relief oder innen als Schatten: Fachwerk je Stockwerk, Stürze, Blumenkästen, dazu Treppe und Dachrinne, das Fallrohr ist abschaltbar und verschiebbar
- Fachwerk nach Eifeler Art, das den Fenstern folgt: Ständer an den Ecken und neben jeder Öffnung, Riegel auf Brüstungs- und Sturzhöhe rund ums Haus, Streben in freien Feldern, Fachwerk im Giebel
- Ziegelsteine je Stockwerk, im Fachwerk als Ausfachung, um runde Fenster stufenweise gesetzt, auf Wunsch mit zufälligen hellen (flacheren) Steinen, und Dachmuster: Dachziegel, Schindeln (Biberschwanz), Rillen waagrecht oder senkrecht
- Holzbretter je Stockwerk und im Giebel: waagrecht als Stülpschalung mit zufälligen Stößen, senkrecht mit Fuge oder gestaffelt (vorn, hinten, vorn …)
- Giebelmotive mit einstellbaren Sprossen wie bei den Fenstern
- Alle Reliefs sind oben und unten 45° angeschrägt und drucken ohne Stützen, unter dem Dach wachsen sie keilförmig aus der Dachfläche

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
