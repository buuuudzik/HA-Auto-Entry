# AutoEntry 0.1.1

[Polski](#polski) · [Deutsch](#deutsch) · [Español](#español) · [Français](#français) · [Italiano](#italiano) · [Português](#português)

Read-only gate, door and wicket monitoring for Home Assistant. Runs locally on amd64 and aarch64. No actuator commands.

[Install in Home Assistant](https://my.home-assistant.io/redirect/supervisor_add_addon_repository/?repository_url=https%3A%2F%2Fgithub.com%2Fbuuuudzik%2FHA-Auto-Entry)

![AutoEntry with simulated gate, door and wicket readings](screenshots/auto-entry.png)

1. Add this repository to the Home Assistant app store, install AutoEntry and start it. Open the panel and select **Add entrance**. Choose the contact state observed when physically closed.
2. Select a lock entity for a door or wicket. For a gate choose a blinking lamp and enter opening and closing times in seconds, or leave them blank for estimation. With the gate closed, fully open, wait at least 3 s, fully close and wait 3 s. Check the measured times in Edit. Explicit times override learned ones.
3. To register entities choose **Settings → Install integration and cards**, restart HA Core, then add AutoEntry in Devices & services. Register the optional dashboard resource below as a JavaScript module.
4. The panel is administrative. Cards check read access to all sources for each entry. Admin-only mode affects cards. HA entity permissions separately control the created sensors. Drag a settings backup into Settings to restore the configuration and learned times.

Lamp state changes within the last 3 seconds indicate movement, including a change to off. A constant signal times out. The final estimate uses the last edge. Only the closed contact confirms 100%. A full opening is inferred from elapsed time. The first out-and-back cycle may be partial, so verify calibration. After a restart away from the closed limit or an ambiguous reversal the percentage may be unavailable until the next closed limit. Never use this estimate as a safety interlock.

## Polski

[Zainstaluj w Home Assistant](https://my.home-assistant.io/redirect/supervisor_add_addon_repository/?repository_url=https%3A%2F%2Fgithub.com%2Fbuuuudzik%2FHA-Auto-Entry)

1. Dodaj repozytorium, zainstaluj i uruchom AutoEntry. Kliknij **Dodaj wejście**, wybierz typ, podaj nazwę i encję czujnika. W polu **Stan przy zamknięciu** wskaż wartość faktycznie widoczną w HA przy zamkniętym skrzydle. Domyślna wartość to `off`. Dla krańcówki aktywnej przy zamknięciu wybierz `on`.
2. **Drzwi i furtka** wymagają encji `lock.*`. Karta pokazuje stan skrzydła i zamka osobno. Otwarty kontakt ma pierwszeństwo, więc zaryglowane, lecz otwarte drzwi nie zostaną oznaczone jako zabezpieczone.
3. **Brama** wymaga lampki, która zmienia stan częściej niż co 3 s podczas ruchu. Każda zmiana stanu lampki podtrzymuje ruch przez 3 s. Zmiany samych atrybutów nie przedłużają tego czasu. Po zatrzymaniu pozycja jest korygowana do chwili ostatniej zmiany lampki.
4. Wpisz osobno czas pełnego otwarcia i zamknięcia w sekundach, np. 22 i 30. Aby wyznaczyć je automatycznie, zostaw pola puste. Rozpocznij od zamkniętej bramy, otwórz ją do końca, odczekaj co najmniej 3 s po ostatnim mignięciu, zamknij do końca i odczekaj kolejne 3 s. Wybierz **Edytuj** i sprawdź **Zmierzony cykl**. Możesz usunąć pomiar lub ręcznie zastąpić każdy z czasów.
5. Otwórz **Ustawienia → Zainstaluj integrację i karty**. Uruchom ponownie Home Assistant Core. W **Ustawienia → Urządzenia i usługi → Dodaj integrację** wybierz AutoEntry. Identyfikatory encji i przykładowy YAML znajdziesz w edycji wejścia. Dla kart dodaj poniższy zasób jako moduł JavaScript.
6. W ustawieniach pobierzesz kopię konfiguracji z wyuczonymi czasami. Aby ją przywrócić, przeciągnij plik do pola importu i potwierdź zastąpienie ustawień. Karty wymagają prawa odczytu wszystkich źródeł danego wejścia. Opcja **Widżety tylko dla administratorów** ogranicza karty. Prawa do samych encji ustawiasz w HA.

W integracji AutoEntry każda brama ma własne urządzenie z encjami **Stan** i **Pozycja bramy**. Pozycja oznacza procent zamknięcia od 0% (otwarta) do 100% (zamknięta).

**Ograniczenia.** Tylko czujnik zamknięcia potwierdza 100%. Wartość 0% wynika z czasu. Pierwszy cykl częściowy może zaniżyć wynik nauki. Bez krańcówki otwarcia nie da się potwierdzić pełnego otwarcia ani pewnie wykryć każdej zmiany kierunku. Po restarcie przy niezamkniętej bramie lub po niejednoznacznym ruchu procent może być niedostępny do kolejnego zamknięcia. Nie używaj oszacowania jako zabezpieczenia. Wersja 0.1.1 wyłącznie monitoruje wejścia.

## Home Assistant

Dashboard resource · Zasób dashboardu · JavaScript module

`/local/auto_entry/auto-entry.js`

```yaml
type: custom:auto-entry-system
```

```yaml
type: custom:auto-entry-zone
entry: brama_wjazdowa
```

| Example entity | Values |
| --- | --- |
| `sensor.auto_entry_brama_wjazdowa_status` | `closed`, `opening`, `opened`, `closing`, `moving`, `partial`, `not_closed`, `unknown` |
| `sensor.auto_entry_brama_wjazdowa_percent_closed` | Gate position, 0% open to 100% closed, unavailable when undetermined |
| `sensor.auto_entry_drzwi_status` | `opened`, `closed`, `locked`, `unlocked`, `locking`, `unlocking`, `opening`, `jammed`, `unknown` |

## Deutsch

[In Home Assistant installieren](https://my.home-assistant.io/redirect/supervisor_add_addon_repository/?repository_url=https%3A%2F%2Fgithub.com%2Fbuuuudzik%2FHA-Auto-Entry)

Repository hinzufügen, AutoEntry installieren und starten. Unter **Zugang hinzufügen** den Kontakt und den Zustand bei geschlossenem Zugang auswählen. Für Türen das Schloss, für Tore die Blinkleuchte wählen. Die letzte Änderung zählt 3 s als Bewegung. Öffnungs- und Schließzeiten eingeben oder leer lassen, vollständig öffnen, mindestens 3 s warten und vollständig schließen. Messung prüfen. Nur der Kontakt bestätigt 100 %. Ohne bekannte Richtung fehlt die Schätzung. Keine Steuerung. Unter Einstellungen Integration und Karten installieren, HA Core neu starten und AutoEntry hinzufügen. Die optionale JavaScript-Ressource und Karten stehen oben. Sicherungen lassen sich in den Einstellungen ablegen.

## Español

[Instalar en Home Assistant](https://my.home-assistant.io/redirect/supervisor_add_addon_repository/?repository_url=https%3A%2F%2Fgithub.com%2Fbuuuudzik%2FHA-Auto-Entry)

Añade el repositorio, instala e inicia AutoEntry. Elige el contacto y su estado de cierre. Usa una cerradura para puertas o una luz intermitente para portones. Cada cambio indica movimiento durante 3 s. Introduce los dos tiempos o deja los campos vacíos, abre totalmente, espera al menos 3 s y cierra por completo. Verifica los tiempos. Solo el contacto confirma el 100 %. Sin dirección conocida puede faltar la estimación. Solo lectura. Instala la integración y las tarjetas en Ajustes, reinicia HA Core y añade AutoEntry. Arriba encontrarás el recurso JavaScript y las tarjetas. Arrastra la copia a Ajustes para restaurarla.

## Français

[Installer dans Home Assistant](https://my.home-assistant.io/redirect/supervisor_add_addon_repository/?repository_url=https%3A%2F%2Fgithub.com%2Fbuuuudzik%2FHA-Auto-Entry)

Ajoutez le dépôt, installez et démarrez AutoEntry. Sélectionnez le contact et son état fermé. Pour une porte ou un portillon, choisissez la serrure. Pour un portail, choisissez le feu clignotant. Chaque changement indique un mouvement pendant 3 s. Saisissez les deux durées ou laissez les champs vides, ouvrez entièrement, attendez au moins 3 s puis fermez entièrement. Vérifiez la mesure. Seul le contact confirme 100 %. Sans direction connue, le pourcentage peut manquer. Lecture seule. Installez l’intégration et les cartes dans les réglages, redémarrez HA Core et ajoutez AutoEntry. La ressource JavaScript et les cartes figurent ci-dessus. Déposez la sauvegarde dans les réglages pour la restaurer.

## Italiano

[Installa in Home Assistant](https://my.home-assistant.io/redirect/supervisor_add_addon_repository/?repository_url=https%3A%2F%2Fgithub.com%2Fbuuuudzik%2FHA-Auto-Entry)

Aggiungi il repository, installa e avvia AutoEntry. Scegli il contatto e lo stato di chiusura. Seleziona la serratura per porte e cancelletti oppure la luce lampeggiante per cancelli. Ogni variazione indica movimento per 3 s. Inserisci i due tempi oppure lascia i campi vuoti, apri completamente, attendi almeno 3 s e chiudi del tutto. Verifica la misura. Solo il contatto conferma il 100 %. Se la direzione è incerta può mancare la stima. Sola lettura. Installa integrazione e schede nelle impostazioni, riavvia HA Core e aggiungi AutoEntry. Risorsa JavaScript e schede sono indicate sopra. Trascina il backup nelle impostazioni per ripristinarlo.

## Português

[Instalar no Home Assistant](https://my.home-assistant.io/redirect/supervisor_add_addon_repository/?repository_url=https%3A%2F%2Fgithub.com%2Fbuuuudzik%2FHA-Auto-Entry)

Adicione o repositório, instale e inicie o AutoEntry. Selecione o contacto e o estado fechado. Escolha a fechadura para portas e portões pedonais ou a luz intermitente para portões. Cada alteração indica movimento durante 3 s. Introduza os dois tempos ou deixe os campos vazios, abra totalmente, espere pelo menos 3 s e feche completamente. Confirme a medição. Apenas o contacto confirma 100 %. Sem direção conhecida a estimativa pode ficar indisponível. Só leitura. Instale a integração e os cartões nas definições, reinicie o HA Core e adicione o AutoEntry. Veja acima o recurso JavaScript e os cartões. Arraste a cópia para as definições para a restaurar.
