# Regeln und Spielzustand

Die Spiellogik liegt vollständig in [engine.js](engine.js). Die Datei braucht weder den Browser noch einen Server. Ein Spielstand lässt sich mit `JSON.stringify` und `JSON.parse` speichern und wiederherstellen.

## Festlegungen für die Browserfassung

- Die jüngste Person wird an die erste Stelle gesetzt. Die Reihenfolge der Namen legt die Zugfolge fest. Nur beim Start dürfen mehrere Figuren zusammenstehen.
- Der Rundkurs hat 36 Felder, darunter 18 Kauffelder, 10 Baufelder, 4 Gratisgebäude, 3 Gratiseingänge und das Startfeld. Im Array `board` beginnt der Kurs bei 0 unten links und führt im Uhrzeigersinn nach oben.
- Die rote Linie liegt vor Feld 0, die gelbe vor Feld 18. Beide zählen auch beim Überspringen besetzter Felder. Auf Feld 18 folgt nach dem Kaufangebot noch der Gratiseingang.
- Auf den vier Sonderfeldern 0, 8, 18 und 26 sind Eingänge gesperrt. Von den übrigen 32 Feldern lassen sich höchstens 30 gleichzeitig belegen. An acht Übergängen konkurrieren je zwei Resorts um dasselbe Feld.
- Der Bauwürfel hat drei grüne Seiten und jeweils eine Seite für Rot, H und 2×. Ein Antrag darf das verfügbare Bargeld überschreiten. Der Bau wird erst nach vollständiger Zahlung verbucht. Die kostenlose H-Seite erfüllt den Antrag sofort.
- Freizeiteinrichtungen sind ab dem nächsten Zug vor dem Bewegungswurf oder am Ende des Zugs kaufbar. Ein freiwilliger Extrazug gilt als neuer Zug. Auch ein Gratisgebäude darf die letzte Ausbaustufe finanzieren.
- Bei einer Auktion bietet zuerst die nächste aktive Person nach dem Verkäufer. Gebote sind ganze Dollarbeträge und müssen das Höchstgebot übertreffen. Passen gilt für die laufende Auktion. Das Höchstgebot gewinnt, sobald alle anderen gepasst haben. Bei einem einzigen Interessenten genügt dessen erstes Gebot.
- Nach einem Verkauf deckt der Erlös sofort die Rechnung, sofern er zusammen mit dem Bargeld reicht. Sonst folgt die nächste Auktion. Erst wenn keine Immobilien mehr vorhanden sind, erhält ein Gläubiger das verbleibende Bargeld als Teilzahlung. Der Schuldner scheidet aus. Beim Verkauf oder der Auflösung des beantragten Baugrundstücks erlischt die zugehörige Baupflicht.
- In der Wertung ergibt sich das Gesamtvermögen aus Bargeld und den regulären Listenpreisen aller eigenen Grundstücke, Gebäude, Freizeiteinrichtungen und Eingänge. Der gezahlte Auktionspreis oder ein günstiger Bauwurf verändert den Listenwert nicht. Die Rangfolge ergibt sich allein aus der Reihenfolge des Ausscheidens.

## Preise

Die konkreten Werte sind ein erster Vorschlag für die Spielbalance. Alle Kosten und Übernachtungspreise stehen im Array `hotels`. Die letzte Zahl einer Reihe gehört jeweils zur Freizeiteinrichtung. Die Rechnung beträgt die Anzahl der Nächte mal den Preis der erreichten Stufe. Unbebautes Land wirft keinen Ertrag ab.

| Resort | Land | Rückkauf | Eingang | Baukosten in Reihenfolge | Preise pro Nacht |
|---|---:|---:|---:|---|---|
| Abyssara | 2.800 | 4.200 | 550 | 1.400 / 1.700 / 2.100 / 2.400 / 1.900 | 250 / 500 / 800 / 1.200 / 1.750 |
| Sol'Zahara | 3.000 | 4.500 | 600 | 1.300 / 1.500 / 1.800 / 2.200 / 2.500 / 2.000 | 250 / 450 / 700 / 1.000 / 1.400 / 2.000 |
| Volcán Noctis | 1.800 | 2.700 | 350 | 1.000 / 1.200 / 1.500 / 1.000 | 250 / 450 / 750 / 1.000 |
| Aurora Elysium | 1.600 | 2.400 | 300 | 900 / 1.100 / 1.300 / 900 | 200 / 400 / 650 / 900 |
| Kai'Loa | 1.000 | 1.500 | 200 | 1.000 / 700 | 250 / 400 |
| Skyvana | 2.200 | 3.300 | 450 | 1.100 / 1.300 / 1.600 / 2.000 / 1.400 | 200 / 400 / 650 / 950 / 1.350 |
| Xanthara | 1.700 | 2.550 | 350 | 800 / 950 / 1.150 / 1.350 / 1.600 / 1.250 | 150 / 300 / 500 / 700 / 950 / 1.300 |
| Lunara | 2.400 | 3.600 | 500 | 1.400 / 1.750 / 2.100 / 1.500 | 300 / 550 / 900 / 1.300 |

## Schnittstelle

```js
import { createGame, actions, act } from './engine.js'

const game = createGame(['Ada', 'Finn'])
act(game, { type: 'roll' }, () => 0) // Würfelt eine Eins
console.log(actions(game)) // Kauf von Xanthara oder Verzicht
act(game, { type: 'buy', hotel: 6 })
act(game, { type: 'end' })
```

`actions(game)` liefert alle zulässigen Aktionen. Bei Geboten gibt es das kleinste zulässige Gebot an. `act(game, action, rng)` aktualisiert den übergebenen Zustand und lehnt ungültige Aktionen mit einem Fehler ab. Für deterministische Tests kann eine Zufallsfunktion Werte im Bereich von 0 einschließlich bis 1 ausschließlich liefern. Standard ist `Math.random`.

| Phase | Aktionen | Bedeutung |
|---|---|---|
| `roll` | `roll`, `leisure` | Bewegen oder vorab Freizeit kaufen |
| `yellow` | `entry`, `skip` | Pro Hotel höchstens ein Eingang |
| `buy` | `buy`, `skip` | Grundstück kaufen oder übernehmen |
| `build` | `build`, `skip` | Verbindlichen Bauantrag würfeln |
| `freeBuild` | `freeBuild`, `skip` | Eine Stufe gratis |
| `freeEntry` | `entry`, `skip` | Einen Eingang gratis setzen |
| `stay` | `stay` | Nächte würfeln und Rechnung fällig stellen |
| `debt` | `auction` | Eine Immobilie zur Versteigerung auswählen |
| `auction` | `bid`, `pass` | Gebot für `auction.bidder` abgeben oder passen |
| `end` | `leisure`, `end`, `extra` | Freizeit kaufen, Zug abgeben oder bei einer Sechs weiterspielen |
| `over` | keine | Endstand in `ranking`, Sieger in `winner` |

Alle Personen, Hotels und Felder sind ab null nummeriert. `current` bleibt während einer Auktion die verschuldete Person. `entries[feld]` enthält eine Hotelnummer oder `null`. Der Inhaber ergibt sich aus `properties[hotel].owner`. So wechseln bei einem Verkauf alle Eingänge mit der Urkunde. `rate(game, hotel)` gibt den Nachtpreis an, `wealth(game, person)` den Vermögenswert. `log` enthält bis zu 160 Einträge, die neueste Meldung zuerst.

Die Statistik zählt Erwerbe einschließlich Übernahmen und Auktionen. Bau- und Eintrittszähler erfassen die eigenen Aktionen während der ganzen Partie, auch wenn ein Hotel später verkauft wird. Einnahmen und Ausgaben für Übernachtungen erfassen tatsächlich gezahlte Beträge.
