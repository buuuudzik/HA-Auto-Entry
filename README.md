# AutoEntry 0.3.17

The 0.3.17 app and dashboard cards work with Core integration 0.3.16. Refresh the dashboard after updating from 0.3.16.

**On-demand cameras.** Select cameras in entrance settings. The camera button opens a live, muted overlay with up to two cameras side by side. Switch to **Every 5 s** for slow connections. Both the overlay and widget settings remember this choice locally for each account and entrance. Close the overlay or hide the tab to stop playback and refreshes. The still timestamp shows retrieval time. Images may be delayed.

**Open / Stop / Close** appears in gate settings and on the card when calibration is needed. It sends one pulse to a cyclic gate. If the next direction is unknown, open **Calibrate position**. Watch the entire travel area and confirm each pulse only when clear. The guide never starts motion by itself. A stationary gate with a confirmed closed contact restores the reference position. The next observed opening can start the full autoclose timer. Reinstall the integration and cards, restart Home Assistant Core and refresh the browser after updating.

**Phone alerts** are opt-in per entrance. Enter separate Android and iOS mobile_app actions. Choose command or detected motion for the first alert. Only the open gate or unlocked lock status confirms success. Closing problems can be enabled independently. AutoEntry clears the warning two seconds before a scheduled retry. Alerts never initiate another attempt.

**Block for 1 h** and **Disable for today** inhibit all AutoEntry actuation for one entrance, including STOP, dashboard actions and command selects. They do not halt an already moving gate. Administrators can resume from the card. Deadlines survive restarts. Today ends at midnight in Home Assistant time.

**Weekly schedule** holds a gate open or a lock unlocked during selected 15-minute slots. Select a weekday, set a range and press OPENED or Clear range. Copying replaces the selected day. Undo is available before saving. Blank slots restore normal automation.

**Car events require GeoTrigger 0.8.4 or newer and both updated Core integrations.** Select **By event** for a car or its place and expand **Car events** in each entrance. A place covers every linked car. Avoid selecting both the place and the same car. Settings are per source and entrance. Close-only suppresses all open actions. Default gates open on P → D/R at home or approach and close on parking or departure. A new open cancels the 15 s departure delay. Default doors lock on departure and unlock only on a live D/R → P after a recognized arrival inside. A car parked outside must be in the near ring. GPS cannot distinguish two sides of the gate inside one zone. Tracker pairs retain the original level behavior.

With GeoTrigger 0.8.5, the arrival rule also applies when an occupied car shifts P → D/R after parking in **Near** and fresh GPS confirms it is approaching. A resumed arrival opens only a confirmed closed, stationary gate. Door rules are unchanged. Update both add-ons and Core integrations, then restart Home Assistant Core.

Cards show the gate lamp on the right post and the lock on closed doors. Dashboard cards omit the text status line. A moving gate shows its percentage in the top-right corner of the scene. Motion can pause or reset autoclose. The full delay starts once the block clears.
The **Car control** badge appears only when enabled.

[Polski](#polski) · [Deutsch](#deutsch) · [Español](#español) · [Français](#français) · [Italiano](#italiano) · [Português](#português)

Local gate, door and wicket control for Home Assistant on amd64 and aarch64. New zones and zones migrated from 0.1.x start with control and autoclose disabled. For 0.3.16 reinstall the integration and cards, restart Home Assistant Core and refresh the dashboard. Each entrance has a command selector. Gates accept `open`, `stop`, `close` and `step`. Locks accept `open` (unlock) and `close` (lock). Accepted dashboard commands also update the command selector. Acknowledgements ending in `_received` do not confirm physical movement. GeoTrigger holds override conflicting user commands. Every command from a linked car or tracker resets autoclose. The full delay starts once all requests and blockers clear, if enabled. Explicit close commands work independently. Disable any overlapping Node-RED flows before enabling a zone.

Select `step` in `select.auto_entry_<id>_command` to stop a moving gate. With a cover or separate inputs, the next call after the gate settles starts it in the opposite direction. With **Cyclic pulse** configured, each allowed call sends one pulse to that contact and the drive handles the sequence. A pulse that may close the gate respects the same closing blocks as a manual close.

Choose a cover or self-resetting pulse outputs for a gate. For locks, opening means unlocking. Automatic locking requires a closed contact. Dashboard buttons can repeat direct commands even with stale readings. Check the door before locking manually. Explicit `open` and `close` will not pulse a shared relay if it could trigger a different action. Global and zone disable switches suppress all commands through AutoEntry. GeoTrigger open requests take priority over closing. Choose individual pairs for per-source opening switches. Presence rules apply per entrance to timers and GeoTrigger closing. Invert a detector to block on false or invert an event window to permit closure only during that window. State blockers remain active while matched. Pulse blockers expire after one second by default, then the full zone delay starts. Missing signals block closing within their selected scope. A failed autoclose creates a persistent notification and calls optional comma-separated notify services. The widgets show a local countdown from the scheduled timestamp. Manual actions require control permission for the target. Settings require an administrator or HA automation. The card gear opens per-entry controls for admins, including autoclose, delay in seconds and GeoTrigger modes. Active requests can take effect on save. A walking figure shows detected motion.

[Install in Home Assistant](https://my.home-assistant.io/redirect/supervisor_add_addon_repository/?repository_url=https%3A%2F%2Fgithub.com%2Fbuuuudzik%2FHA-Auto-Entry)

![AutoEntry with simulated gate, door and wicket readings](screenshots/widgets.png)

1. Add this repository to the Home Assistant app store, install AutoEntry and start it. Open the panel and select **Add entrance**. Choose the contact state observed when physically closed.
2. Select a lock entity for a door or wicket. For a gate choose a blinking lamp and enter opening and closing times in seconds, or leave them blank for estimation. With the gate closed, fully open, wait at least 3 s, fully close and wait 3 s. Check the measured times in Edit. Explicit times override learned ones.
3. To register entities choose **Settings → Install integration and cards**, restart HA Core, then add AutoEntry in Devices & services. Register the optional dashboard resource below as a JavaScript module.
4. The panel is administrative. Cards check read access to all sources for each entry. Admin-only mode affects cards. HA entity permissions separately control the created sensors. Drag a settings backup into Settings to restore the configuration and learned times.

Lamp state changes within the last 3 seconds indicate movement, including a change to off. A constant signal times out. The final estimate uses the last edge. Only the closed contact confirms 100%. A full opening is inferred from elapsed time. The first out-and-back cycle may be partial, so verify calibration. After a restart away from the closed limit or an ambiguous reversal the percentage may be unavailable until the next closed limit. Never use this estimate as a safety interlock.

## Polski

Po aktualizacji z 0.3.16 do 0.3.17 odśwież pulpit. Integracja Core pozostaje w wersji 0.3.16. Przy aktualizacji ze starszej wersji zainstaluj też integrację i karty w ustawieniach AutoEntry, po czym uruchom ponownie HA Core.

**Kamery na żądanie.** W ustawieniach wejścia zaznacz kamery. Ikona kamery otwiera podgląd w miejscu animacji. Domyślnie odtwarzany jest obraz na żywo bez dźwięku. Dwie kamery widać obok siebie, kolejne są dostępne przez przełącznik stron. Na wolniejszym łączu wybierz **Co 5 s**. W ustawieniach widżetu zapisz wybór przyciskiem „Zapisz”. Zmiana trybu w podglądzie zapisuje się od razu. Wybór jest lokalny dla przeglądarki, konta i wejścia. Zamknięcie podglądu lub ukrycie karty przeglądarki kończy odtwarzanie i odświeżanie. Godzina przy zdjęciu wskazuje czas pobrania. Obraz może być opóźniony i nie potwierdza, że strefa ruchu jest wolna.

![Drzwi niezaryglowane i otwarte](screenshots/door-warnings-pl.png)

Z GeoTrigger 0.8.5 dojazd po postoju w strefie **Blisko** korzysta z istniejącej reguły przyjazdu, bez dodatkowego przełącznika. Po zmianie P → D/R auto musi być zajęte i dwa razy wyraźnie zbliżyć się według świeżych odczytów GPS. AutoEntry otwiera tylko potwierdzoną zamkniętą, nieruchomą bramę. Drzwi nadal respektują swoją regułę przyjazdu. Zaktualizuj oba dodatki i integracje, a następnie uruchom ponownie HA Core.

Karty na dashboardzie nie mają tekstowej linii stanu. Procent otwarcia bramy w ruchu jest widoczny w prawym górnym rogu animacji. Na prawym słupku bramy widać stan lampki. Kłódka pojawia się tylko na zamkniętych drzwiach i pokazuje stan rygla. Przy wykryciu ruchu karta wyjaśnia wstrzymanie lub reset odliczania. Po zwolnieniu blokady odliczanie rusza od pełnego czasu.
Etykieta **Sterowanie autem** jest widoczna tylko wtedy, gdy sterowanie jest aktywne.

[Zainstaluj w Home Assistant](https://my.home-assistant.io/redirect/supervisor_add_addon_repository/?repository_url=https%3A%2F%2Fgithub.com%2Fbuuuudzik%2FHA-Auto-Entry)

1. Dodaj repozytorium, zainstaluj i uruchom AutoEntry. Kliknij **Dodaj wejście**, wybierz typ, podaj nazwę i encję czujnika. W polu **Stan przy zamknięciu** wskaż wartość faktycznie widoczną w HA przy zamkniętym skrzydle. Domyślna wartość to `off`. Dla krańcówki aktywnej przy zamknięciu wybierz `on`.
2. **Drzwi i furtka** wymagają encji `lock.*`. Karta pokazuje stan skrzydła i zamka osobno. Otwarty kontakt ma pierwszeństwo, więc zaryglowane, lecz otwarte drzwi nie zostaną oznaczone jako zabezpieczone.
3. **Brama** wymaga lampki, która zmienia stan częściej niż co 3 s podczas ruchu. Każda zmiana stanu lampki podtrzymuje ruch przez 3 s. Zmiany samych atrybutów nie przedłużają tego czasu. Po zatrzymaniu pozycja jest korygowana do chwili ostatniej zmiany lampki.
4. Wpisz osobno czas pełnego otwarcia i zamknięcia w sekundach, np. 22 i 30. Aby wyznaczyć je automatycznie, zostaw pola puste. Rozpocznij od zamkniętej bramy, otwórz ją do końca, odczekaj co najmniej 3 s po ostatnim mignięciu, zamknij do końca i odczekaj kolejne 3 s. Wybierz **Edytuj** i sprawdź **Zmierzony cykl**. Możesz usunąć pomiar lub ręcznie zastąpić każdy z czasów.
5. Otwórz **Ustawienia → Zainstaluj integrację i karty**. Uruchom ponownie Home Assistant Core. W **Ustawienia → Urządzenia i usługi → Dodaj integrację** wybierz AutoEntry. Identyfikatory encji i przykładowy YAML znajdziesz w edycji wejścia. Dla kart dodaj poniższy zasób jako moduł JavaScript.
6. W ustawieniach pobierzesz kopię konfiguracji z wyuczonymi czasami. Aby ją przywrócić, przeciągnij plik do pola importu i potwierdź zastąpienie ustawień. Karty wymagają prawa odczytu wszystkich źródeł danego wejścia. Opcja **Widżety tylko dla administratorów** ogranicza karty. Prawa do samych encji ustawiasz w HA.

W integracji AutoEntry każda brama ma własne urządzenie z encjami **Stan** i **Pozycja bramy**. Pozycja oznacza procent zamknięcia od 0% (otwarta) do 100% (zamknięta).

**Ograniczenia.** Tylko czujnik zamknięcia potwierdza 100%. Wartość 0% wynika z czasu. Pierwszy cykl częściowy może zaniżyć wynik nauki. Bez krańcówki otwarcia nie da się potwierdzić pełnego otwarcia ani pewnie wykryć każdej zmiany kierunku. Po restarcie przy niezamkniętej bramie lub po niejednoznacznym ruchu procent może być niedostępny do kolejnego zamknięcia. Nie używaj oszacowania jako zabezpieczenia.

### Sterowanie w wersji 0.3.16

**Otwórz / Stop / Zamknij** jest dostępny w ustawieniach bramy i na karcie przy utracie kalibracji. Przycisk wysyła jeden sygnał do wspólnego przekaźnika. Dla tej samej funkcji w encji poleceń wybierz `step`. Kierunek zależy od napędu.

1. Gdy kierunek jest nieznany, wybierz **Kalibruj pozycję**. Samo otwarcie instrukcji nie porusza bramą.
2. Obserwuj całą strefę ruchu. Jeśli jest wolna, potwierdź jeden impuls i sprawdź reakcję napędu. Podczas ruchu dostępny jest Stop. Zamknięcie instrukcji nie zatrzymuje napędu.
3. Po zatrzymaniu i potwierdzeniu zamknięcia przez kontaktron pozycja wynosi 100%. Po kolejnym rozpoznanym otwieraniu autozamykanie może rozpocząć pełne odliczanie. Kalibracja pozycji nie zmienia czasów przejazdu.

Po aktualizacji wybierz instalację integracji i kart w ustawieniach AutoEntry, uruchom ponownie HA Core i odśwież przeglądarkę. Przy nieznanym kierunku karta wyświetla wersję karty, integracji i aplikacji. W dzienniku `relay` to stan wyjścia, `lamp` sygnał ruchu, `available` dostępne akcje, a `recovery` gotowość lub przyczyna blokady impulsu.

Podczas oczekiwania na wykonanie polecenia GeoTrigger sensor informacji wejścia udostępnia atrybut `geo_wait`. Aktualizacja integracji jest potrzebna do rejestrowania tego okresu na mapie GeoTrigger. Utrata wiarygodnej pozycji auta anuluje oczekujące polecenie tego źródła.

**Zablokuj na 1 godz.** oraz **Wyłącz dzisiaj** blokują wszystkie polecenia AutoEntry dla danego wejścia, w tym STOP, przyciski kart, encję `command`, harmonogram, GeoTrigger i autozamykanie. Blokada nie zatrzyma napędu w ruchu. Termin przetrwa restart. „Dzisiaj” kończy się o północy według czasu Home Assistant. Administrator może nacisnąć **Wznów** na karcie. Jeśli wtedy obowiązuje OPENED, wejście może się natychmiast otworzyć lub odryglować.

**Harmonogram tygodniowy** w edytorze wejścia domyślnie jest pusty. Wybierz dzień, ustaw godziny Od i Do co kwadrans i kliknij **OPENED** lub **Wyczyść zakres**. Możesz dodać kilka zakresów. Kliknięcie gotowego zakresu wypełnia pola godzin. **Kopiuj dzień z…** zastępuje wybrany dzień planem z tego lub innego wejścia. Przed zapisaniem można cofnąć zmianę. Dla przedziału przez północ ustaw dwa zakresy po obu stronach godziny 24:00.

OPENED utrzymuje bramę otwartą albo drzwi odryglowane i ma pierwszeństwo przed zamykaniem. Po zakończeniu wraca zwykła automatyka. Sam koniec przedziału nie wysyła zamknięcia. Włączone autozamykanie odlicza pełny czas po ustaniu żądań i blokad.

Wymaga GeoTrigger 0.8.4 i aktualizacji obu integracji w HA Core. W ustawieniach bramy i osobno drzwi wybierz **Według zdarzeń** dla auta albo miejsca. Rozwiń **Zdarzenia auta**. Miejsce obejmuje wszystkie przypisane samochody. Nie wybieraj jednocześnie tego samego auta i miejsca. „Zamknij” blokuje wszystkie otwarcia.

Domyślnie P → D/R w domu i powrót otwierają bramę. Wyjazd rygluje drzwi, a brama czeka 15 s na ewentualne ponowne otwarcie. Opóźnienie można zmienić w zakresie 0–300 s. Blokady i co najmniej sekunda bez konfliktu nadal obowiązują. D/R → P po rozpoznanym przyjeździe wewnątrz zamyka bramę i odryglowuje drzwi. P przed bramą w strefie „W pobliżu” zamyka tylko bramę. Jeżeli obie strony bramy leżą w strefie wewnętrznej, GPS ich nie rozróżni. Zdarzenie odryglowania nie jest odtwarzane po restarcie. Zwykłe źródła lokalizatorów nadal działają według stanu OPEN i CLOSE.

Po aktualizacji zainstaluj ponownie integrację i karty w AutoEntry, uruchom ponownie Home Assistant Core i odśwież dashboard. Nowe strefy i strefy przeniesione z 0.1.x mają domyślnie wyłączone sterowanie oraz autozamykanie. Przed włączeniem wyłącz odpowiadające im automatyzacje Node-RED. Przywracanie kopii odtwarza też ustawienia sterowania.

1. W polu **Impuls cykliczny** wskaż wspólny styk Otwórz / Stop / Zamknij. Jeśli napęd korzysta z innych wyjść, wybierz encję `cover` albo wyjścia impulsowe `button`, `input_button` lub `switch`. Dla `switch` AutoEntry wysyła tylko `turn_on`. Używaj wyłącznie przekaźników samoczynnie zwalniających styk. Przy nieznanym kierunku automatyczne sterowanie wspólnym przekaźnikiem jest wstrzymane. Dla drzwi i furtek otwarcie oznacza odryglowanie. Automatyczne ryglowanie wymaga potwierdzenia zamknięcia skrzydła. Na pulpicie kolor podpowiada akcję. Przyciski pozwalają ponowić bezpośrednią komendę mimo nieaktualnego stanu. Przed ręcznym ryglowaniem sprawdź, czy drzwi są domknięte. Wspólny przekaźnik nie dostanie impulsu, jeżeli mógłby wykonać inną komendę.
2. Wybierz pary GeoTrigger `sensor.*_open_request` i `sensor.*_close_request`. Zaznacz pojedyncze auta i lokalizatory, jeśli chcesz sterować nimi osobno. Nie dodawaj jednocześnie zbiorczego sygnału miejsca, bo może powtarzać żądania wyłączonego źródła. Tryb „Zamknij” pomija żądania otwarcia tego źródła. Wystarczy jedno aktywne żądanie otwarcia, by wstrzymać zamknięcie. GeoTrigger ma pierwszeństwo przed ręczną komendą i licznikiem. Każda komenda przypisanego auta lub lokalizatora resetuje autozamykanie, także przy akcji „Bez zmian”. Jeśli autozamykanie jest włączone, pełny czas biegnie od ustania wszystkich żądań i blokad. Osobne komendy zamknięcia działają niezależnie. Kolejne żądanie otwarcia anuluje zamknięcie, także między impulsami. Brak danych nie jest zwolnieniem żądania. Ręczny Stop może przerwać sekwencję. Po włączeniu liczą się także już aktywne sygnały.
3. Dodaj osobno każdą czujkę lub inną encję blokującą. W trybie **Stan** blokada trwa przez cały czas spełniania warunku i opcjonalny czas podtrzymania. `on`, `true` i `1` są rozpoznawane jako aktywne dla ustawienia `on`, a `off`, `false` i `0` dla ustawienia `off`. Możesz też wpisać własny stan. **Impuls** wygasa domyślnie po 1 s od zmiany stanu lub znacznika czasu encji `event`, nawet przy stałym `true`. Sama zmiana atrybutu nie odnawia impulsu. Przykładowo dla `event.domofon_motion` ustaw 10 s. Każde następne zdarzenie liczy te 10 s od nowa. Po ustąpieniu wszystkich blokad zwykły licznik odmierza pełny czas strefy. GeoTrigger osobno sprawdza sekundę bez konfliktu. Przy czasie 60 s i impulsie 1 s zamknięcie nastąpi najwcześniej po 61 s.
4. Każda czujka domyślnie blokuje zamykanie automatyczne, w tym GeoTrigger. Odznacz „Blokuj tylko automatyczne zamykanie (także GeoTrigger)”, aby objąć również ręczne zamykanie. Opcja „Odwróć sygnał” odwraca porównanie stanu. Dla `event.*` odwraca znaczenie okna czasowego, więc zamykanie jest dozwolone tylko przez podany czas po zdarzeniu. Brak danych blokuje zamykanie w wybranym zakresie. Dla fotokomórek używaj trybu **Stan** i blokowania wszystkich zamknięć. Blokady programu nie zastępują sprzętowych zabezpieczeń napędu i nie zatrzymują już rozpoczętego ruchu.
5. Ustaw opóźnienie od 1 do 86400 s i opcjonalne akcje `notify.mobile_app_…` oddzielone przecinkiem. Włącz sterowanie strefą i w razie potrzeby autozamykanie. AutoEntry tworzy trwałe powiadomienie HA po błędzie wywołania, braku możliwości wykonania lub braku potwierdzenia. Czas na potwierdzenie wynosi dla zamka 30 s, dla bramy co najmniej 30 s i czas jazdy plus 10 s (domyślnie 70 s). Po niepowodzeniu nie ponawia impulsów w pętli.
6. Włączenie przełącznika blokady ogólnej lub strefowej wyłącza komendy AutoEntry. Monitorowanie nadal działa. Wyłączenie samego autozamykania pozostawia ręczne komendy i GeoTrigger. Użytkownik karty musi mieć odczyt źródeł i prawo sterowania celem. Ustawienia automatyki zmienia administrator lub automatyzacja HA. Koło zębate na karcie otwiera ustawienia wejścia. Administrator może zmienić sterowanie, autozamykanie, opóźnienie w sekundach i tryb każdego źródła GeoTrigger. Aktywne żądania mogą zostać wykonane po zapisaniu. Animowana postać pokazuje wykryty ruch. Blokady nie obejmują poleceń wysłanych z pominięciem AutoEntry.

Sensory błędu i informacji podają bieżący powód blokady, np. wyłączone sterowanie, żądanie GeoTrigger lub nieznany kierunek impulsu. Sensor terminu jest typu `timestamp`. Bez planu ma stan `unknown`. Po restarcie i ponownym połączeniu czas liczony jest od nowa.

### Powiadomienia na telefon

W edytorze wejścia rozwiń **Powiadomienia na telefon**. Obie opcje są domyślnie wyłączone. Wpisz akcje `notify.mobile_app_…` dla Androida i iOS, po przecinku. Nie używaj tej samej akcji na obu listach. Dotychczasowe pole powiadomień o błędzie autozamykania jest niezależne.

- **Otwieranie lub odryglowanie** dotyczy poleceń AutoEntry. Wybierz źródła, pierwszy sygnał, potwierdzenie i brak potwierdzenia. Dla bramy domyślnym początkiem jest wykryte otwieranie po zwolnieniu kontaktronu. Dla drzwi jest nim zlecenie odryglowania, ponieważ nie każdy zamek raportuje stan przejściowy. Sukces wymaga stanu otwarcia bramy wyznaczonego przez AutoEntry albo potwierdzenia z zamka. Ustaw limit dłuższy od pełnego ruchu i czasu ustania impulsów lampy. Domyślna wartość wynosi 45 s.
- **Problem z zamknięciem lub ryglowaniem** obejmuje m.in. zacięcie zamka, niedomknięte drzwi, przeszkodę, niedostępny sygnał lub brak potwierdzenia. Przy długotrwałej blokadzie autozamykania ostrzeżenie pojawia się po upływie ustawionego czasu zamknięcia. Bez terminu ponowienia komunikat domyślnie wygasa po 180 s. Po zaplanowaniu następnej próby aplikacja wycofuje go 2 s wcześniej, a po potwierdzonym zamknięciu od razu. Powiadomienia nie zlecają dodatkowych ruchów.
- Android otrzymuje trzy impulsy po 180 ms na początku, jeden 300 ms po sukcesie i jeden 1500 ms przy problemie. Rzeczywiste wibracje zależą od ustawień kanału w telefonie. iOS otrzymuje zwykłe powiadomienia z domyślnym dźwiękiem. Usunięcie powiadomienia wymaga łączności z telefonem.

### Jeden styk Otwórz / Stop / Zamknij

Wpisz encję wyjścia, np. `switch.esp32_001_gpio1`, tylko w pole **Impuls cykliczny**. Jeśli wspólny styk jest obecnie w polu **Otwórz**, użyj przycisku przeniesienia i zapisz. Osobne wyjścia są opcjonalne. Wypełnione pole **Zamknij** ma pierwszeństwo dla zamykania.

Gdy `open` lub `close` wymaga zmiany kierunku przez wspólny styk, AutoEntry najpierw zatrzymuje napęd. Drugi impuls jest możliwy po co najmniej 3 s od polecenia i 3 s bez zmiany lampki. Oczekiwanie wygasa po 30 s. Ponowne polecenie Stop anuluje oczekujący start. Kierunek kolejnego impulsu zależy od ostatniego ruchu. Przy nieznanej historii, np. po restarcie z niezamkniętą bramą, AutoEntry wstrzyma niepewną komendę kierunkową. Po zatrzymaniu przy aktywnej krańcówce zamknięcia zna ponownie punkt odniesienia. Napęd musi obsługiwać sekwencję ruch, stop, ruch w przeciwną stronę.

### Polecenia z automatyzacji HA

```yaml
action: select.select_option
target:
  entity_id: select.auto_entry_brama_wjazdowa_command
data:
  option: "step"
```

Dla bramy użyj `open`, `stop`, `close` lub `step`. Przy sterowaniu przez `cover` lub osobne styki `step` zatrzymuje ruch, a dopiero następne wywołanie po zatrzymaniu uruchamia ruch w przeciwną stronę. Jeśli ustawiono **Impuls cykliczny**, każde dozwolone `step` wysyła jeden impuls do wspólnego styku, a sekwencją steruje napęd. Nadal obowiązują blokady zamknięcia. Napęd drzwi ze stykiem cyklicznym skonfiguruj jako bramę; wejście skonfigurowane jako zamek przyjmuje `open` (odrygluj) i `close` (zarygluj).

Potwierdzenie, np. `step_received`, oznacza odbiór polecenia, nie wykonanie ruchu. Stan `idle` oznacza brak komendy po uruchomieniu. Można wielokrotnie wywołać tę samą opcję. Wybór samego potwierdzenia nie wysyła impulsu.

## Home Assistant

Dashboard resource · Zasób dashboardu · JavaScript module

`/local/auto_entry/auto-entry.js`

```yaml
type: custom:auto-entry-system
```

```yaml
type: custom:auto-entry-zone
entry: brama_wjazdowa
show_version: true
```

Both cards hide versions by default. Set `show_version: true` to show the card and integration versions.

Obie karty domyślnie ukrywają wersje. Aby pokazać wersję karty i integracji, dodaj `show_version: true` (wartość logiczna bez cudzysłowu).

| Example entity | Values |
| --- | --- |
| `select.auto_entry_brama_wjazdowa_command` | `open`, `stop`, `close`, `step` |
| `sensor.auto_entry_brama_wjazdowa_status` | `closed`, `opening`, `opened`, `closing`, `moving`, `partial`, `not_closed`, `unknown` |
| `sensor.auto_entry_brama_wjazdowa_percent_closed` | Gate position, 0% open to 100% closed, unavailable when undetermined |
| `switch.auto_entry_disabled` | On blocks all AutoEntry commands |
| `switch.auto_entry_brama_wjazdowa_disabled` | On blocks this zone |
| `switch.auto_entry_brama_wjazdowa_autoclose_disabled` | On stops the timer |
| `number.auto_entry_brama_wjazdowa_autoclose_duration` | 1–86400 s |
| `switch.auto_entry_brama_wjazdowa_geo_car_dom_disabled` | On ignores this source’s open request |
| `sensor.auto_entry_brama_wjazdowa_error` | OK or a short diagnostic |
| `sensor.auto_entry_brama_wjazdowa_info` | Current activity or reason for waiting |
| `sensor.auto_entry_brama_wjazdowa_autoclose_at` | Timestamp or unknown |
| `sensor.auto_entry_drzwi_status` | `opened`, `closed`, `locked`, `unlocked`, `locking`, `unlocking`, `opening`, `jammed`, `unknown` |

## Deutsch

Das Kamerasymbol öffnet bis zu zwei Livebilder nebeneinander. Alternativ alle 5 s aktualisieren. Die Auswahl wird lokal gespeichert. Schließen beendet die Anzeige.

Bei unbekannter Richtung „Position kalibrieren“ öffnen. Einen Impuls nur bei freier Sicht und freiem Fahrweg bestätigen. Der geschlossene Endkontakt stellt die Position wieder her.

Die Markierung **Fahrzeugsteuerung** erscheint nur bei aktiver Fahrzeugsteuerung.

Mit GeoTrigger 0.8.5 gilt die bestehende Ankunftsregel auch nach dem Parken in der Nahzone, wenn GPS die Annäherung bestätigt. Nur ein nachweislich geschlossenes, stehendes Tor wird geöffnet.

Handyhinweise pro Eingang für Öffnung, Bestätigung und Schließprobleme. Android- und iOS-Aktionen getrennt eintragen.

Die Karten zeigen die Leuchte am rechten Torpfosten und das Schloss an geschlossenen Türen. Dashboard-Karten verzichten auf die Statuszeile. Ein fahrendes Tor zeigt den Prozentwert oben rechts in der Animation. Bewegung kann den Timer anhalten oder zurücksetzen. Nach der Freigabe beginnt die volle Wartezeit.

Version 0.3.16 benötigt die aktualisierte Integration und einen Neustart von HA Core. Die Befehlsentität für Tore akzeptiert `open`, `stop`, `close` und `step`. `step` stoppt das Tor; der nächste Aufruf fährt in Gegenrichtung. Bei einem Impulskontakt sendet jeder zulässige Aufruf genau einen Impuls. Nach der letzten GeoTrigger-Freigabe wird nach einer Sekunde geschlossen, sofern keine neue Öffnungsanforderung oder Sperre vorliegt.

[In Home Assistant installieren](https://my.home-assistant.io/redirect/supervisor_add_addon_repository/?repository_url=https%3A%2F%2Fgithub.com%2Fbuuuudzik%2FHA-Auto-Entry)

Repository hinzufügen, AutoEntry installieren und starten. Unter **Zugang hinzufügen** den Kontakt und den Zustand bei geschlossenem Zugang auswählen. Für Türen das Schloss, für Tore die Blinkleuchte wählen. Die letzte Änderung zählt 3 s als Bewegung. Öffnungs- und Schließzeiten eingeben oder leer lassen, vollständig öffnen, mindestens 3 s warten und vollständig schließen. Messung prüfen. Nur der Kontakt bestätigt 100 %. Ohne bekannte Richtung fehlt die Schätzung. Steuerung und Automatik sind anfangs gesperrt. Cover oder Impulsausgänge wählen. GeoTrigger-Öffnen hat Vorrang. Ein Zustand sperrt dauerhaft, ein Impuls standardmäßig 1 s. Danach beginnt die Verzögerung. Fehler, Hinweise und Schließzeit erscheinen als Sensoren. Bei Fehlern meldet sich HA. Unter Einstellungen Integration und Karten installieren, HA Core neu starten und AutoEntry hinzufügen. Die optionale JavaScript-Ressource und Karten stehen oben. Sicherungen lassen sich in den Einstellungen ablegen.

## Español

El icono abre hasta dos cámaras en vivo en paralelo. Puedes actualizar cada 5 s. La opción se guarda en el dispositivo. Cerrar detiene la reproducción.

Si se desconoce el sentido, elige «Calibrar posición». Confirma cada pulso solo con visibilidad total y la zona libre. El contacto de cierre restablece la posición.

La etiqueta **Control por vehículo** solo aparece cuando está activo.

Con GeoTrigger 0.8.5, la regla de llegada también se aplica al reanudar la marcha dentro de la zona cercana si el GPS confirma el acercamiento. Solo se abre un portón confirmado como cerrado e inmóvil.

Activa por entrada los avisos de apertura, confirmación y problemas de cierre. Separa las acciones de Android e iOS.

Las tarjetas muestran la luz en el poste derecho y el candado en las puertas cerradas. Las tarjetas del panel omiten la línea de estado. Un portón en movimiento muestra el porcentaje arriba a la derecha de la animación. El movimiento puede pausar o reiniciar el cierre automático. Al terminar el bloqueo empieza el plazo completo.

En 0.3.16 actualiza la integración y reinicia HA Core. La entidad de control del portón acepta `open`, `stop`, `close` y `step`. `step` detiene el portón y la siguiente llamada invierte el sentido. Con un contacto cíclico, cada llamada permitida envía un solo impulso. Al liberarse la última solicitud de apertura de GeoTrigger, el cierre se solicita tras un segundo salvo que llegue otra solicitud de apertura o un bloqueo.

[Instalar en Home Assistant](https://my.home-assistant.io/redirect/supervisor_add_addon_repository/?repository_url=https%3A%2F%2Fgithub.com%2Fbuuuudzik%2FHA-Auto-Entry)

Añade el repositorio, instala e inicia AutoEntry. Elige el contacto y su estado de cierre. Usa una cerradura para puertas o una luz intermitente para portones. Cada cambio indica movimiento durante 3 s. Introduce los dos tiempos o deja los campos vacíos, abre totalmente, espera al menos 3 s y cierra por completo. Verifica los tiempos. Solo el contacto confirma el 100 %. Sin dirección conocida puede faltar la estimación. Control y cierre automático desactivados inicialmente. Elige cover o pulsos. Abrir con GeoTrigger tiene prioridad. El estado bloquea mientras esté activo y el pulso dura 1 s por defecto. Luego comienza la cuenta atrás. Hay sensores de error, información y hora prevista. HA avisa de fallos. Instala la integración y las tarjetas en Ajustes, reinicia HA Core y añade AutoEntry. Arriba encontrarás el recurso JavaScript y las tarjetas. Arrastra la copia a Ajustes para restaurarla.

## Français

L’icône affiche deux caméras côte à côte en direct ou une image toutes les 5 s. Ce choix reste sur cet appareil. Fermer arrête la lecture.

Si le sens est inconnu, choisissez « Calibrer la position ». Confirmez chaque impulsion uniquement avec une vue complète et une zone libre. Le contact fermé rétablit la position.

L’étiquette **Commande par véhicule** apparaît uniquement lorsque la commande est active.

Avec GeoTrigger 0.8.5, la règle d’arrivée s’applique aussi après un stationnement dans la zone proche si le GPS confirme l’approche. Seul un portail confirmé fermé et immobile s’ouvre.

Activez par entrée les alertes d’ouverture, de confirmation et de problème de fermeture. Séparez les actions Android et iOS.

Les cartes affichent le feu sur le pilier droit et le cadenas sur les portes fermées. Les cartes du tableau de bord n’ont plus de ligne d’état. Un portail en mouvement affiche son pourcentage en haut à droite de l’animation. Un mouvement peut suspendre ou réinitialiser le décompte. Le délai complet repart à la levée du blocage.

Pour la version 0.3.16, réinstallez l’intégration et redémarrez HA Core. L’entité de commande du portail accepte `open`, `stop`, `close` et `step`. `step` arrête le portail ; l’appel suivant le fait repartir en sens inverse. Avec un contact cyclique, chaque appel autorisé envoie une seule impulsion. Une seconde après la fin de la dernière demande d’ouverture GeoTrigger, la fermeture est demandée sauf nouvelle demande d’ouverture ou blocage.

[Installer dans Home Assistant](https://my.home-assistant.io/redirect/supervisor_add_addon_repository/?repository_url=https%3A%2F%2Fgithub.com%2Fbuuuudzik%2FHA-Auto-Entry)

Ajoutez le dépôt, installez et démarrez AutoEntry. Sélectionnez le contact et son état fermé. Pour une porte ou un portillon, choisissez la serrure. Pour un portail, choisissez le feu clignotant. Chaque changement indique un mouvement pendant 3 s. Saisissez les deux durées ou laissez les champs vides, ouvrez entièrement, attendez au moins 3 s puis fermez entièrement. Vérifiez la mesure. Seul le contact confirme 100 %. Sans direction connue, le pourcentage peut manquer. Commande et fermeture automatique désactivées par défaut. Choisissez cover ou des impulsions. L’ouverture GeoTrigger est prioritaire. Un état bloque tant qu’il reste actif, une impulsion pendant 1 s par défaut. Le délai démarre ensuite. Des capteurs indiquent erreur, activité et heure prévue. HA signale les échecs. Installez l’intégration et les cartes dans les réglages, redémarrez HA Core et ajoutez AutoEntry. La ressource JavaScript et les cartes figurent ci-dessus. Déposez la sauvegarde dans les réglages pour la restaurer.

## Italiano

L’icona mostra fino a due telecamere affiancate, in diretta o con aggiornamento ogni 5 s. La scelta resta sul dispositivo. Chiudi per interrompere.

Se la direzione è ignota, scegli «Calibra posizione». Conferma ogni impulso solo con piena visibilità e area libera. Il contatto di chiusura ripristina la posizione.

L’etichetta **Controllo tramite auto** compare solo quando il controllo è attivo.

Con GeoTrigger 0.8.5, la regola di arrivo si applica anche dopo una sosta nella zona vicina se il GPS conferma l’avvicinamento. Si apre solo un cancello confermato chiuso e fermo.

Attiva per ogni ingresso gli avvisi di apertura, conferma e problemi di chiusura. Separa le azioni Android e iOS.

Le schede mostrano la luce sul montante destro e il lucchetto sulle porte chiuse. Le schede della dashboard non hanno la riga di stato. Un cancello in movimento mostra la percentuale in alto a destra nell’animazione. Il movimento può sospendere o azzerare il conto alla rovescia. Al termine del blocco riparte il tempo completo.

Per la versione 0.3.16 aggiorna l’integrazione e riavvia HA Core. L’entità di comando del cancello accetta `open`, `stop`, `close` e `step`. `step` ferma il cancello; la chiamata successiva lo muove in direzione opposta. Con un contatto ciclico, ogni chiamata consentita invia un solo impulso. La chiusura viene richiesta un secondo dopo la fine dell’ultima richiesta di apertura GeoTrigger, salvo nuovi blocchi o richieste di apertura.

[Installa in Home Assistant](https://my.home-assistant.io/redirect/supervisor_add_addon_repository/?repository_url=https%3A%2F%2Fgithub.com%2Fbuuuudzik%2FHA-Auto-Entry)

Aggiungi il repository, installa e avvia AutoEntry. Scegli il contatto e lo stato di chiusura. Seleziona la serratura per porte e cancelletti oppure la luce lampeggiante per cancelli. Ogni variazione indica movimento per 3 s. Inserisci i due tempi oppure lascia i campi vuoti, apri completamente, attendi almeno 3 s e chiudi del tutto. Verifica la misura. Solo il contatto conferma il 100 %. Se la direzione è incerta può mancare la stima. Controllo e chiusura automatica inizialmente disattivati. Scegli cover o impulsi. L’apertura GeoTrigger ha priorità. Lo stato blocca finché attivo, l’impulso per 1 s di default. Poi inizia il conto alla rovescia. I sensori mostrano errore, attività e ora prevista. HA segnala gli errori. Installa integrazione e schede nelle impostazioni, riavvia HA Core e aggiungi AutoEntry. Risorsa JavaScript e schede sono indicate sopra. Trascina il backup nelle impostazioni per ripristinarlo.

## Português

O ícone mostra até duas câmaras lado a lado, em direto ou com atualização a cada 5 s. A opção fica guardada neste dispositivo. Fechar termina a reprodução.

Se a direção for desconhecida, escolhe «Calibrar posição». Confirma cada impulso apenas com visibilidade total e área livre. O contacto de fecho repõe a posição.

A etiqueta **Controlo pelo veículo** só aparece quando o controlo está ativo.

Com o GeoTrigger 0.8.5, a regra de chegada aplica-se também após estacionar na zona próxima, se o GPS confirmar a aproximação. Só abre um portão confirmado como fechado e imóvel.

Ative por entrada os avisos de abertura, confirmação e problemas de fecho. Separe as ações Android e iOS.

Os cartões mostram a luz no pilar direito e o cadeado nas portas fechadas. Os cartões do painel omitem a linha de estado. Um portão em movimento mostra a percentagem no canto superior direito da animação. O movimento pode suspender ou reiniciar a contagem. Após o desbloqueio, começa o intervalo completo.

Na versão 0.3.16 atualize a integração e reinicie o HA Core. A entidade de comando do portão aceita `open`, `stop`, `close` e `step`. `step` para o portão; a próxima chamada move-o na direção oposta. Com um contacto cíclico, cada chamada autorizada envia um único impulso. O fecho é pedido um segundo após terminar o último pedido de abertura GeoTrigger, salvo novo pedido de abertura ou bloqueio.

[Instalar no Home Assistant](https://my.home-assistant.io/redirect/supervisor_add_addon_repository/?repository_url=https%3A%2F%2Fgithub.com%2Fbuuuudzik%2FHA-Auto-Entry)

Adicione o repositório, instale e inicie o AutoEntry. Selecione o contacto e o estado fechado. Escolha a fechadura para portas e portões pedonais ou a luz intermitente para portões. Cada alteração indica movimento durante 3 s. Introduza os dois tempos ou deixe os campos vazios, abra totalmente, espere pelo menos 3 s e feche completamente. Confirme a medição. Apenas o contacto confirma 100 %. Sem direção conhecida a estimativa pode ficar indisponível. Controlo e fecho automático desativados por predefinição. Escolha cover ou impulsos. A abertura GeoTrigger tem prioridade. O estado bloqueia enquanto ativo, o impulso durante 1 s por predefinição. Depois começa a contagem. Os sensores mostram erro, atividade e hora prevista. O HA avisa em caso de falha. Instale a integração e os cartões nas definições, reinicie o HA Core e adicione o AutoEntry. Veja acima o recurso JavaScript e os cartões. Arraste a cópia para as definições para a restaurar.
