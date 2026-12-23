// Each pair supplies a heading and the body of one rules section.
export const rules = [
  [
    'So spielt ihr',
    '<p>Spielt zu zweit, zu dritt oder zu viert am selben Gerät. Alle starten mit 12.000 $. Wer am jüngsten ist, beginnt. Danach geht es im Uhrzeigersinn weiter.</p>' +
    '<p>Würfle, kaufe ein Grundstück und baue dort in einem späteren Zug ein Hotel. Setze einen <b>Eingang</b>, damit dir die anderen für ihre Übernachtungen Geld zahlen. Tippe auf ein Hotel, um Preise und Baupläne zu sehen. Ziehe mit dem Finger oder der Maus, um das 3D-Modell zu drehen.</p>' +
    '<p>Wer als Letztes zahlungsfähig bleibt, gewinnt.</p>'
  ],
  [
    'Bewegung und Extrazug',
    '<p>Deine Figur zieht so viele Felder weiter, wie du würfelst. Ist das Ziel besetzt, geht es bis zum nächsten freien Feld weiter. Überquerte Linien zählen auch dabei. Nur das letzte Feld löst eine Aktion aus.</p>' +
    '<p>Erst kommt die Feldaktion, dann eine mögliche Übernachtung. Begleiche alle Rechnungen, bevor du den Zug beendest. Hast du für die Bewegung eine <b>6</b> gewürfelt, darfst du danach noch einmal spielen.</p>'
  ],
  [
    'Grundstück kaufen oder übernehmen',
    '<p>Auf einem Kauffeld darfst du ein angrenzendes Grundstück kaufen. Gehört es schon jemandem, kannst du es zum Rückkaufpreis übernehmen, solange dort kein Gebäude steht. Der bisherige Eigentümer erhält das Geld und kann die Übernahme nicht ablehnen.</p>' +
    '<p>Du musst den Preis sofort bezahlen können. Schon das erste Gebäude schützt dein Grundstück vor einer Übernahme.</p>'
  ],
  [
    'Bauantrag und Bauwürfel',
    '<p>Auf einem Baufeld wählst du eines deiner Grundstücke, egal wo du stehst. Beantrage ein oder mehrere Gebäude in der Reihenfolge der Urkunde. Sobald du würfelst, ist der Antrag verbindlich.</p>' +
    '<p>Drei grüne Seiten bewilligen den Bau zum normalen Preis. <b>Rot</b> lehnt ihn ohne Kosten ab. Bei <b>H</b> baust du gratis. Bei <b>2×</b> musst du den doppelten Betrag zahlen, auch wenn du dafür ein Hotel versteigern musst.</p>'
  ],
  [
    'Gratisbau und Freizeiteinrichtungen',
    '<p>Auf einem Gratisbaufeld bekommst du das nächste Gebäude eines deiner Resorts ohne Bauwürfel. Stehen dort schon alle Gebäude, kannst du stattdessen die Freizeiteinrichtung gratis errichten.</p>' +
    '<p>Sobald alle Gebäude stehen, kannst du die Freizeiteinrichtung ab dem folgenden Zug direkt kaufen. Das geht vor dem Würfeln oder am Zugende, auch für mehrere Hotels. Mit jeder Stufe steigt der Preis pro Nacht.</p>'
  ],
  [
    'Gelbe Linie und Eingänge',
    '<p>Überquerst du die gelbe Linie, darfst du für jedes eigene Hotel mit mindestens einem Gebäude je einen Eingang kaufen. Auf einem Gratiseingangsfeld darfst du zusätzlich einen einzigen Eingang kostenlos setzen.</p>' +
    '<p>Wähle ein freies Nachbarfeld des Hotels. Das Startfeld und die Felder 8, 18 und 26 sind gesperrt. Jedes Feld kann nur zu einem Hotel führen. So kannst du der Konkurrenz einen Platz wegschnappen. Insgesamt gibt es 30 Eingänge.</p>'
  ],
  [
    'Übernachten und bezahlen',
    '<p>Landest du an einem fremden Eingang, würfelst du für die Anzahl der Nächte. Die Urkunde zeigt den Gesamtpreis für die aktuelle Ausbaustufe. Das Geld geht an den Hotelbesitzer. Eine 6 bringt hier keinen Extrazug.</p>' +
    '<p>An eigenen Eingängen und beim Vorbeiziehen zahlst du nichts.</p>'
  ],
  [
    'Auktionen bei Geldmangel',
    '<p>Reicht dein Geld für eine Rechnung nicht, wählst du eine eigene Immobilie zur Auktion. Die anderen können sich überbieten oder für diese Auktion aussteigen. Das höchste Gebot gewinnt das ganze Resort samt Eingängen. Ohne Gebot wird es abgerissen und das Land geht zurück an die Bank.</p>' +
    '<p>Der Erlös deckt zuerst deine Schulden. Reicht er nicht, versteigerst du weiter. Versteigerst du das Grundstück deines offenen Bauantrags, entfällt dieser Bau samt Kosten.</p>'
  ],
  [
    'Rote Linie und Spielende',
    '<p>Jedes Mal, wenn du die rote Linie überquerst, bekommst du 2.000 $ von der Bank. <b>Zu zweit entfällt das Einkommen</b>, auch wenn ihr zu zweit gestartet seid.</p>' +
    '<p>Du scheidest aus, wenn du trotz aller Auktionen deine Schulden nicht zahlen kannst oder weder Bargeld noch Grundstücke besitzt. Wer übrig bleibt, wird Ultimate Resort Tycoon.</p>'
  ]
]

// Indexed by the same hotel IDs as the property deeds.
export const descriptions = [
  [
    'The Underwater Kingdom',
    'Hinter den Glaskuppeln der Malediven gleiten Mantarochen durchs Riff. Wer den teuren Ausbau finanziert, kann hier später besonders hohe Zimmerpreise verlangen.'
  ],
  [
    'The Golden Oasis',
    'Goldene Kuppeln spiegeln sich in den Wasserbecken des Wüstenpalasts. Plane für fünf Gebäude genug Geld ein, um am Ende königliche Einnahmen zu erzielen.'
  ],
  [
    'The Inferno Retreat',
    'Unter den Terrassen aus schwarzem Vulkangestein glüht die Lava. Nach drei Gebäuden kannst du die Thermalwelt mit ihren heissen Quellen eröffnen.'
  ],
  [
    'The Frozen Crown',
    'Durch die Dächer der Glasiglus leuchten die Polarlichter. Drei Ausbaustufen mit moderaten Baukosten lassen dir Spielraum für weitere Grundstücke.'
  ],
  [
    'The Hidden Paradise',
    'Holzstege verbinden die Wasservillen über der Lagune. Ein einziges Gebäude genügt für den schnellen Start, doch die Zimmerpreise bleiben überschaubar.'
  ],
  [
    'The City Above the Clouds',
    'Gläserne Brücken verbinden die Hoteltürme hoch über den Wolken. Mit jedem neuen Turm steigen die Einnahmen, also halte Geld für den nächsten Ausbau bereit.'
  ],
  [
    'The Lost Jungle Empire',
    'Zwischen Baumhäusern und Wasserfällen führt ein Pfad zur goldenen Pyramide. Verteile die Kosten der fünf Gebäude auf mehrere Bauanträge, um das Risiko zu begrenzen.'
  ],
  [
    'The Cosmic Sanctuary',
    'Leuchtende Ringe kreisen um die Suiten auf der künstlichen Pazifikinsel. Drei kostspielige Gebäude bringen dich schnell in die oberste Preisklasse.'
  ]
]
