export const languages = {
  en: "English",
  pl: "Polski",
  de: "Deutsch",
  es: "Español",
  fr: "Français",
  it: "Italiano",
  pt: "Português",
};
const strings = {
  cameras: "Cameras|Kamery|Kameras|Cámaras|Caméras|Telecamere|Câmaras",
  liveCamera: "Live|Na żywo|Live|En vivo|Direct|Dal vivo|Em direto",
  slowCamera: "Every 5 s|Co 5 s|Alle 5 s|Cada 5 s|Toutes les 5 s|Ogni 5 s|A cada 5 s",
  localCamera: "Camera mode on this device|Tryb kamer na tym urządzeniu|Kameramodus auf diesem Gerät|Modo de cámara en este dispositivo|Mode caméra sur cet appareil|Modalità su questo dispositivo|Modo neste dispositivo",
  liveError: "Live unavailable|Brak transmisji|Kein Livestream|Sin emisión|Direct indisponible|Diretta non disponibile|Sem transmissão",
  nextCamera: "Next cameras|Następne kamery|Weitere Kameras|Más cámaras|Caméras suivantes|Altre telecamere|Mais câmaras",
  shotError: "Unable to load snapshot|Nie udało się pobrać zdjęcia|Bild nicht verfügbar|Captura no disponible|Image indisponible|Immagine non disponibile|Imagem indisponível",
  hideShot: "Hide|Ukryj|Ausblenden|Ocultar|Masquer|Nascondi|Ocultar",
  doorOpen: "Door open|Drzwi otwarte|Tür offen|Puerta abierta|Porte ouverte|Porta aperta|Porta aberta",
  doorUnlocked: "Door closed, unlocked|Drzwi zamknięte, ale niezaryglowane|Tür geschlossen, nicht verriegelt|Puerta cerrada sin bloquear|Porte fermée, non verrouillée|Porta chiusa, non bloccata|Porta fechada, destrancada",
  lockReleased: "Lock unlocked|Zamek odryglowany|Schloss entriegelt|Cerradura desbloqueada|Serrure déverrouillée|Serratura sbloccata|Fechadura destrancada",
  carControl: "Car control|Sterowanie autem|Fahrzeugsteuerung|Control por vehículo|Commande par véhicule|Controllo tramite auto|Controlo pelo veículo",
  carHint: "Off ignores cars and shared places. Separate trackers, buttons and autoclose keep working.|Wyłączenie pomija auta i zbiorcze miejsca. Osobno przypisane lokalizatory, przyciski i autozamykanie nadal działają.|Aus ignoriert Autos und Sammelorte. Separate Tracker, Tasten und Automatik bleiben aktiv.|Desactivado ignora vehículos y lugares agrupados. Los localizadores separados, botones y cierre automático siguen activos.|Désactiver ignore les voitures et lieux groupés. Les balises séparées, boutons et la fermeture automatique restent actifs.|Disattivando si ignorano auto e luoghi aggregati. Localizzatori separati, pulsanti e chiusura automatica restano attivi.|Desligar ignora carros e locais agrupados. Localizadores individuais, botões e fecho automático continuam ativos.",
  on: "On|Wł.|Ein|Sí|Oui|Sì|Sim",
  alertTitle: "Phone alerts|Powiadomienia na telefon|Handyhinweise|Avisos al móvil|Alertes mobiles|Avvisi sul telefono|Avisos no telemóvel",
  alertManual: "Manual commands|Sterowanie ręczne|Manuell|Manual|Manuel|Manuale|Manual",
  alertSources: "Opening triggers|Źródła otwarcia|Auslöser|Origen de apertura|Sources d’ouverture|Fonti di apertura|Origens de abertura",
  alertOpen: "Opening or unlocking|Otwieranie lub odryglowanie|Öffnen oder Entriegeln|Abrir o desbloquear|Ouverture ou déverrouillage|Apertura o sblocco|Abrir ou destrancar",
  alertClose: "Closing or locking problem|Problem z zamknięciem lub ryglowaniem|Problem beim Schließen oder Verriegeln|Problema al cerrar o bloquear|Problème de fermeture ou de verrouillage|Problema di chiusura o blocco|Problema ao fechar ou trancar",
  alertStart: "First alert|Pierwsze powiadomienie|Erster Hinweis|Primer aviso|Première alerte|Primo avviso|Primeiro aviso",
  alertRequest: "On command|Po wydaniu polecenia|Bei Befehl|Al enviar la orden|À la commande|Al comando|Ao enviar o comando",
  alertMotion: "On confirmed motion|Po wykryciu ruchu napędu lub zamka|Bei bestätigter Bewegung|Al detectar movimiento|Au mouvement confirmé|Al movimento confermato|Ao detetar movimento",
  alertSuccess: "Open or unlocked|Otwarcie lub odryglowanie potwierdzone|Offen oder entriegelt|Abierto o desbloqueado|Ouvert ou déverrouillé|Aperto o sbloccato|Aberto ou destrancado",
  alertUnconfirmed: "Final state not confirmed|Brak potwierdzenia stanu końcowego|Endzustand nicht bestätigt|Estado final sin confirmar|État final non confirmé|Stato finale non confermato|Estado final não confirmado",
  alertOpenRequest: "Opening requested|Zlecono otwarcie|Öffnen angefordert|Apertura solicitada|Ouverture demandée|Apertura richiesta|Abertura pedida",
  alertUnlockRequest: "Unlock requested|Zlecono odryglowanie|Entriegeln angefordert|Desbloqueo solicitado|Déverrouillage demandé|Sblocco richiesto|Destrancamento pedido",
  alertTimeout: "Confirmation timeout (s)|Czas na potwierdzenie (s)|Bestätigungsfrist (s)|Plazo de confirmación (s)|Délai de confirmation (s)|Tempo di conferma (s)|Tempo de confirmação (s)",
  alertPhones: "Enter mobile_app actions separated by commas. Use one platform per phone.|Wpisz akcje notify.mobile_app_… po przecinku. Każdy telefon dodaj tylko na jednej platformie.|mobile_app-Aktionen durch Kommas trennen. Nur eine Plattform pro Gerät.|Acciones mobile_app separadas por comas. Una plataforma por teléfono.|Actions mobile_app séparées par des virgules. Une plateforme par téléphone.|Azioni mobile_app separate da virgole. Una piattaforma per telefono.|Ações mobile_app separadas por vírgulas. Uma plataforma por dispositivo.",
  alertPatterns: "Android vibrates three times at start, once on success and longer on failure. iOS uses the default sound.|Android · trzy impulsy na start, jeden krótki przy sukcesie i długi przy problemie. iOS używa domyślnego dźwięku.|Android vibriert dreimal beim Start, kurz bei Erfolg und lang bei Fehler. iOS nutzt den Standardton.|Android vibra tres veces al inicio, breve al confirmar y largo al fallar. iOS usa el sonido predeterminado.|Android vibre trois fois au départ, brièvement si succès et longtemps si échec. Son par défaut sur iOS.|Android vibra tre volte all’avvio, brevemente al successo e a lungo per errore. Suono standard su iOS.|Android vibra três vezes no início, brevemente no sucesso e longamente na falha. Som padrão no iOS.",
  alertCheck: "Check mobile actions, stages and sources.|Sprawdź akcje notify.mobile_app_…, etapy i źródła powiadomień.|Aktionen, Phasen und Quellen prüfen.|Revisa acciones, fases y fuentes.|Vérifiez les actions, étapes et sources.|Verifica azioni, fasi e fonti.|Verifique ações, etapas e origens.",
  week: "Weekly schedule|Harmonogram tygodniowy|Wochenplan|Horario semanal|Planning hebdomadaire|Programma settimanale|Horário semanal",
  weekActive: "Schedule holds open|Harmonogram utrzymuje otwarcie|Zeitplan hält offen|Apertura por horario|Ouverture programmée|Apertura programmata|Abertura programada",
  weekHint: "Select a day and hours in Home Assistant time. OPENED keeps the gate open or the door unlocked. Empty periods use normal automation.|Wybierz dzień i godziny według czasu Home Assistant. OPENED utrzymuje bramę otwartą lub drzwi odryglowane. Poza zakresem działa zwykła automatyka.|Tag und Uhrzeit (HA) wählen. OPENED hält offen oder entriegelt. Sonst gilt die normale Automatik.|Elige día y hora de HA. OPENED mantiene abierto o desbloqueado. Fuera rige la automatización normal.|Jour et heure de HA. OPENED maintient ouvert ou déverrouillé. Sinon automatisation normale.|Giorno e ora di HA. OPENED mantiene aperto o sbloccato. Altrimenti automazione normale.|Dia e hora do HA. OPENED mantém aberto ou destrancado. Fora deste período funciona a automação normal.",
  weekFrom: "From|Od|Von|Desde|De|Da|De",
  weekTo: "To|Do|Bis|Hasta|À|A|Até",
  clearSlots: "Clear range|Wyczyść zakres|Bereich löschen|Borrar intervalo|Effacer la plage|Cancella intervallo|Limpar intervalo",
  noSlots: "Normal automation all day|Cały dzień zwykła automatyka|Ganztägig normale Automatik|Automatización normal todo el día|Automatismes habituels toute la journée|Automazione normale tutto il giorno|Automação normal todo o dia",
  copyDay: "Copy a day from…|Kopiuj dzień z…|Tag kopieren von…|Copiar día de…|Copier le jour de…|Copia giorno da…|Copiar dia de…",
  replaceDay: "Replace|Zastąp|Ersetzen|Reemplazar|Remplacer|Sostituisci|Substituir",
  undoWeek: "Undo schedule change|Cofnij zmianę harmonogramu|Änderung rückgängig|Deshacer cambio|Annuler la modification|Annulla modifica|Desfazer alteração",
  pauseHour: "Block for 1 h|Zablokuj na 1 godz.|1 Std. sperren|Bloquear 1 h|Bloquer 1 h|Blocca per 1 h|Bloquear 1 h",
  pauseDay: "Disable for today|Wyłącz dzisiaj|Heute deaktivieren|Desactivar hoy|Désactiver aujourd’hui|Disattiva oggi|Desativar hoje",
  automationPaused: "Control paused|Sterowanie zablokowane|Steuerung gesperrt|Control bloqueado|Commande bloquée|Controllo bloccato|Controlo bloqueado",
  resumeNow: "Resume|Wznów|Fortsetzen|Reanudar|Reprendre|Riprendi|Retomar",
  pauseUntil: "Paused until|Pauza do|Pause bis|Pausa hasta|Pause jusqu’à|Pausa fino alle|Pausa até",
  lit: "On|Wł.|An|Encendida|Allumé|Accesa|Ligada",
  detected: "Motion detected|Wykryto ruch|Bewegung erkannt|Movimiento detectado|Mouvement détecté|Movimento rilevato|Movimento detetado",
  pauseTimer: "Countdown paused until the signal clears|Odliczanie wstrzymane do ustania sygnału|Countdown pausiert bis zum Signalende|Cuenta pausada hasta que cese la señal|Décompte suspendu jusqu’à la fin du signal|Conto sospeso fino alla fine del segnale|Contagem suspensa até ao fim do sinal",
  pauseMotion: "Countdown paused until motion stops|Odliczanie wstrzymane do ustania ruchu|Countdown pausiert bis die Bewegung endet|Cuenta pausada hasta que cese el movimiento|Décompte suspendu jusqu’à la fin du mouvement|Conto sospeso fino alla fine del movimento|Contagem suspensa até cessar o movimento",
  resetTimer: "Countdown reset · waiting for release|Odliczanie zresetowane · trwa blokada|Countdown zurückgesetzt · gesperrt|Cuenta reiniciada · bloqueo activo|Décompte réinitialisé · blocage actif|Conto azzerato · blocco attivo|Contagem reiniciada · bloqueio ativo",
  afterMotion: "Countdown restarted after motion|Po wykryciu ruchu odliczanie ruszyło od nowa|Countdown nach Bewegung neu gestartet|Cuenta reiniciada tras el movimiento|Décompte relancé après mouvement|Conto riavviato dopo il movimento|Contagem reiniciada após movimento",
  afterSignal: "Countdown restarted after signal|Po sygnale odliczanie ruszyło od nowa|Countdown nach Signal neu gestartet|Cuenta reiniciada tras la señal|Décompte relancé après signal|Conto riavviato dopo il segnale|Contagem reiniciada após o sinal",
  inverse:
    "Invert signal|Odwróć sygnał|Signal invertieren|Invertir señal|Inverser le signal|Inverti segnale|Inverter sinal",
  inverseHelp:
    "Active when the selected state does not match.|Aktywny, gdy stan jest inny niż wskazany.|Aktiv bei abweichendem Zustand.|Activo si el estado es distinto.|Actif si l’état est différent.|Attivo se lo stato è diverso.|Ativo se o estado for diferente.",
  eventHelp:
    "Each event restarts the hold.|Każde zdarzenie blokuje zamykanie na podany czas i rozpoczyna go od nowa.|Jedes Ereignis startet die Sperrzeit neu.|Cada evento reinicia el bloqueo.|Chaque événement relance le blocage.|Ogni evento riavvia il blocco.|Cada evento reinicia o bloqueio.",
  eventInverse:
    "Blocked unless an event occurred within the specified time.|Zamykanie jest dozwolone tylko przez podany czas po zdarzeniu.|Schließen nur während der Frist nach dem Ereignis.|Solo permite cerrar durante el plazo tras el evento.|Fermeture autorisée uniquement pendant le délai après l’événement.|Chiusura ammessa solo nell’intervallo dopo l’evento.|Fecho permitido apenas no intervalo após o evento.",

  useCycle:
    "Use the Open output as Open / Stop / Close|Przenieś styk z „Otwórz” do „Otwórz / Stop / Zamknij”|Öffnen als Schrittimpuls verwenden|Usar Abrir como pulso cíclico|Utiliser Ouvrir comme impulsion cyclique|Usa Apri come impulso ciclico|Usar Abrir como impulso cíclico",
  rawStep: "Open / Stop / Close|Otwórz / Stop / Zamknij|Öffnen / Stopp / Schließen|Abrir / Parar / Cerrar|Ouvrir / Arrêter / Fermer|Apri / Stop / Chiudi|Abrir / Parar / Fechar",
  calibrate: "Calibrate position|Kalibruj pozycję|Position kalibrieren|Calibrar posición|Calibrer la position|Calibra posizione|Calibrar posição",
  guideIdle: "Watch the gate. If clear, send one pulse and observe. Only the closed contact confirms zero travel.|Obserwuj bramę. Gdy strefa jest wolna, wyślij jeden impuls i sprawdź ruch. Czekaj na sygnał zamknięcia.|Tor beobachten. Bei freier Bahn einen Impuls senden und auf den Endkontakt warten.|Observa la puerta. Si está despejado, envía un pulso y espera el contacto de cierre.|Surveillez le portail. Si la zone est libre, envoyez une impulsion et attendez le contact fermé.|Osserva il cancello. Se libero, invia un impulso e attendi il contatto di chiusura.|Observa o portão. Se a zona estiver livre, envia um impulso e aguarda o contacto de fecho.",
  guideMotion: "Motion detected. Watch the gate and wait for it to stop.|Wykryto ruch. Obserwuj bramę i poczekaj na zatrzymanie.|Bewegung erkannt. Tor bis zum Stillstand beobachten.|Movimiento detectado. Observa hasta que se detenga.|Mouvement détecté. Surveillez jusqu’à l’arrêt.|Movimento rilevato. Osserva fino all’arresto.|Movimento detetado. Observa até parar.",
  guideDone: "Closed contact confirmed. Position restored.|Kontaktron potwierdził zamknięcie. Pozycja ustalona.|Endkontakt bestätigt. Position erkannt.|Cierre confirmado. Posición recuperada.|Fermeture confirmée. Position rétablie.|Chiusura confermata. Posizione ripristinata.|Fecho confirmado. Posição recuperada.",
  relayHeld: "Relay is still ON. Waiting for OFF.|Przekaźnik nadal jest włączony. Czekam na stan OFF.|Relais noch EIN. Warte auf AUS.|Relé activo. Esperando OFF.|Relais actif. En attente de OFF.|Relè attivo. Attendo OFF.|Relé ativo. A aguardar OFF.",
  syncGate: "Direction unknown. Automatic closing paused until the gate reaches the closed limit.|Nieznany kierunek. Autozamykanie wstrzymane do potwierdzenia zamknięcia przez kontaktron.|Richtung unbekannt. Automatik wartet auf geschlossene Endlage.|Sentido desconocido. Cierre automático en pausa hasta confirmar el cierre.|Sens inconnu. Fermeture automatique suspendue jusqu’à confirmation de fermeture.|Direzione ignota. Chiusura automatica sospesa fino alla conferma di chiusura.|Direção desconhecida. Fecho automático em pausa até confirmar o fecho.",
  cycleOffline:
    "Cyclic output unavailable|Styk cykliczny jest niedostępny|Schrittimpuls nicht verfügbar|Pulso no disponible|Contact indisponible|Contatto non disponibile|Contacto indisponível",
  reopen:
    "Waiting for stop before opening|Czekam na zatrzymanie przed otwarciem|Warten auf Stopp vor dem Öffnen|Esperando parada para abrir|Attente de l’arrêt avant ouverture|Attesa arresto prima di aprire|A aguardar paragem para abrir",
  reclose:
    "Waiting for stop before closing|Czekam na zatrzymanie przed zamknięciem|Warten auf Stopp vor dem Schließen|Esperando parada para cerrar|Attente de l’arrêt avant fermeture|Attesa arresto prima di chiudere|A aguardar paragem para fechar",
  nextOpen:
    "Next pulse opens the gate|Następny impuls otworzy bramę|Nächster Impuls öffnet|El próximo pulso abre|La prochaine impulsion ouvre|Il prossimo impulso apre|O próximo impulso abre",
  nextClose:
    "Next pulse closes the gate|Następny impuls zamknie bramę|Nächster Impuls schließt|El próximo pulso cierra|La prochaine impulsion ferme|Il prossimo impulso chiude|O próximo impulso fecha",
  geoStopped:
    "GeoTrigger stopped manually|Żądanie GeoTrigger zatrzymane ręcznie|GeoTrigger manuell gestoppt|GeoTrigger detenido manualmente|GeoTrigger arrêté manuellement|GeoTrigger fermato manualmente|GeoTrigger parado manualmente",

  systemOff:
    "System control disabled|Sterowanie wyłączone w całym systemie|Systemsteuerung gesperrt|Control del sistema desactivado|Commande du système désactivée|Controllo sistema disabilitato|Controlo do sistema desativado",
  zoneOff:
    "Zone control disabled|Sterowanie wyłączone w strefie|Zone gesperrt|Zona desactivada|Zone désactivée|Zona disattivata|Zona desativada",
  noOutput:
    "No close output|Wskaż styk „Impuls cykliczny” lub wyjście „Zamknij”|Kein Schließausgang|Sin salida de cierre|Sortie de fermeture absente|Uscita di chiusura assente|Sem saída de fecho",
  noInput:
    "Check contact or actuator signal|Sprawdź kontaktron i sygnał napędu|Kontakt und Antrieb prüfen|Comprueba contacto y motor|Vérifier le contact et le moteur|Verifica contatto e motore|Verifique contacto e motor",
  lostBlock:
    "Blocker signal unavailable|Brak sygnału czujki blokującej|Sperrsignal fehlt|Señal de bloqueo ausente|Signal de blocage absent|Segnale di blocco assente|Sinal de bloqueio ausente",
  recover: "Single pulse|Pojedynczy impuls|Einzelimpuls|Pulso único|Impulsion unique|Impulso singolo|Impulso único",
  confirmPulse: "The gate can move either way. Only send one pulse if you can see the entire gate and the area is clear. Continue?|Brama może ruszyć w dowolnym kierunku. Potwierdź tylko wtedy, gdy widzisz całą bramę i strefa ruchu jest wolna. Wysłać jeden impuls?|Das Tor kann in beide Richtungen fahren. Nur bei voller Sicht und freiem Fahrbereich einen Impuls senden. Fortfahren?|La puerta puede moverse en cualquier dirección. Confirma solo con visibilidad total y la zona libre. ¿Enviar un pulso?|Le portail peut bouger dans les deux sens. Confirmez uniquement avec une vue complète et une zone dégagée. Envoyer une impulsion ?|Il cancello può muoversi in entrambe le direzioni. Conferma solo con piena visibilità e area libera. Inviare un impulso?|O portão pode mover-se em qualquer direção. Confirma apenas com visibilidade total e área livre. Enviar um impulso?",
  uncertain:
    "Next pulse direction unknown|Nieznany kierunek po impulsie|Impulsrichtung unbekannt|Sentido del pulso desconocido|Sens de l’impulsion inconnu|Direzione impulso incerta|Direção do impulso incerta",
  waiting:
    "Waiting for closure confirmation|Oczekiwanie na potwierdzenie zamknięcia|Warte auf Schließbestätigung|Esperando confirmación del cierre|En attente de fermeture|Attesa conferma chiusura|A aguardar confirmação do fecho",
  leaf: "Close the door before locking|Domknij skrzydło przed ryglowaniem|Vor Verriegelung schließen|Cierra antes de bloquear|Fermer avant de verrouiller|Chiudi prima di bloccare|Feche antes de trancar",
  scheduled:
    "Autoclose scheduled|Trwa odliczanie do zamknięcia|Automatisches Schließen geplant|Cierre programado|Fermeture programmée|Chiusura programmata|Fecho programado",
  autoOff:
    "Autoclose disabled|Autozamykanie wyłączone|Automatik aus|Cierre automático desactivado|Fermeture automatique désactivée|Chiusura automatica disattivata|Fecho automático desativado",
  geoClose:
    "GeoTrigger requests close|GeoTrigger żąda zamknięcia|GeoTrigger fordert Schließung|GeoTrigger solicita cierre|Fermeture demandée par GeoTrigger|Chiusura richiesta da GeoTrigger|GeoTrigger pede fecho",

  done: "Done|Gotowe|Fertig|Listo|Terminé|Fine|Concluído",
  onlyAuto: "Automatic only|Tylko automatyczne|Nur Automatik|Solo automático|Automatique uniquement|Solo automatico|Só automático",
  allClosing: "All closing|Także ręczne|Auch manuell|También manual|Aussi manuel|Anche manuale|Também manual",
  inverted: "Inverted|Odwrócony|Invertiert|Invertido|Inversé|Invertito|Invertido",
  signal: "Signal|Sygnał|Signal|Señal|Signal|Segnale|Sinal",
  mode: "Mode|Tryb|Modus|Modo|Mode|Modalità|Modo",
  level: "State|Stan|Zustand|Estado|État|Stato|Estado",
  impulse: "Pulse|Impuls|Impuls|Pulso|Impulsion|Impulso|Impulso",
  activeValue:
    "Active state|Stan aktywny|Aktiver Zustand|Estado activo|État actif|Stato attivo|Estado ativo",
  holdFor:
    "Delay after clearing (s)|Podtrzymanie po zaniku (s)|Nachlauf (s)|Retardo al desactivar (s)|Délai après arrêt (s)|Ritardo alla fine (s)|Atraso após desativar (s)",
  validFor:
    "Pulse validity (s)|Ważność impulsu (s)|Impulsdauer (s)|Duración del pulso (s)|Durée de l’impulsion (s)|Durata impulso (s)|Duração do impulso (s)",
  autoOnly:
    "Block automatic closing only (including GeoTrigger)|Blokuj tylko automatyczne zamykanie (także GeoTrigger)|Nur Automatik sperren|Solo cierre automático|Fermeture automatique seulement|Solo chiusura automatica|Apenas fecho automático",
  autoBlocked:
    "Autoclose paused|Autozamykanie wstrzymane|Automatik pausiert|Cierre automático en pausa|Fermeture automatique suspendue|Chiusura automatica sospesa|Fecho automático suspenso",
  levelHelp:
    "Active until the signal clears.|Blokuje przez cały czas aktywności sygnału.|Sperrt solange aktiv.|Bloquea mientras esté activo.|Bloque tant que le signal est actif.|Blocca finché attivo.|Bloqueia enquanto ativo.",
  pulseHelp:
    "Countdown starts when the pulse expires, even if still active.|Po wygaśnięciu impulsu odliczanie ruszy nawet przy ciągłym true.|Nach Ablauf startet der Timer auch bei true.|Al vencer, el tiempo empieza incluso con true.|Après expiration, le délai démarre même si le signal reste actif.|Alla scadenza il timer parte anche con true.|Após expirar, o tempo começa mesmo com true.",

  disabled:
    "Disable control|Wyłącz sterowanie|Steuerung sperren|Desactivar control|Désactiver la commande|Disabilita controllo|Desativar controlo",
  autoclose_disabled:
    "Disable autoclose|Wyłącz autozamykanie|Automatik sperren|Desactivar cierre automático|Désactiver la fermeture automatique|Disabilita chiusura automatica|Desativar fecho automático",
  duration:
    "Autoclose delay (s)|Czas autozamykania (s)|Verzögerung (s)|Retardo (s)|Délai (s)|Ritardo (s)|Atraso (s)",
  geo_disabled:
    "Disable opening via {source}|Wyłącz otwieranie przez {source}|Öffnen über {source} sperren|Desactivar apertura por {source}|Désactiver l’ouverture via {source}|Disabilita apertura da {source}|Desativar abertura por {source}",
  open: "Open|Otwórz|Öffnen|Abrir|Ouvrir|Apri|Abrir",
  close: "Close|Zamknij|Schließen|Cerrar|Fermer|Chiudi|Fechar",
  stop: "Stop|Stop|Stopp|Parar|Arrêter|Ferma|Parar",
  unlock:
    "Unlock|Odrygluj|Entriegeln|Desbloquear|Déverrouiller|Sblocca|Destrancar",
  bolt: "Lock|Zarygluj|Verriegeln|Bloquear|Verrouiller|Blocca|Trancar",
  cycleHint:
    "Select the entity for a single Open / Stop / Close contact.|Wybierz encję wspólnego styku Otwórz / Stop / Zamknij. Osobne wyjście zamykania jest opcjonalne.|Wähle die Entität für den gemeinsamen Kontakt Öffnen / Stopp / Schließen.|Elige la entidad del contacto único Abrir / Parar / Cerrar.|Sélectionnez l’entité du contact unique Ouvrir / Arrêter / Fermer.|Seleziona l’entità del contatto unico Apri / Stop / Chiudi.|Selecione a entidade do contacto único Abrir / Parar / Fechar.",
  cycle:
    "Cyclic pulse|Impuls cykliczny|Schrittimpuls|Impulso cíclico|Impulsion cyclique|Impulso ciclico|Impulso cíclico",
  blocks:
    "Close blockers|Czujki obecności i blokady zamykania|Schließsperren|Bloqueos de cierre|Blocages de fermeture|Blocchi chiusura|Bloqueios de fecho",
  notify:
    "Failure alerts|Powiadomienia o błędzie|Fehlermeldungen|Avisos de error|Alertes d’échec|Avvisi di errore|Alertas de erro",
  held: "GeoTrigger requests open|GeoTrigger żąda otwarcia|GeoTrigger fordert Öffnung|GeoTrigger solicita apertura|Ouverture demandée par GeoTrigger|Apertura richiesta da GeoTrigger|GeoTrigger pede abertura",
  obstacle:
    "Close blocked|Zamykanie zablokowane|Schließen gesperrt|Cierre bloqueado|Fermeture bloquée|Chiusura bloccata|Fecho bloqueado",
  missing:
    "GeoTrigger unavailable|Brak sygnału GeoTrigger|GeoTrigger nicht verfügbar|GeoTrigger no disponible|GeoTrigger indisponible|GeoTrigger non disponibile|GeoTrigger indisponível",
  failed:
    "Autoclose failed. Check the entrance.|Autozamykanie nie powiodło się. Sprawdź wejście.|Automatisches Schließen fehlgeschlagen. Zugang prüfen.|Error de cierre automático. Comprueba el acceso.|Échec de fermeture automatique. Vérifiez l’accès.|Chiusura automatica fallita. Controlla l’ingresso.|Falha no fecho automático. Verifique a entrada.",
  control: "Control|Sterowanie|Steuerung|Control|Commande|Controllo|Controlo",
  inactive:
    "Control disabled|Sterowanie wyłączone|Steuerung gesperrt|Control desactivado|Commande désactivée|Controllo disattivato|Controlo desativado",
  pulse:
    "Use a cover or momentary outputs only|Wybierz cover albo wyjścia impulsowe z samoczynnym wyłączeniem|Cover oder Impulsausgänge verwenden|Usa cover o salidas de impulso|Utiliser cover ou sorties impulsionnelles|Usa cover o uscite impulsive|Use cover ou saídas de impulso",
  autoClose:
    "Autoclose|Autozamykanie|Automatik|Cierre automático|Fermeture automatique|Chiusura automatica|Fecho automático",
  zoneHint: "Turning this off blocks automation and manual AutoEntry commands for this entrance. Monitoring stays on.|Wyłączenie blokuje automatykę i ręczne polecenia AutoEntry dla tego wejścia. Podgląd pozostaje aktywny.|Aus sperrt Automatik und manuelle AutoEntry-Befehle für diesen Zugang. Die Anzeige bleibt aktiv.|Desactivar bloquea la automatización y los comandos manuales de AutoEntry para este acceso. Se mantiene la supervisión.|Désactiver bloque les automatismes et les commandes manuelles AutoEntry de cet accès. Le suivi reste actif.|Disattivando, si bloccano automazione e comandi manuali AutoEntry di questo accesso. Il monitoraggio resta attivo.|Desativar bloqueia a automação e os comandos manuais AutoEntry desta entrada. A monitorização continua.",
  activeHint: "Active requests can take effect as soon as you save.|Aktywne żądania mogą zostać wykonane od razu po zapisaniu.|Aktive Anforderungen können sofort nach dem Speichern wirken.|Las solicitudes activas pueden ejecutarse al guardar.|Les demandes actives peuvent être exécutées dès l’enregistrement.|Le richieste attive possono essere eseguite al salvataggio.|Os pedidos ativos podem ser executados ao guardar.",
  settingsConflict: "Check settings and reopen this panel.|Sprawdź ustawienia i otwórz panel ponownie.|Einstellungen prüfen und erneut öffnen.|Revisa los ajustes y vuelve a abrir el panel.|Vérifiez les réglages et rouvrez le panneau.|Verifica le impostazioni e riapri il pannello.|Verifique as definições e reabra o painel.",
  delayLabel: "Delay|Opóźnienie|Verzögerung|Retardo|Délai|Ritardo|Atraso",
  groupDevices: "All devices|Wszystkie urządzenia|Alle Geräte|Todos los dispositivos|Tous les appareils|Tutti i dispositivi|Todos os dispositivos",
  geoHelp: "How do sources work?|Jak działają źródła?|Wie funktionieren die Quellen?|¿Cómo funcionan las fuentes?|Comment fonctionnent les sources ?|Come funzionano le sorgenti?|Como funcionam as fontes?",
  byEvent: "By event|Według zdarzeń|Nach Ereignis|Por evento|Par événement|Per evento|Por evento",
  journey: "Car events|Zdarzenia auta|Fahrzeugereignisse|Eventos del coche|Événements du véhicule|Eventi auto|Eventos do carro",
  ignore: "No action|Bez zmian|Keine Aktion|Sin acción|Aucune action|Nessuna azione|Sem ação",
  trip_D: "P → D/R at home|P → D/R w domu|P → D/R zu Hause|P → D/R en casa|P → D/R à domicile|P → D/R a casa|P → D/R em casa",
  trip_departure: "Leaving home|Wyjazd z domu|Abfahrt|Salida de casa|Départ|Partenza|Saída",
  trip_arrival: "Approaching home|Powrót w pobliże domu|Ankunft|Llegada|Arrivée|Arrivo|Chegada",
  trip_parkHome: "D/R → P at home after arrival|D/R → P w domu po powrocie|D/R → P nach Ankunft|D/R → P al llegar a casa|D/R → P au retour à domicile|D/R → P al rientro|D/R → P no regresso",
  trip_parkOutside: "Park before the gate|Parking przed bramą|Parken vor dem Tor|Aparcar ante el portón|Stationnement devant le portail|Parcheggio davanti al cancello|Estacionar diante do portão",
  trip_P: "Other shift to P at home|D/R → P w domu bez przyjazdu|Sonstiges P zu Hause|Otros cambios a P en casa|Autre passage en P à domicile|Altri passaggi in P a casa|Outras mudanças para P em casa",
  trip_passed: "Passing without entering|Przejazd obok domu|Vorbeifahrt|Paso de largo|Passage sans entrer|Passaggio senza ingresso|Passagem sem entrada",
  trip_delay: "Departure close delay (s)|Opóźnienie zamknięcia po wyjeździe (s)|Schließverzögerung bei Abfahrt (s)|Retardo de cierre al salir (s)|Délai de fermeture au départ (s)|Ritardo chiusura in uscita (s)|Atraso do fecho ao sair (s)",
  tripWaiting: "Waiting after departure|Oczekiwanie po wyjeździe|Warten nach Abfahrt|Espera tras la salida|Attente après départ|Attesa dopo la partenza|Espera após a saída",
  tripHelp: "A new open request cancels pending closure. A place includes every linked car.|Wymaga GeoTrigger 0.8.4 i aktualnej integracji. Miejsce obejmuje wszystkie przypisane auta. Nowe otwarcie anuluje oczekujące zamknięcie. „Zamknij” blokuje wszystkie otwarcia.|Öffnen bricht das geplante Schließen ab. Ein Ort umfasst alle zugeordneten Autos.|Abrir cancela el cierre pendiente. El lugar incluye todos los coches vinculados.|Une ouverture annule la fermeture prévue. Le lieu inclut tous les véhicules associés.|L’apertura annulla la chiusura in attesa. Il luogo include tutte le auto associate.|Abrir cancela o fecho pendente. O local inclui todos os carros associados.",
  geoCar: "Car|Samochód|Auto|Coche|Voiture|Auto|Automóvel",
  geoTracker: "Tracker|Lokalizator|Tracker|Localizador|Traceur|Localizzatore|Localizador",
  geoPlace: "All devices at this place|Wszystkie urządzenia przypisane do miejsca|Alle Geräte dieses Orts|Todos los dispositivos del lugar|Tous les appareils de ce lieu|Tutti i dispositivi del luogo|Todos os dispositivos do local",
  geoChoice: "Choose the whole place or individual devices. The place includes devices set to Off here.|Wybierz całe miejsce albo pojedyncze urządzenia. Sygnał miejsca obejmuje też urządzenia ustawione tutaj na „Wył.”.|Wähle den Ort oder einzelne Geräte. Das Ortssignal umfasst auch hier ausgeschaltete Geräte.|Elige el lugar o dispositivos individuales. El lugar incluye los dispositivos desactivados aquí.|Choisissez le lieu ou des appareils individuels. Le lieu inclut les appareils désactivés ici.|Scegli il luogo o i singoli dispositivi. Il luogo include anche i dispositivi disattivati qui.|Escolha o local ou dispositivos individuais. O local inclui os dispositivos desativados aqui.",
  geoOffHint: "Ignore this source.|Ignoruj to źródło.|Diese Quelle ignorieren.|Ignorar esta fuente.|Ignorer cette source.|Ignora questa fonte.|Ignorar esta fonte.",
  geoBothHint: "Every request resets autoclose. The full delay starts when all requests and blockers clear.|Każde żądanie resetuje autozamykanie. Pełny czas jest liczony od ustania wszystkich żądań i blokad.|Jede Anforderung setzt die Automatik zurück. Die volle Zeit startet nach Ende aller Anforderungen und Sperren.|Cada solicitud reinicia el temporizador. El plazo completo empieza al cesar las solicitudes y los bloqueos.|Chaque demande réinitialise le délai. Il démarre après la fin des demandes et blocages.|Ogni richiesta azzera il timer. Il tempo completo parte quando cessano richieste e blocchi.|Cada pedido reinicia o temporizador. O prazo completo começa quando cessam os pedidos e bloqueios.",
  geoBusy: "Autoclose waiting for GeoTrigger|Autozamykanie czeka na zakończenie żądań GeoTrigger|Automatik wartet auf GeoTrigger|Cierre automático en espera de GeoTrigger|Fermeture automatique en attente de GeoTrigger|Chiusura automatica in attesa di GeoTrigger|Fecho automático a aguardar GeoTrigger",
  geoCloseHint: "Respond only to CLOSE. Ignore OPEN.|Reaguj tylko na CLOSE. Ignoruj OPEN.|Nur auf CLOSE reagieren. OPEN ignorieren.|Responder solo a CLOSE. Ignorar OPEN.|Réagir uniquement à CLOSE. Ignorer OPEN.|Rispondi solo a CLOSE. Ignora OPEN.|Responder apenas a CLOSE. Ignorar OPEN.",
  geoLockHint: "For doors, opening unlocks and closing locks.|W przypadku drzwi otwarcie oznacza odryglowanie, a zamknięcie – zaryglowanie zamka.|Bei Türen bedeutet Öffnen entriegeln und Schließen verriegeln.|En puertas, abrir desbloquea y cerrar bloquea la cerradura.|Pour les portes, ouvrir déverrouille et fermer verrouille la serrure.|Per le porte, aprire sblocca e chiudere blocca la serratura.|Nas portas, abrir destranca e fechar tranca a fechadura.",
  off: "Off|Wył.|Aus|No|Non|No|Não",
  geoPriority: "GeoTrigger request active|Aktywne żądanie GeoTrigger ma pierwszeństwo|GeoTrigger aktiv|GeoTrigger activo|GeoTrigger actif|GeoTrigger attivo|GeoTrigger ativo",
  commandBusy: "Previous command in progress|Poprzednie polecenie jest w toku|Voriger Befehl läuft|Orden anterior en curso|Commande précédente en cours|Comando precedente in corso|Comando anterior em curso",
  noControl: "No output configured for this action|Brak wyjścia dla tej komendy|Kein Ausgang für diesen Befehl|Sin salida para esta acción|Aucune sortie pour cette action|Nessuna uscita per questo comando|Sem saída para esta ação",
  unsafePulse: "Shared relay could trigger a different action|Wspólny przekaźnik mógłby wykonać inną komendę. Sprawdź ruch bramy.|Gemeinsames Relais könnte anders schalten|El relé común podría ejecutar otra acción|Le relais commun pourrait déclencher une autre action|Il relè comune potrebbe eseguire un’altra azione|O relé comum pode executar outra ação",
  cardVersion: "Card|Karta|Karte|Tarjeta|Carte|Scheda|Cartão",
  integrationVersion: "Integration|Integracja|Integration|Integración|Intégration|Integrazione|Integração",
  sending: "Sending…|Wysyłanie…|Senden…|Enviando…|Envoi…|Invio…|A enviar…",
  sent: "Command accepted|Polecenie przyjęte|Befehl angenommen|Orden aceptada|Commande acceptée|Comando accettato|Comando aceite",
  waitingLock: "Waiting for lock confirmation…|Czekam na potwierdzenie zamka…|Warte auf Schloss…|Esperando confirmación…|Attente de confirmation…|In attesa di conferma…|A aguardar confirmação…",
  noLock: "No new lock confirmation. Check the door.|Brak nowego potwierdzenia zaryglowania. Sprawdź drzwi.|Keine neue Sperrbestätigung. Tür prüfen.|Cierre sin confirmar. Revisa la puerta.|Verrouillage non confirmé. Vérifiez la porte.|Blocco non confermato. Controlla la porta.|Bloqueio não confirmado. Verifique a porta.",
  noUnlock: "No unlock confirmation. Check the door.|Brak potwierdzenia odryglowania. Sprawdź drzwi.|Entriegelung unbestätigt. Tür prüfen.|Apertura sin confirmar. Revisa la puerta.|Déverrouillage non confirmé. Vérifiez la porte.|Sblocco non confermato. Controlla la porta.|Desbloqueio não confirmado. Verifique a porta.",
  noReply: "No HA response. Check device state.|Brak odpowiedzi HA. Sprawdź stan urządzenia.|Keine HA-Antwort. Gerät prüfen.|HA no responde. Revisa el dispositivo.|HA ne répond pas. Vérifiez l’appareil.|HA non risponde. Controlla il dispositivo.|HA não responde. Verifique o dispositivo.",
  missingCommand: "Install or update AutoEntry and restart HA Core.|W ustawieniach zainstaluj lub zaktualizuj integrację AutoEntry i uruchom ponownie HA Core.|AutoEntry installieren oder aktualisieren und HA Core neu starten.|Instala o actualiza AutoEntry y reinicia HA Core.|Installez ou mettez à jour AutoEntry et redémarrez HA Core.|Installa o aggiorna AutoEntry e riavvia HA Core.|Instale ou atualize AutoEntry e reinicie HA Core.",
  actionBlocked: "Action blocked. Check state and permissions.|Akcja zablokowana. Sprawdź stan urządzenia i uprawnienia.|Aktion gesperrt. Zustand und Rechte prüfen.|Acción bloqueada. Revisa estado y permisos.|Action bloquée. Vérifiez état et droits.|Azione bloccata. Verifica stato e permessi.|Ação bloqueada. Verifique estado e permissões.",
  serviceFailed: "HA service failed. Check HA logs.|Błąd usługi HA. Sprawdź dziennik Home Assistant.|HA-Dienstfehler. Protokoll prüfen.|Error del servicio HA. Revisa el registro.|Erreur du service HA. Vérifiez le journal.|Errore servizio HA. Controlla il registro.|Erro no serviço HA. Verifique o registo.",
  commandError:
    "Command blocked or failed|Komenda zablokowana lub nieudana|Befehl gesperrt oder fehlgeschlagen|Comando bloqueado o fallido|Commande bloquée ou échouée|Comando bloccato o fallito|Comando bloqueado ou falhou",

  reset:
    "Forget cycle|Zapomnij pomiar|Messung löschen|Olvidar ciclo|Oublier la mesure|Elimina misura|Esquecer medição",

  logs: "Event log|Dziennik zdarzeń|Ereignisprotokoll|Registro de eventos|Journal des événements|Registro eventi|Registo de eventos",
  unassigned: "No source assigned|Brak przypisanego źródła|Keine Quelle zugeordnet|Sin fuente asignada|Aucune source associée|Nessuna sorgente assegnata|Sem fonte atribuída",
  entries: "Entrances|Wejścia|Zugänge|Accesos|Accès|Accessi|Acessos",
  settings:
    "Settings|Ustawienia|Einstellungen|Ajustes|Réglages|Impostazioni|Definições",
  gate: "Gate|Brama|Tor|Portón|Portail|Cancello|Portão",
  door: "Door|Drzwi|Tür|Puerta|Porte|Porta|Porta",
  wicket:
    "Wicket|Furtka|Gartentür|Puerta peatonal|Portillon|Cancelletto|Portão pedonal",
  add: "Add entrance|Dodaj wejście|Zugang hinzufügen|Añadir acceso|Ajouter un accès|Aggiungi accesso|Adicionar acesso",
  name: "Name|Nazwa|Name|Nombre|Nom|Nome|Nome",
  contact:
    "Closed sensor|Czujnik zamknięcia|Schließsensor|Sensor de cierre|Capteur de fermeture|Sensore chiusura|Sensor de fecho",
  closedWhen:
    "Closed when|Stan przy zamknięciu|Geschlossen bei|Cerrado cuando|Fermé si|Chiuso se|Fechado quando",
  lamp: "Movement lamp|Lampka ruchu|Bewegungsleuchte|Luz de movimiento|Feu de mouvement|Luce di movimento|Luz de movimento",
  lock: "Lock|Zamek|Schloss|Cerradura|Serrure|Serratura|Fechadura",
  openSeconds:
    "Full opening (s)|Pełne otwarcie (s)|Öffnungszeit (s)|Apertura total (s)|Ouverture totale (s)|Apertura completa (s)|Abertura total (s)",
  closeSeconds:
    "Full closing (s)|Pełne zamknięcie (s)|Schließzeit (s)|Cierre total (s)|Fermeture totale (s)|Chiusura completa (s)|Fecho total (s)",
  auto: "Automatic|Automatycznie|Automatisch|Automático|Automatique|Automatico|Automático",
  hint: "Leave times blank to learn. Run one full open and close cycle with a pause of at least 3 s. Check the estimate.|Zostaw czasy puste, aby uruchomić naukę. Otwórz bramę do końca, odczekaj co najmniej 3 s i zamknij ją. Sprawdź wynik.|Zeiten leer lassen. Ganz öffnen, mindestens 3 s warten und schließen. Schätzung prüfen.|Deja los tiempos vacíos. Abre del todo, espera 3 s o más y cierra. Revisa la estimación.|Laissez les durées vides. Ouvrez à fond, attendez au moins 3 s et fermez. Vérifiez le résultat.|Lascia vuoti i tempi. Apri completamente, attendi almeno 3 s e chiudi. Verifica la stima.|Deixe os tempos em branco. Abra totalmente, espere pelo menos 3 s e feche. Verifique a estimativa.",
  save: "Save|Zapisz|Speichern|Guardar|Enregistrer|Salva|Guardar",
  cancel: "Cancel|Anuluj|Abbrechen|Cancelar|Annuler|Annulla|Cancelar",
  edit: "Edit|Edytuj|Bearbeiten|Editar|Modifier|Modifica|Editar",
  remove: "Delete|Usuń|Löschen|Eliminar|Supprimer|Elimina|Eliminar",
  closed: "Closed|Zamknięte|Geschlossen|Cerrado|Fermé|Chiuso|Fechado",
  opened: "Open|Otwarte|Offen|Abierto|Ouvert|Aperto|Aberto",
  not_closed:
    "Not closed|Niezamknięta|Nicht geschlossen|Sin cerrar|Non fermé|Non chiuso|Por fechar",
  partial:
    "Partly open|Częściowo otwarta|Teilweise offen|Parcialmente abierto|Partiellement ouvert|Parzialmente aperto|Parcialmente aberto",
  opening: "Opening|Otwieranie|Öffnet|Abriendo|Ouverture|Apertura|A abrir",
  closing: "Closing|Zamykanie|Schließt|Cerrando|Fermeture|Chiusura|A fechar",
  moving:
    "Moving|W ruchu|In Bewegung|En movimiento|En mouvement|In movimento|Em movimento",
  unknown:
    "Unknown|Brak danych|Unbekannt|Desconocido|Inconnu|Sconosciuto|Desconhecido",
  locked:
    "Locked|Zaryglowane|Verriegelt|Bloqueado|Verrouillé|Bloccato|Trancado",
  unlocked:
    "Unlocked|Odryglowane|Entriegelt|Desbloqueado|Déverrouillé|Sbloccato|Destrancado",
  locking:
    "Locking|Ryglowanie|Verriegelt…|Bloqueando|Verrouillage|Blocco|A trancar",
  unlocking:
    "Unlocking|Odryglowanie|Entriegelt…|Desbloqueando|Déverrouillage|Sblocco|A destrancar",
  jammed: "Jammed|Zacięty|Blockiert|Atascado|Bloqué|Inceppata|Encravada",
  percent: "Closure|Zamknięcie|Schließgrad|Cierre|Fermeture|Chiusura|Fecho",
  online: "Connected|Połączono|Verbunden|Conectado|Connecté|Connesso|Ligado",
  offline:
    "Disconnected|Brak połączenia|Getrennt|Desconectado|Déconnecté|Disconnesso|Desligado",
  empty:
    "No entrances to display|Brak wejść do wyświetlenia|Keine Zugänge|Sin accesos|Aucun accès|Nessun accesso|Sem acessos",
  language: "Language|Język|Sprache|Idioma|Langue|Lingua|Idioma",
  backup:
    "Download backup|Pobierz kopię|Sicherung herunterladen|Descargar copia|Télécharger la sauvegarde|Scarica backup|Transferir cópia",
  restore:
    "Drop or select a backup to replace settings|Upuść lub wybierz kopię, aby zastąpić ustawienia|Sicherung zum Ersetzen ablegen oder wählen|Suelta o elige copia para sustituir ajustes|Déposer ou choisir une sauvegarde pour remplacer les réglages|Trascina o scegli il backup per sostituire le impostazioni|Largue ou escolha uma cópia para substituir definições",
  admin:
    "Admin-only widgets|Widżety tylko dla administratorów|Widgets nur für Admins|Widgets solo para administradores|Widgets réservés aux admins|Widget solo per amministratori|Widgets só para administradores",
  install:
    "Install integration and cards|Zainstaluj integrację i karty|Integration und Karten installieren|Instalar integración y tarjetas|Installer l’intégration et les cartes|Installa integrazione e schede|Instalar integração e cartões",
  restart:
    "Restart HA Core and add the AutoEntry integration.|Uruchom ponownie HA Core i dodaj integrację AutoEntry.|HA Core neu starten und AutoEntry hinzufügen.|Reinicia HA Core y añade AutoEntry.|Redémarrez HA Core et ajoutez AutoEntry.|Riavvia HA Core e aggiungi AutoEntry.|Reinicie HA Core e adicione AutoEntry.",
  resource:
    "Dashboard resource · JavaScript module|Zasób dashboardu · moduł JavaScript|Dashboard-Ressource · JavaScript-Modul|Recurso del panel · módulo JavaScript|Ressource du tableau · module JavaScript|Risorsa dashboard · modulo JavaScript|Recurso do painel · módulo JavaScript",
  denied:
    "Access denied|Brak dostępu|Zugriff verweigert|Acceso denegado|Accès refusé|Accesso negato|Acesso negado",
  error:
    "Check configuration and connection|Sprawdź konfigurację i połączenie|Konfiguration und Verbindung prüfen|Comprueba configuración y conexión|Vérifiez la configuration et la connexion|Controlla configurazione e connessione|Verifique configuração e ligação",
  demo: "Preview|Podgląd|Vorschau|Vista previa|Aperçu|Anteprima|Pré-visualização",
  learned:
    "Measured cycle|Zmierzony cykl|Gemessener Zyklus|Ciclo medido|Cycle mesuré|Ciclo misurato|Ciclo medido",
};
export function translate(lang) {
  const i = Object.keys(languages).indexOf((lang || "en").slice(0, 2));
  return (k) => strings[k]?.split("|")[Math.max(0, i)] ?? k;
}
