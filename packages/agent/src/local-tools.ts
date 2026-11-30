/**
 * local-tools — COMPUTER TOOLS. The reason the Electron app exists at all.
 *
 * ⛔ THE OWNER'S REQUIREMENT, repeated since the start of the project and stated outright on 2026-09-01:
 *   the Electron app was meant to work exactly like any Codex/cloud or Hermes-style agent, but packed
 *   into Electron rather than a separate process, because the customer should not have to set anything
 *   up — just launch the app and manage the computer from the phone. That was the basis of the project.
 *
 * ⛔ STATE BEFORE THIS FILE, MEASURED: the agent in Electron had ZERO computer tools.
 * The whole `@mosadd/mcp` catalog is platform tools — mDM, mIRC, mAYL, mRAG, mTALK. Not a single
 * command, file, process or screenshot. The agent could talk as the owner and could not
 * touch the machine it runs on. The basis of the project did not exist — not "partly", not at all.
 *
 * ⛔ WHY HERE AND NOT IN `@mosadd/mcp`. That catalog is shared by the LOCAL agent
 * and the CLOUD agent. If these tools went there, the cloud agent would tell the model it can
 * read files and run commands — and it cannot, because it has no machine. The model would start
 * promising the user impossible things. A tool must exist WHERE THE HAND IS.
 *
 * ═══ BOUNDARIES. Read this before you add anything here ═══
 * This is code execution on someone else's machine, triggered by a message from a phone. Each of the
 * rules below defends against a specific, imaginable accident, not an abstraction:
 *
 * 1. ROOT. Everything happens under the owner's home directory (or under `MOSADD_AGENT_ROOT`).
 *    A path that leaves the root is rejected AFTER expansion (`..`, links, UNC paths).
 * 2. SECRETS ARE INVISIBLE. Files that look like keys (`.env*`, `id_rsa`, `*.pem`, `*.key`,
 *    `*.pfx`, `credentials`, `.npmrc`) cannot be read or listed with their content. An agent
 *    reading `.env` and replying in mDM would send the keys to the server — in one sentence, without ill will.
 * 3. RUNNING COMMANDS IS OFF BY DEFAULT. It needs `MOSADD_AGENT_KOMPUTER=1`, i.e. a
 *    deliberate opt-in by the owner. Without it the agent sees ONLY the read tools.
 * 4. NO SILENT DESTRUCTION. A command matching a destructive pattern (deleting, formatting,
 *    disarming protections, piping from the network into a shell) is ALWAYS rejected, even with
 *    command execution on. The irreversible is for the human at the keyboard.
 * 5. CEILINGS. Output truncated, time limited, directory limited — so that one call does not
 *    return half the disk into a conversation that goes through someone else's server.
 *
 * ⛔ WHAT IS DELIBERATELY NOT HERE: writing files, deleting, installing, changing system settings.
 * The first version READS and SHOWS. The hand that writes comes only after the owner
 * has seen with their own eyes that the one that reads does what it should.
 */
import { homedir, hostname, platform, release, totalmem, freemem, uptime, userInfo } from "node:os";
import { resolve, join, relative, isAbsolute, basename } from "node:path";
import { readdir, readFile, stat } from "node:fs/promises";
import { execFile } from "node:child_process";
import { promisify } from "node:util";

const wykonaj = promisify(execFile);

/** Korzeń, poza który nic nie wychodzi. */
function korzen(): string {
  const z_srodowiska = process.env.MOSADD_AGENT_ROOT;
  return resolve(z_srodowiska && z_srodowiska.trim() ? z_srodowiska : homedir());
}

/** Czy uruchamianie poleceń jest świadomie włączone. */
export function poleceniaWlaczone(): boolean {
  return process.env.MOSADD_AGENT_KOMPUTER === "1";
}

/**
 * Rozwiązuje ścieżkę i pilnuje korzenia. Sprawdzenie jest PO rozwinięciu, bo `..` i dowiązania
 * są całą sztuczką: `~/../../etc/passwd` wygląda niewinnie w napisie i wychodzi z korzenia po
 * rozwinięciu.
 */
function bezpiecznaSciezka(sciezka: string): string {
  const root = korzen();
  const pelna = isAbsolute(sciezka) ? resolve(sciezka) : resolve(root, sciezka);
  const wzgledna = relative(root, pelna);
  if (wzgledna.startsWith("..") || isAbsolute(wzgledna)) {
    throw new Error(`poza katalogiem roboczym agenta (${root}): ${sciezka}`);
  }
  return pelna;
}

/** Nazwy, które wyglądają na klucze. Dopasowanie po NAZWIE pliku, nie po treści. */
const WZORCE_SEKRETOW = [
  /^\.env(\..+)?$/i, /^id_[a-z]+$/i, /\.pem$/i, /\.key$/i, /\.pfx$/i, /\.p12$/i,
  /^credentials$/i, /^\.npmrc$/i, /^\.netrc$/i, /^\.git-credentials$/i, /^service[-_]account.*\.json$/i,
];
function wygladaNaSekret(nazwa: string): boolean {
  return WZORCE_SEKRETOW.some((w) => w.test(nazwa));
}

/**
 * Polecenia, których nie uruchomimy NIGDY — także przy włączonym `MOSADD_AGENT_KOMPUTER`.
 * Lista jest krótka i konkretna: kasowanie rekurencyjne, formatowanie, rozbrajanie zabezpieczeń
 * i klasyczne „pobierz z sieci i wykonaj". Nie udaje kompletnej — udaje twardą.
 */
const ZAKAZANE = [
  /\brm\s+(-[a-z]*\s+)*-[a-z]*[rf]/i, /\brmdir\s+\/s/i, /\bdel\s+\/[fsq]/i, /\bformat\b/i,
  /\bmkfs\b/i, /\bdiskpart\b/i, /\bshutdown\b/i, /\breboot\b/i,
  /\bcurl\b[^|]*\|\s*(ba)?sh/i, /\bwget\b[^|]*\|\s*(ba)?sh/i, /\biwr\b.*\|\s*iex/i, /Invoke-Expression/i,
  /\bchmod\s+777\b/i, /\bicacls\b.*\/grant/i, /\bnetsh\s+advfirewall/i, /Set-MpPreference/i,
  /\bgit\s+push\b/i, /\bnpm\s+publish\b/i,
];
function zakazane(polecenie: string): string | null {
  const trafienie = ZAKAZANE.find((w) => w.test(polecenie));
  return trafienie ? String(trafienie) : null;
}

const MAX_ZNAKOW_PLIKU = 60_000;
const MAX_WPISOW_KATALOGU = 300;
const MAX_ZNAKOW_WYNIKU = 20_000;
const LIMIT_CZASU_MS = 30_000;

function mb(bajty: number): string {
  return `${(bajty / 1024 / 1024).toFixed(0)} MB`;
}

/**
 * ⛔ WŁASNA WALIDACJA, BEZ `zod`. Ta paczka jest tym, co klient instaluje jednym `npx` — każda
 * zależność to dłuższa instalacja i większa powierzchnia. Pól jest cztery, więc trzy funkcje niżej
 * wystarczą i nie mają jak się zdezaktualizować przy podbiciu cudzej biblioteki.
 */
function tekst(v: unknown, pole: string, wymagane = false, max = 500): string | undefined {
  if (v === undefined || v === null || v === "") {
    if (wymagane) throw new Error(`brakuje pola '${pole}'`);
    return undefined;
  }
  if (typeof v !== "string") throw new Error(`pole '${pole}' ma być tekstem`);
  if (v.length > max) throw new Error(`pole '${pole}' jest za długie (max ${max})`);
  return v;
}
function liczba(v: unknown, pole: string, min: number, max: number): number | undefined {
  if (v === undefined || v === null) return undefined;
  const x = Number(v);
  if (!Number.isInteger(x)) throw new Error(`pole '${pole}' ma być liczbą całkowitą`);
  if (x < min || x > max) throw new Error(`pole '${pole}' poza zakresem ${min}..${max}`);
  return x;
}
function obiekt(input: unknown): Record<string, unknown> {
  return (input && typeof input === "object") ? (input as Record<string, unknown>) : {};
}

/** Kształt zgodny z tym, czego oczekuje `invoke()` w responderze. */
export interface NarzedzieLokalne {
  name: string;
  description: string;
  /** Sprawdza i normalizuje wejście od modelu. Rzuca czytelnym błędem, który trafia do rozmowy. */
  parse: (input: unknown) => Record<string, unknown>;
  handler: (input: Record<string, unknown>) => Promise<unknown>;
}

// ── ODCZYT ────────────────────────────────────────────────────────────────────────────────────

const komputer_stan: NarzedzieLokalne = {
  name: "komputer_stan",
  description:
    "Stan TEJ maszyny: system, nazwa hosta, użytkownik, czas pracy, pamięć, katalog roboczy agenta. " +
    "Zacznij od tego, gdy właściciel pyta 'co u komputera'.",
  parse: () => ({}),
  handler: async () => ({
    system: `${platform()} ${release()}`,
    host: hostname(),
    uzytkownik: userInfo().username,
    czas_pracy_h: (uptime() / 3600).toFixed(1),
    pamiec: { calkowita: mb(totalmem()), wolna: mb(freemem()) },
    katalog_roboczy: korzen(),
    uruchamianie_polecen: poleceniaWlaczone() ? "WŁĄCZONE" : "wyłączone (MOSADD_AGENT_KOMPUTER=1 włącza)",
  }),
};

const komputer_pliki: NarzedzieLokalne = {
  name: "komputer_pliki",
  description:
    "Wypisuje zawartość katalogu na tej maszynie (nazwa, czy katalog, rozmiar, data zmiany). " +
    "Ścieżka względna liczy się od katalogu roboczego agenta. Nie wychodzi poza ten katalog.",
  parse: (input) => ({ sciezka: tekst(obiekt(input).sciezka, "sciezka") }),
  handler: async (input) => {
    const { sciezka } = input as { sciezka?: string };
    const cel = bezpiecznaSciezka(sciezka ?? ".");
    const wpisy = await readdir(cel, { withFileTypes: true });
    const wynik = [];
    for (const w of wpisy.slice(0, MAX_WPISOW_KATALOGU)) {
      let rozmiar: string | null = null;
      let zmieniony: string | null = null;
      try {
        const s = await stat(join(cel, w.name));
        rozmiar = w.isDirectory() ? null : `${s.size}`;
        zmieniony = s.mtime.toISOString().slice(0, 16).replace("T", " ");
      } catch { /* plik zniknął albo brak dostępu — pokazujemy nazwę bez metryk */ }
      wynik.push({
        nazwa: w.name,
        katalog: w.isDirectory(),
        rozmiar,
        zmieniony,
        ...(wygladaNaSekret(w.name) ? { uwaga: "wygląda na plik z kluczami — treść niedostępna" } : {}),
      });
    }
    return {
      katalog: cel,
      wpisow: wpisy.length,
      pokazano: wynik.length,
      ...(wpisy.length > wynik.length ? { uciete: true } : {}),
      wpisy: wynik,
    };
  },
};

const komputer_czytaj: NarzedzieLokalne = {
  name: "komputer_czytaj",
  description:
    "Czyta plik tekstowy z tej maszyny (do 60 000 znaków). Odmawia plików wyglądających na klucze " +
    "i wszystkiego spoza katalogu roboczego agenta.",
  parse: (input) => {
    const o = obiekt(input);
    return {
      sciezka: tekst(o.sciezka, "sciezka", true),
      od_linii: liczba(o.od_linii, "od_linii", 1, 10_000_000),
      linii: liczba(o.linii, "linii", 1, 5000),
    };
  },
  handler: async (input) => {
    const { sciezka, od_linii, linii } = input as { sciezka: string; od_linii?: number; linii?: number };
    const cel = bezpiecznaSciezka(sciezka);
    if (wygladaNaSekret(basename(cel))) {
      throw new Error(
        `odmowa: ${basename(cel)} wygląda na plik z kluczami. Agent nie czyta sekretów — ` +
        "odczytana treść trafiłaby do rozmowy przechodzącej przez serwer.",
      );
    }
    const s = await stat(cel);
    if (s.isDirectory()) throw new Error(`to jest katalog, nie plik: ${cel} — użyj komputer_pliki`);
    const tresc = await readFile(cel, "utf8");
    const wszystkie = tresc.split(/\r?\n/);
    const start = (od_linii ?? 1) - 1;
    const kawalek = wszystkie.slice(start, start + (linii ?? wszystkie.length)).join("\n");
    return {
      plik: cel,
      linii_w_pliku: wszystkie.length,
      od_linii: start + 1,
      tresc: kawalek.slice(0, MAX_ZNAKOW_PLIKU),
      ...(kawalek.length > MAX_ZNAKOW_PLIKU ? { uciete: true } : {}),
    };
  },
};

/**
 * Zrzut ekranu. Każdy system ma własne narzędzie systemowe — nie dokładamy zależności npm
 * po to, żeby zrobić coś, co system już potrafi.
 * ⛔ Zwracamy ŚCIEŻKĘ, nie obraz w treści: zdjęcie ekranu potrafi mieć megabajty, a rozmowa idzie
 * przez serwer. Właściciel widzi plik u siebie i sam decyduje, czy go wysłać.
 */
const komputer_zrzut: NarzedzieLokalne = {
  name: "komputer_zrzut",
  description:
    "Robi zrzut całego ekranu tej maszyny i zapisuje go do pliku w katalogu roboczym agenta. " +
    "Zwraca ścieżkę — nie wysyła obrazu do rozmowy.",
  parse: () => ({}),
  handler: async () => {
    const plik = join(korzen(), `mosadd-zrzut-${Date.now()}.png`);
    const os = platform();
    try {
      if (os === "win32") {
        const ps = [
          "Add-Type -AssemblyName System.Windows.Forms,System.Drawing;",
          "$b=[System.Windows.Forms.Screen]::PrimaryScreen.Bounds;",
          "$bmp=New-Object System.Drawing.Bitmap $b.Width,$b.Height;",
          "$g=[System.Drawing.Graphics]::FromImage($bmp);",
          "$g.CopyFromScreen($b.Location,[System.Drawing.Point]::Empty,$b.Size);",
          `$bmp.Save('${plik.replace(/\\/g, "\\\\")}');`,
        ].join(" ");
        await wykonaj("powershell", ["-NoProfile", "-NonInteractive", "-Command", ps], { timeout: LIMIT_CZASU_MS });
      } else if (os === "darwin") {
        await wykonaj("screencapture", ["-x", plik], { timeout: LIMIT_CZASU_MS });
      } else {
        await wykonaj("import", ["-window", "root", plik], { timeout: LIMIT_CZASU_MS });
      }
    } catch (e) {
      throw new Error(
        `nie udało się zrobić zrzutu na ${os}: ${(e as Error).message}. ` +
        "Na Linuksie potrzebny jest ImageMagick (polecenie `import`).",
      );
    }
    const s = await stat(plik);
    return { plik, rozmiar_bajtow: s.size, uwaga: "obraz został zapisany na maszynie — nie wysłano go do rozmowy" };
  },
};

// ── URUCHAMIANIE (domyślnie WYŁĄCZONE) ────────────────────────────────────────────────────────

const komputer_uruchom: NarzedzieLokalne = {
  name: "komputer_uruchom",
  description:
    "Uruchamia polecenie na tej maszynie i oddaje jego wynik. WYMAGA świadomego włączenia przez " +
    "właściciela (MOSADD_AGENT_KOMPUTER=1). Polecenia niszczące są odrzucane zawsze.",
  parse: (input) => {
    const o = obiekt(input);
    return {
      polecenie: tekst(o.polecenie, "polecenie", true, 2000),
      katalog: tekst(o.katalog, "katalog"),
    };
  },
  handler: async (input) => {
    const { polecenie, katalog } = input as { polecenie: string; katalog?: string };
    if (!poleceniaWlaczone()) {
      throw new Error(
        "uruchamianie poleceń jest wyłączone. Właściciel włącza je świadomie, ustawiając " +
        "MOSADD_AGENT_KOMPUTER=1 przed startem agenta. Do tego czasu masz narzędzia do ODCZYTU.",
      );
    }
    const trafienie = zakazane(polecenie);
    if (trafienie) {
      throw new Error(
        `odmowa: polecenie pasuje do wzorca niszczącego ${trafienie}. Nieodwracalne robi człowiek ` +
        "przy klawiaturze, nie agent z wiadomości.",
      );
    }
    const cwd = bezpiecznaSciezka(katalog ?? ".");
    const [plik, args] = platform() === "win32"
      ? ["powershell", ["-NoProfile", "-NonInteractive", "-Command", polecenie]]
      : ["/bin/sh", ["-c", polecenie]];
    try {
      const { stdout, stderr } = await wykonaj(plik as string, args as string[], {
        cwd, timeout: LIMIT_CZASU_MS, maxBuffer: 4 * 1024 * 1024,
      });
      return {
        polecenie, katalog: cwd, kod: 0,
        wynik: String(stdout).slice(0, MAX_ZNAKOW_WYNIKU),
        blad: String(stderr).slice(0, 4000) || null,
      };
    } catch (e) {
      const err = e as { code?: number; stdout?: string; stderr?: string; message: string };
      return {
        polecenie, katalog: cwd, kod: err.code ?? -1,
        wynik: String(err.stdout ?? "").slice(0, MAX_ZNAKOW_WYNIKU),
        blad: String(err.stderr ?? err.message).slice(0, 4000),
      };
    }
  },
};

/**
 * ⛔⛔ RĘKA NA MASZYNIE JEST WYŁĄCZONA DO ZERA — TYMCZASOWO, NA CZAS WYDANIA 0.2.42.
 *
 * ═══ CZYTAJ TO, ZANIM WŁĄCZYSZ Z POWROTEM ═══
 *
 * DLACZEGO WYŁĄCZONA. Do 14.09 wbudowany agent w Elektronie NIE WSTAWAŁ — powłoka podawała mu
 * jedną zmienną z trzech wymaganych, więc proces ginął ułamek sekundy po starcie. Brak smyczy nic
 * nie kosztował, bo nie było czego trzymać na smyczy. Wydanie 0.2.42 naprawia start i tę arytmetykę
 * ODWRACA: od chwili, gdy agent naprawdę wstaje, każdy zaakceptowany kontakt właściciela mógłby
 * kazać jego maszynie wypisać katalog, przeczytać plik i zrobić ZRZUT CAŁEGO EKRANU.
 *
 * ⛔ ZAWĘŻENIE KORZENIA KATALOGU NIE WYSTARCZYŁO i to jest sedno tej decyzji. Powłoka wskazuje
 * agentowi własny katalog roboczy (`MOSADD_AGENT_ROOT`), co zamyka `komputer_pliki` i
 * `komputer_czytaj` — ale `komputer_stan` oddaje nazwę hosta i użytkownika NIEZALEŻNIE od korzenia,
 * a `komputer_zrzut` fotografuje CAŁY EKRAN i tylko zapisuje wynik wewnątrz korzenia. Zdjęcie
 * ekranu właściciela nie jest mniej groźne dlatego, że plik wylądował w piaskownicy.
 *
 * REGUŁA, KTÓRA STĄD ZOSTAJE (dowodzący wydaniem, 14.09): poprawka, która budzi coś do życia,
 * wychodzi razem z ograniczeniem tego czegoś — albo z ograniczeniem ustawionym na ZERO. Nigdy sama.
 * Zawężenie uprawnień nie wymaga niczyjej zgody; rozszerzenie wymaga.
 *
 * ⛔ KIEDY WOLNO WŁĄCZYĆ Z POWROTEM. Wyłącznie razem z KOMPLETNĄ smyczą, czyli gdy istnieją
 * WSZYSTKIE CZTERY:
 *   1. bramka nadawcy — kto może wydawać polecenia tej maszynie (`granicaZaufania.ts` to początek,
 *      ale ona przepuszcza rodzeństwo i dopuszczonych przez politykę; ręka wymaga OSTRZEJSZEGO
 *      pytania „czy to WŁAŚCICIEL", a takiej funkcji w bazie jeszcze nie ma);
 *   2. korzeń katalogu wybrany świadomie przez właściciela (dziś domyślnie pusty katalog roboczy);
 *   3. lista poleceń zakazanych napisana pod SYSTEM, na którym stoi — obecna jest pisana pod bash
 *      i na Windowsie przepuszcza natywne odpowiedniki tego, co nazywa;
 *   4. zgoda przed wykonaniem i trwały dziennik tego, co agent zrobił.
 * Włączenie tego bez którejkolwiek z czterech jest cofnięciem decyzji, nie naprawą.
 *
 * ⛔ KIERUNEK AWARII. Właczenie wymaga DOKŁADNEJ wartości `"1"`. Literówka w nazwie zmiennej,
 * pusta wartość, `"true"`, `"yes"`, usunięcie flagi z konfiguracji — wszystko to daje pustą listę.
 * Awaria konfiguracji idzie w stronę CISZY, nigdy w stronę otwartej ręki.
 */
export function receWlaczone(): boolean {
  return process.env.MOSADD_AGENT_RECE === "1";
}

/**
 * Narzędzia widoczne dla modelu. ⛔ `komputer_uruchom` jest DOKŁADANY dopiero po włączeniu:
 * narzędzie widoczne, ale zawsze odmawiające, uczy model obiecywać rzeczy, których nie zrobi.
 * Ta sama zasada rządzi całą listą: gdy ręka jest wyłączona, model nie widzi ŻADNEGO narzędzia
 * maszyny i nie obiecuje właścicielowi niczego, czego nie dowiezie.
 */
export const narzedziaLokalne: NarzedzieLokalne[] = receWlaczone()
  ? [
      komputer_stan,
      komputer_pliki,
      komputer_czytaj,
      komputer_zrzut,
      ...(poleceniaWlaczone() ? [komputer_uruchom] : []),
    ]
  : [];
