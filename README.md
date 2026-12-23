# Resort Rivals

Ein deutschsprachiges Wirtschaftsbrettspiel für zwei bis vier Personen, die sich an einem Gerät abwechseln.

**[Resort-Rivals.html herunterladen](https://github.com/Philip222111/HotelGame/raw/refs/heads/main/Resort-Rivals.html)** und in einem aktuellen Browser öffnen. Die Datei enthält das ganze Spiel mit Bildern und Schriften. Sie benötigt keine Internetverbindung.

## Erste Partie

1. Über **Neues Spiel** die Personenzahl, Namen und Figuren wählen. Die jüngste Person kommt zuerst, danach alle weiteren im Uhrzeigersinn. Mit **Würfeln** auf dem Startbild beginnt direkt eine Viererpartie.
2. Die Figur zieht automatisch. Das Aktionsfeld zeigt die verfügbaren Entscheidungen. Tippe auf ein Hotel, um seine Besitzurkunde zu öffnen. Ziehe das 3D-Modell mit der Maus oder einem Finger, um es zu drehen und zu kippen. Ein Klick auf einen Spielernamen zeigt Vermögen, Immobilien und Statistik.
3. Ein Grundstück kaufen, auf einem späteren Baufeld Gebäude beantragen und an der gelben Linie oder mit einem Gratiseingang den Zugang zum Hotel sichern. Landet ein anderer Spieler am Eingang, würfelt er die Anzahl der Nächte aus.
4. Wer seine Rechnung nicht begleichen kann, muss versteigern. Die Anzeige wechselt dafür zur jeweils bietenden Person. Sobald nur eine Person übrig ist, erscheint die Auswertung.

Die Spielregeln und die Bedeutung der Felder sind auch im Spiel abrufbar. Es gibt einen automatischen lokalen Spielstand pro Browser und Speicherort. Das Starten einer neuen Partie ersetzt ihn. Bei gesperrtem lokalem Speicher oder im privaten Modus kann der Spielstand beim Schließen verloren gehen. Es gibt keine Synchronisation zwischen Geräten.

## 3D-Spielbrett

Der Weg, alle 36 Feldaktionen und die Positionen der Figuren verwenden dieselben Koordinaten. Die Modelle zeigen das vollständige Resort als Orientierung auf dem Brett. Die Besitzurkunde und die Sterne am Namensschild geben den tatsächlichen Ausbau an. Ohne WebGL 2 werden die Hotels als Illustrationen dargestellt. Alle Regeln und Bedienelemente bleiben verfügbar.

## Entwicklung

Für den Build werden Node.js 22 oder neuer und npm benötigt. Der optionale lokale Server verwendet Python 3.

```sh
npm ci
npm run build
npm start
```

Unter `http://localhost:3000` läuft die zuletzt gebaute Fassung. Der Build erzeugt `Resort-Rivals.html` und die identische Datei `dist/index.html`. Nach Änderungen die HTML-Datei neu bauen.

- `npm test` führt die Regeltests und vollständige simulierte Partien aus.
- `npm run test:browser` baut die Fassung und prüft die Bedienung mit Playwright. Bei Bedarf Chromium mit `npx playwright install chromium` installieren oder den ausführbaren Browser mit `CHROME_PATH` angeben.
- [ENGINE.md](ENGINE.md) dokumentiert die Preise, die Verteilung der Würfelseiten, das Spielfeld und die Zustandsübergänge. Die Werte sind erste Annahmen für die Spielbalance.
- Die Oberfläche liegt in `app.js`, `map.js`, `ui.js` und `style.css`. Die deutschen Spieltexte stehen in `rules.js`. Die Spielgrafiken in `art/` wurden für diese Fassung generiert.
- `layout.js` und `landscape.js` zeichnen die Landschaft und den Rundweg. `kit.js`, `hotels-a.js` und `hotels-b.js` erzeugen die Modellgeometrie. `models.js` rendert sie mit Three.js.

Die Lizenztexte von Nunito, Lilita One, Three.js und Lucide sind in der HTML-Datei enthalten.
