// ==========================================================================
// Gemeinsame Hilfsfunktionen für alle Module des Virtuellen Bautechnik-Labors.
// Sorgen dafür, dass Zahlen, Beschriftungen und Auflagersymbole in jedem
// Modul gleich dargestellt werden.
// ==========================================================================

// Zahl mit deutschem Dezimalkomma formatieren.
// fmt(3.14159, 2) -> "3,14"   |   fmt(2.5) -> "2,5" (ohne feste Nachkommastellen, höchstens 3)
// Gerundet wird kaufmännisch wie mit dem Taschenrechner: Eine 5 an der ersten weggelassenen Stelle
// rundet vom Betrag her auf (9,375 -> "9,38", -9,375 -> "-9,38", 1,005 -> "1,01"). toFixed() allein
// rundet je nach binärer Darstellung mal ab, mal auf; der winzige Zuschlag (1 + 1e-12) gleicht das aus.
function fmt(value, digits) {
    const num = Number(value);
    const stellen = digits === undefined ? 3 : digits;
    const faktor = Math.pow(10, stellen);
    const gerundet = Math.sign(num) * Math.round(Math.abs(num) * faktor * (1 + 1e-12)) / faktor;
    let s = digits === undefined ? String(gerundet) : gerundet.toFixed(stellen);
    if (/^-0(\.0*)?$/.test(s)) s = s.slice(1); // "-0,0" vermeiden
    return s.replace('.', ',');
}

// Canvas-Text mit Tiefstellung zeichnen: "M_{max} = 12,5 kNm" setzt "max" tiefer und kleiner.
// Berücksichtigt ctx.textAlign (left/start, center, right/end) wie ctx.fillText.
// umriss (optional, Farbe): heller Rand um die Schrift, damit sie auf Linien und Flächen lesbar bleibt.
function fillTextSub(ctx, text, x, y, umriss) {
    const parts = [];
    const re = /_\{([^}]*)\}/g;
    let last = 0, m;
    while ((m = re.exec(text)) !== null) {
        if (m.index > last) parts.push({ t: text.slice(last, m.index), sub: false });
        parts.push({ t: m[1], sub: true });
        last = re.lastIndex;
    }
    if (last < text.length) parts.push({ t: text.slice(last), sub: false });

    const baseFont = ctx.font;
    const sizeMatch = baseFont.match(/(\d+(?:\.\d+)?)px/);
    const size = sizeMatch ? parseFloat(sizeMatch[1]) : 12;
    const subFont = baseFont.replace(/(\d+(?:\.\d+)?)px/, (size * 0.75).toFixed(1) + 'px');

    const widths = parts.map(p => {
        ctx.font = p.sub ? subFont : baseFont;
        return ctx.measureText(p.t).width;
    });
    const total = widths.reduce((a, b) => a + b, 0);

    const align = ctx.textAlign;
    let cx = x;
    if (align === 'center') cx = x - total / 2;
    else if (align === 'right' || align === 'end') cx = x - total;

    ctx.textAlign = 'left';
    parts.forEach((p, i) => {
        ctx.font = p.sub ? subFont : baseFont;
        const py = p.sub ? y + size * 0.3 : y;
        if (umriss) {
            ctx.save();
            ctx.strokeStyle = umriss;
            ctx.lineWidth = 4;
            ctx.lineJoin = 'round';
            ctx.strokeText(p.t, cx, py);
            ctx.restore();
        }
        ctx.fillText(p.t, cx, py);
        cx += widths[i];
    });
    ctx.font = baseFont;
    ctx.textAlign = align;
}

// Auflagersymbol nach Baustatik-Konvention zeichnen.
// (x, y) = Spitze des Dreiecks (Unterkante Träger), type = 'fest' oder 'los'.
// Festlager: Dreieck + Gelenk + schraffierte Bodenlinie.
// Loslager:  Dreieck + Gelenk + zwei Rollen + schraffierte Bodenlinie.
function drawSupport(ctx, x, y, type) {
    ctx.save();
    ctx.setLineDash([]);
    const h = 22;

    // Dreieck
    ctx.fillStyle = '#64748b';
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x - 14, y + h);
    ctx.lineTo(x + 14, y + h);
    ctx.closePath();
    ctx.fill();

    // Gelenk an der Spitze
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(x, y + 4, 3.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    let groundY = y + h + 2;
    if (type === 'los') {
        ctx.fillStyle = '#64748b';
        ctx.beginPath();
        ctx.arc(x - 7, y + h + 4, 3, 0, Math.PI * 2);
        ctx.arc(x + 7, y + h + 4, 3, 0, Math.PI * 2);
        ctx.fill();
        groundY = y + h + 8;
    }

    // Bodenlinie mit Schraffur
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x - 20, groundY);
    ctx.lineTo(x + 20, groundY);
    ctx.stroke();
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 1.5;
    for (let i = -18; i <= 18; i += 6) {
        ctx.beginPath();
        ctx.moveTo(x + i, groundY);
        ctx.lineTo(x + i - 6, groundY + 7);
        ctx.stroke();
    }
    ctx.restore();
}

// ==========================================================================
// Schichten im Deckenschnitt (Modul 3 Lastannahme, Modul 8 Detail des Deckenaufbaus):
// Farbe und Schraffur je Baustoff (id wie in LAST_BAUSTOFFE aus statik-core.js).
// schichtFlaeche(ctx, id, x, y, w, h) füllt das Rechteck mit Farbe und Muster und umrandet es.
// ==========================================================================
const SCHICHT_FARBEN = {
    stahlbeton: '#94a3b8', nadelholz: '#d9a35b', bsh: '#d9a35b', zementestrich: '#cbd5e1', calciumsulfatestrich: '#e2e8f0',
    gussasphalt: '#64748b', fliesen: '#fca5a5', parkett: '#b7793f', osb: '#e0b46c', mineralwolle: '#fde68a', eps: '#e0f2fe',
    holzfaser: '#d6c29a', sandkies: '#e7d3a7', kalkzementputz: '#f1f5f9', gipskarton: '#f8fafc', eigen: '#ddd6fe',
    'vegetation-extensiv': '#86efac', 'vegetation-rasen': '#4ade80', 'vegetation-straeucher': '#22c55e',
    'substrat-extensiv': '#a16207', 'substrat-intensiv': '#854d0e', filtervlies: '#f5f5f4', 'drainage-kies': '#d6d3d1',
    'drainage-blaehschiefer': '#a8a29e', 'drainage-element': '#475569', schutzvlies: '#e7e5e4',
    'abdichtung-bitumen': '#1f2937', dampfsperre: '#6b7280', stahl: '#64748b', kunststoffboden: '#93c5fd',
    siebdruckplatte: '#92400e', xps: '#bae6fd', kalkgipsputz: '#f8fafc'
};

function schichtFlaeche(ctx, id, x, y, w, h) {
    ctx.save();
    ctx.fillStyle = SCHICHT_FARBEN[id] || '#e2e8f0';
    ctx.fillRect(x, y, w, h);
    ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
    ctx.strokeStyle = 'rgba(51, 65, 85, 0.35)';
    ctx.fillStyle = 'rgba(51, 65, 85, 0.35)';
    ctx.lineWidth = 1;
    if (id === 'stahlbeton') {            // Punkte und Dreiecke (Beton)
        for (let px = x + 6; px < x + w; px += 14) for (let py = y + 5; py < y + h; py += 11) {
            ctx.beginPath(); ctx.arc(px + ((py / 11) % 2) * 5, py, 1.2, 0, Math.PI * 2); ctx.fill();
        }
    } else if (id === 'mineralwolle' || id === 'holzfaser') {   // Wellenlinie (Dämmung)
        ctx.beginPath();
        for (let px = x; px <= x + w; px += 2) ctx.lineTo(px, y + h / 2 + Math.sin((px - x) / 4) * Math.min(h / 2 - 1, 5));
        ctx.stroke();
    } else if (id.startsWith('vegetation')) {            // Halme
        ctx.strokeStyle = 'rgba(21, 128, 61, 0.7)';
        for (let px = x + 3; px < x + w; px += 6) {
            ctx.beginPath(); ctx.moveTo(px, y + h); ctx.lineTo(px + ((px / 6) % 2 ? 2 : -2), y + 1); ctx.stroke();
        }
    } else if (id.startsWith('substrat')) {               // Krümel
        ctx.fillStyle = 'rgba(254, 243, 199, 0.55)';
        for (let px = x + 4; px < x + w; px += 9) for (let py = y + 4; py < y + h; py += 7) {
            ctx.beginPath(); ctx.arc(px + (py % 3), py, 1.4, 0, Math.PI * 2); ctx.fill();
        }
    } else if (id === 'drainage-kies' || id === 'drainage-blaehschiefer') {
        ctx.strokeStyle = 'rgba(68, 64, 60, 0.6)';
        for (let px = x + 5; px < x + w; px += 10) for (let py = y + 5; py < y + h; py += 8) {
            ctx.beginPath(); ctx.arc(px + (py % 2) * 4, py, 3, 0, Math.PI * 2); ctx.stroke();
        }
    } else if (id === 'drainage-element') {               // Noppen
        ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
        for (let px = x + 4; px < x + w; px += 10) ctx.fillRect(px, y + 1, 5, Math.max(1, h - 2));
    } else if (id === 'sandkies') {
        for (let px = x + 3; px < x + w; px += 7) for (let py = y + 3; py < y + h; py += 6) {
            ctx.beginPath(); ctx.arc(px + (py % 2) * 3, py, 0.9, 0, Math.PI * 2); ctx.fill();
        }
    } else if (['nadelholz', 'bsh', 'parkett', 'osb'].includes(id)) {   // Holzmaserung
        for (let py = y + 3; py < y + h; py += 4) {
            ctx.beginPath(); ctx.moveTo(x, py); ctx.lineTo(x + w, py + 1); ctx.stroke();
        }
    } else if (id === 'zementestrich' || id === 'calciumsulfatestrich') {
        for (let px = x + 4; px < x + w; px += 9) { ctx.beginPath(); ctx.arc(px, y + h / 2, 0.8, 0, Math.PI * 2); ctx.fill(); }
    }
    ctx.restore();
    ctx.save();
    ctx.strokeStyle = '#475569'; ctx.lineWidth = 1;
    ctx.strokeRect(x, y, w, h);
    ctx.restore();
}

// Protokoll der Erfolgskontrolle in einheitlichem Format als Textdatei herunterladen.
// entries: [{ zeit, aufgabe, details: ['Zeile', ...], richtig, gesamt }]
// optionen (für Projektwerkzeuge ohne Bewertung, Modul 9 und 10): { kopf: 'Projektprotokoll',
//   eintrag: 'Variante', datei: 'projektprotokoll' } – Einträge ohne gesamt erscheinen ohne „richtig“-Zeile.
function exportProtocol(modulNr, modulTitel, studentName, entries, optionen = {}) {
    if (!entries.length) return;
    const kopf = optionen.kopf || 'Erfolgskontrolle';
    const eintrag = optionen.eintrag || 'Aufgabe';
    const name = studentName.trim() || '—';
    let text = `${kopf} – Modul ${modulNr}: ${modulTitel}\n`;
    text += `Name: ${name}\n`;
    text += `Exportiert am: ${new Date().toLocaleString('de-DE')}\n`;
    text += `${'='.repeat(50)}\n\n`;
    entries.forEach((e, i) => {
        text += `${eintrag} ${i + 1} (${e.zeit})\n`;
        text += `  ${e.aufgabe}\n`;
        (e.details || []).forEach(line => { text += `    ${line}\n`; });
        text += e.gesamt ? `  Ergebnis: ${e.richtig}/${e.gesamt} richtig\n\n` : '\n';
    });
    const richtig = entries.reduce((s, e) => s + (e.richtig || 0), 0);
    const gesamt = entries.reduce((s, e) => s + (e.gesamt || 0), 0);
    text += `${'='.repeat(50)}\n`;
    text += gesamt
        ? `Gesamt: ${entries.length} ${eintrag}(n), ${richtig}/${gesamt} richtig (${Math.round(100 * richtig / gesamt)} %)\n`
        : `Gesamt: ${entries.length} ${eintrag}(n)\n`;

    const safeName = name !== '—' ? name.replace(/[^a-zA-Z0-9äöüÄÖÜß_-]/g, '_') : 'protokoll';
    const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.download = `${optionen.datei || 'erfolgskontrolle'}_modul${modulNr}_${safeName}.txt`;
    link.href = url;
    link.click();
    URL.revokeObjectURL(url);
}

// Labor 3.0: Die Lastannahme ist neu Modul 3, die bisherigen Module 3–6 sind zu 4–7 geworden.
// Gespeicherten Fortschritt deshalb einmalig zur neuen Modulnummer umziehen (von hinten nach vorn,
// damit nichts überschrieben wird). Danach merkt sich das Labor, dass der Umzug erledigt ist.
(function fortschrittUmnummerieren() {
    const erledigt = 'bautechnik-labor:nummerierung:v3';
    try {
        if (localStorage.getItem(erledigt)) return;
        for (const alt of [6, 5, 4, 3]) {
            const von = `bautechnik-labor:modul-${alt}:fortschritt:v1`;
            const nach = `bautechnik-labor:modul-${alt + 1}:fortschritt:v1`;
            const wert = localStorage.getItem(von);
            if (wert !== null) {
                localStorage.setItem(nach, wert);
                localStorage.removeItem(von);
            }
        }
        localStorage.setItem(erledigt, '1');
    } catch (error) { /* kein lokaler Speicher (z. B. privater Modus): nichts umzuziehen */ }
})();

// Optionales Speichern von Eingaben und abgeschlossenen Übungsversuchen auf diesem Gerät.
function initLearningProgress(modulNr, options = {}) {
    const key = `bautechnik-labor:modul-${modulNr}:fortschritt:v1`;
    const enabledKey = 'bautechnik-labor:fortschritt-aktiv';
    const badge = document.querySelector('.lab-badge');
    const header = badge && badge.parentElement ? badge.parentElement.parentElement : null;
    if (!header) throw new Error(`Kopfzeile für Modul ${modulNr} nicht gefunden.`);

    const control = document.createElement('div');
    control.className = 'lab-progress-control';
    const label = document.createElement('label');
    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.className = 'lab-progress-toggle';
    checkbox.setAttribute('aria-label', 'Fortschritt auf diesem Gerät speichern');
    label.append(checkbox, document.createTextNode(' Fortschritt speichern'));

    const clearButton = document.createElement('button');
    clearButton.type = 'button';
    clearButton.className = 'lab-progress-clear';
    clearButton.textContent = 'Daten löschen';
    clearButton.disabled = true;

    const status = document.createElement('span');
    status.className = 'lab-progress-status';
    status.setAttribute('role', 'status');
    status.setAttribute('aria-live', 'polite');
    control.append(label, clearButton, status);
    header.appendChild(control);
    let restoreBlocked = false;

    function setStatus(message, isError = false) {
        status.textContent = message;
        status.classList.toggle('is-error', isError);
    }

    function captureControls() {
        const values = {};
        document.querySelectorAll('input[id], select[id], textarea[id]').forEach(input => {
            if (input.classList.contains('lab-progress-toggle') ||
                input.type === 'password' || input.type === 'file' ||
                /^studentName/i.test(input.id)) return;
            values[input.id] = input.type === 'checkbox' || input.type === 'radio'
                ? input.checked
                : input.value;
        });
        return values;
    }

    function restoreControls(values) {
        Object.entries(values || {}).forEach(([id, value]) => {
            const input = document.getElementById(id);
            if (!input || input.classList.contains('lab-progress-toggle')) return;
            if (input.type === 'checkbox' || input.type === 'radio') input.checked = value === true;
            else input.value = String(value);
        });
    }

    function save() {
        if (!checkbox.checked || restoreBlocked) return;
        try {
            const record = {
                version: 1,
                savedAt: new Date().toISOString(),
                controls: captureControls(),
                custom: options.capture ? options.capture() : null
            };
            localStorage.setItem(key, JSON.stringify(record));
            clearButton.disabled = false;
            setStatus('Auf diesem Gerät gespeichert.');
        } catch (error) {
            setStatus(`Speichern nicht möglich: ${error.message || error}`, true);
        }
    }

    function restore() {
        let record;
        try {
            const raw = localStorage.getItem(key);
            if (!raw) {
                setStatus('Speichern ist aktiviert. Bisher gibt es hier noch keinen gespeicherten Stand.');
                return 'empty';
            }
            record = JSON.parse(raw);
            if (record.version !== 1 || !record.controls || typeof record.controls !== 'object') {
                throw new Error('Der gespeicherte Stand hat ein unbekanntes Format.');
            }
            restoreControls(record.controls);
            if (options.restore) options.restore(record.custom);
            restoreBlocked = false;
            clearButton.disabled = false;
            const savedAt = new Date(record.savedAt);
            const time = Number.isNaN(savedAt.getTime()) ? '' : ` (${savedAt.toLocaleString('de-DE')})`;
            setStatus(`Gespeicherter Stand wiederhergestellt${time}.`);
            return 'restored';
        } catch (error) {
            restoreBlocked = true;
            setStatus(`Wiederherstellen nicht möglich: ${error.message || error}`, true);
            return 'error';
        }
    }

    let saveTimer;
    function scheduleSave() {
        if (!checkbox.checked) return;
        window.clearTimeout(saveTimer);
        saveTimer = window.setTimeout(save, 250);
    }
    document.addEventListener('input', scheduleSave);
    document.addEventListener('change', scheduleSave);

    checkbox.addEventListener('change', () => {
        try {
            localStorage.setItem(enabledKey, checkbox.checked ? '1' : '0');
        } catch (error) {
            checkbox.checked = false;
            setStatus(`Speichereinstellung nicht verfügbar: ${error.message || error}`, true);
            return;
        }
        if (checkbox.checked) {
            if (restore() === 'empty') save();
        } else {
            setStatus('Speichern pausiert. Bereits gespeicherte Daten bleiben erhalten.');
        }
    });

    clearButton.addEventListener('click', () => {
        try {
            localStorage.removeItem(key);
            restoreBlocked = false;
            clearButton.disabled = true;
            setStatus('Gespeicherter Stand dieses Moduls wurde gelöscht.');
        } catch (error) {
            setStatus(`Löschen nicht möglich: ${error.message || error}`, true);
        }
    });

    try {
        checkbox.checked = localStorage.getItem(enabledKey) === '1';
        if (checkbox.checked) restore();
    } catch (error) {
        checkbox.disabled = true;
        clearButton.disabled = true;
        setStatus(`Lokaler Speicher ist nicht verfügbar: ${error.message || error}`, true);
    }

    return { save };
}

// ==========================================================================
// Mitwachsende Zeichenfläche für Handy, Tablet und Vollbild.
// Die Zeichnung wird in einer logischen Breite W angelegt, die der tatsächlichen Breite auf dem
// Bildschirm entspricht (begrenzt auf minBreite … maxBreite). Text bleibt dadurch auch auf dem Handy
// so groß wie im übrigen Seitentext. Ist der Bildschirm breiter als maxBreite (Desktop, Vollbild),
// wird die Zeichnung nur noch vergrößert. Scharf auf hochauflösenden Displays (devicePixelRatio).
//
// Mit festeBreite (z. B. 800) gilt ab der Breite schmalAb (Standard 600 px) immer W = festeBreite:
// Die bewährte Desktop-Zeichnung bleibt unverändert und wird nur skaliert. Darunter zeichnet das
// Modul ein eigenes, schmales Layout mit W < schmalAb.
//
//   const z = responsiveCanvas(canvas, 400, (ctx, W, H) => { ... }, { maxBreite: 900 });
//   z.zeichne()          erneut zeichnen (z. B. nach neuen Eingabewerten oder in einer Animation)
//   z.setze(fn)          neue Zeichenfunktion (ctx, W, H) hinterlegen und zeichnen
//   z.vorbereiten(H)     Zeichenfläche selbst vorbereiten (optional mit neuer Höhe H): { ctx, W, H }
//   z.punkt(x, y)        Bildschirmkoordinaten (clientX/clientY) in Zeichnungskoordinaten umrechnen
//   z.mass()             { W, H, s }: s = Bildschirmpixel je Zeichnungseinheit
// hoehe darf eine Zahl oder eine Funktion der logischen Breite W sein.
// Im HTML bleibt width="900" (bzw. die bisherige Breite) stehen, damit labor.js den Vollbild-Knopf
// ergänzt, und data-responsive="1", damit kein Hinweis zum Querformat erscheint.
// ==========================================================================
function responsiveCanvas(canvas, hoehe, zeichne, optionen = {}) {
    const { minBreite = 320, maxBreite = 900, festeBreite = 0, schmalAb = 600 } = optionen;
    canvas.dataset.responsive = '1';
    let mass = null;
    let malen = zeichne || null;
    const hoeheFuer = W => (typeof hoehe === 'function' ? hoehe(W) : hoehe);
    const logischeBreite = breite => (festeBreite && breite >= schmalAb)
        ? festeBreite
        : Math.min(maxBreite, Math.max(minBreite, breite));
    const messen = () => {
        const b = canvas.getBoundingClientRect().width;
        return b >= 1 ? b : 0;
    };

    function anwenden(breite, H) {
        const W = logischeBreite(breite);
        const s = breite / W;
        const dpr = window.devicePixelRatio || 1;
        const bw = Math.max(1, Math.round(breite * dpr));
        const bh = Math.max(1, Math.round(H * s * dpr));
        if (canvas.width !== bw) canvas.width = bw;
        if (canvas.height !== bh) canvas.height = bh;
        mass = { breite, W, H, s, dpr };
    }

    function vorbereiten(H) {
        // Unsichtbar (zugeklappt, anderer Teil): mit der zuletzt bekannten bzw. der Desktop-Breite arbeiten
        const breite = messen() || (mass ? mass.breite : (festeBreite || maxBreite));
        const neueH = H !== undefined ? H : hoeheFuer(logischeBreite(breite));
        if (!mass || Math.abs(breite - mass.breite) >= 0.5 || neueH !== mass.H) anwenden(breite, neueH);
        const ctx = canvas.getContext('2d');
        ctx.setTransform(mass.s * mass.dpr, 0, 0, mass.s * mass.dpr, 0, 0);
        ctx.clearRect(0, 0, mass.W, mass.H);
        return { ctx, W: mass.W, H: mass.H };
    }

    function zeichnen() {
        if (!malen) return;
        const { ctx, W, H } = vorbereiten();
        malen(ctx, W, H);
    }

    function beiGroessenaenderung() {
        const breite = messen();
        if (!breite || (mass && Math.abs(breite - mass.breite) < 0.5)) return;
        zeichnen();
    }
    if (typeof ResizeObserver !== 'undefined') new ResizeObserver(beiGroessenaenderung).observe(canvas);
    window.addEventListener('resize', beiGroessenaenderung);

    return {
        neu: zeichnen,
        zeichne: zeichnen,
        setze(fn) { malen = fn; zeichnen(); },
        vorbereiten,
        mass: () => mass,
        // logische Breite für die aktuelle Größe auf dem Bildschirm (ohne neu zu zeichnen)
        breite: () => logischeBreite(messen() || (mass ? mass.breite : (festeBreite || maxBreite))),
        punkt(clientX, clientY) {
            const r = canvas.getBoundingClientRect();
            const W = mass ? mass.W : canvas.width, H = mass ? mass.H : canvas.height;
            return { x: (clientX - r.left) * W / r.width, y: (clientY - r.top) * H / r.height };
        }
    };
}

// ==========================================================================
// Unterricht am Beamer / Tablet
// 1) Präsentationsmodus: Knopf neben dem Modul-Badge vergrößert Schrift und Bedienelemente
//    (alle Größen hängen an rem). Die Einstellung gilt für alle Module und bleibt beim
//    Wechsel zwischen den Seiten erhalten.
// 2) Vollbild: Jede große Zeichenfläche bekommt oben rechts einen ⛶-Knopf. Im Vollbild wird die
//    Zeichnung formatfüllend skaliert; Ziehen per Maus/Finger funktioniert weiter. Esc beendet.
// ==========================================================================
(function initUnterrichtsansicht() {
    if (typeof document === 'undefined') return;   // in Node (Tests) gibt es keine Seite
    const STORAGE_KEY = 'bautechnik-labor:praesentation';
    const root = document.documentElement;

    function readSetting() {
        try { return localStorage.getItem(STORAGE_KEY) === '1'; } catch (e) { return false; }
    }
    function saveSetting(on) {
        try { localStorage.setItem(STORAGE_KEY, on ? '1' : '0'); } catch (e) { /* z. B. privater Modus */ }
    }

    // ---------- Präsentationsmodus ----------
    const badge = document.querySelector('.lab-badge');
    if (badge) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'lab-present-btn';
        badge.insertAdjacentElement('afterend', btn);
        const apply = on => {
            root.classList.toggle('lab-present', on);
            btn.textContent = on ? '🖥️ Präsentation: an' : '🖥️ Präsentation';
            btn.setAttribute('aria-pressed', on ? 'true' : 'false');
            btn.title = on ? 'Normale Schriftgröße' : 'Große Schrift für Beamer und Tafel';
            // Canvas-Elemente mit festen Pixelgrößen (z. B. Tooltips) neu positionieren lassen
            window.dispatchEvent(new Event('resize'));
        };
        apply(readSetting());
        btn.addEventListener('click', () => {
            const on = !root.classList.contains('lab-present');
            saveSetting(on);
            apply(on);
        });
    }

    // ---------- Hinweis auf dem Handy im Hochformat ----------
    // Feste Zeichnungen (900 px breit) werden auf dem Handy stark verkleinert. Quer gehalten sind sie
    // etwa doppelt so groß. Mitwachsende Zeichnungen (responsiveCanvas, data-responsive="1")
    // brauchen den Hinweis nicht. Derzeit wachsen alle Zeichnungen mit; der Hinweis bleibt für
    // künftige Module mit fester Zeichnung.
    document.querySelectorAll('canvas').forEach(canvas => {
        if (canvas.width < 700 || canvas.dataset.responsive) return;
        if (canvas.parentElement.querySelector(':scope > .lab-rotate-hint')) return;
        const hint = document.createElement('p');
        hint.className = 'lab-rotate-hint';
        hint.textContent = '📱 Tipp: Gerät quer halten, dann wird die Zeichnung größer und die Beschriftung besser lesbar.';
        canvas.insertAdjacentElement('afterend', hint);
    });

    // ---------- Vollbild für Zeichenflächen ----------
    const canFullscreen = !!(root.requestFullscreen || root.webkitRequestFullscreen);
    if (!canFullscreen) return;   // z. B. iPhone-Safari: dort gibt es keine Vollbild-Schnittstelle für Elemente

    const fsElement = () => document.fullscreenElement || document.webkitFullscreenElement;
    const enterFs = el => (el.requestFullscreen || el.webkitRequestFullscreen).call(el);
    const exitFs = () => (document.exitFullscreen || document.webkitExitFullscreen).call(document);

    document.querySelectorAll('canvas').forEach(canvas => {
        if (canvas.width < 700) return;   // kleine Diagramme (z. B. Antwortkarten in Modul 5) auslassen
        const host = canvas.parentElement;
        host.classList.add('lab-fs-host');
        // Seitenverhältnis merken, damit die Zeichnung im Vollbild unverzerrt formatfüllend wird
        const updateRatio = () => canvas.style.setProperty('--lab-ratio', canvas.width / canvas.height);
        updateRatio();
        new MutationObserver(updateRatio).observe(canvas, { attributes: true, attributeFilter: ['width', 'height'] });

        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'lab-fs-btn';
        btn.textContent = '⛶';
        btn.title = 'Zeichnung im Vollbild anzeigen (Esc beendet)';
        btn.setAttribute('aria-label', btn.title);
        btn.addEventListener('click', () => { fsElement() === host ? exitFs() : enterFs(host); });
        host.appendChild(btn);
    });
    const onFsChange = () => {
        document.querySelectorAll('.lab-fs-btn').forEach(b => {
            const active = fsElement() === b.parentElement;
            b.textContent = active ? '✕' : '⛶';
        });
        window.dispatchEvent(new Event('resize'));
    };
    document.addEventListener('fullscreenchange', onFsChange);
    document.addEventListener('webkitfullscreenchange', onFsChange);
})();

// Für die automatischen Tests (Node): Formatierung prüfbar machen. Im Browser ohne Wirkung.
if (typeof module !== 'undefined' && module.exports) {
    module.exports = { fmt };
}
