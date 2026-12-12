// Wilderness Tools — Munter Time Calculator
// time [h] = ( distance [km] + elevation [m] / 100 ) / rate

const RATES = {
  hike: { up: 4, down: 6 },
  ski:  { up: 4, down: 10 },
  bush: { up: 2, down: 2 }
};

const TRAVEL = [
  { id: "hike", label: "Hiking" },
  { id: "ski",  label: "Skiing" },
  { id: "bush", label: "Bushwacking" }
];
const GRADE = { up: "Uphill", down: "Downhill" };

const M_PER_FOOT = 0.3048;
const KM_PER_MILE = 1.609344;

let unit = "metric"; // "metric" | "imperial"
let legs = []; // { grade, travel, distance, elevation }

const $ = (id) => document.getElementById(id);
const legsEl = $("legs");

// --- unit helpers -------------------------------------------------------
const distUnit = () => (unit === "imperial" ? "mi" : "km");
const elevUnit = () => (unit === "imperial" ? "ft" : "m");
const toKM  = (v) => (unit === "imperial" ? v * KM_PER_MILE : v);
const toM   = (v) => (unit === "imperial" ? v * M_PER_FOOT : v);

// --- math ---------------------------------------------------------------
function legUnits(leg) {
  const d = parseFloat(leg.distance) || 0;
  const e = Math.abs(parseFloat(leg.elevation) || 0);
  return toKM(d) + toM(e) / 100;
}
function legRate(leg) {
  return RATES[leg.travel][leg.grade];
}
function legHours(leg) {
  return legUnits(leg) / legRate(leg);
}

// --- formatting ---------------------------------------------------------
function fmtTime(hours) {
  const mins = Math.round(hours * 60);
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  if (h > 0) return `${h} h ${String(m).padStart(2, "0")} m`;
  return `${m} m`;
}
function fmtClock(totalMin) {
  totalMin = ((totalMin % 1440) + 1440) % 1440;
  let h = Math.floor(totalMin / 60);
  const m = Math.round(totalMin % 60);
  const ap = h >= 12 ? "PM" : "AM";
  h = h % 12 || 12;
  return `${h}:${String(m).padStart(2, "0")} ${ap}`;
}
function fmtNum(v, dec) {
  return Number(v).toLocaleString(undefined, {
    maximumFractionDigits: dec, minimumFractionDigits: 0
  });
}

// --- rendering ----------------------------------------------------------
function travelOptions(selected) {
  return TRAVEL.map(
    (t) => `<option value="${t.id}"${t.id === selected ? " selected" : ""}>${t.label}</option>`
  ).join("");
}
function gradeOptions(selected) {
  return Object.entries(GRADE).map(
    ([id, label]) => `<option value="${id}"${id === selected ? " selected" : ""}>${label}</option>`
  ).join("");
}

function render() {
  legsEl.innerHTML = "";
  if (legs.length === 0) {
    const empty = document.createElement("div");
    empty.className = "empty";
    empty.textContent = "No legs yet — add an uphill or downhill leg below.";
    legsEl.appendChild(empty);
    return;
  }
  legs.forEach((leg, i) => {
    const card = document.createElement("div");
    card.className = "leg";
    card.innerHTML = `
      <div class="head">
        <span class="dot"></span> Leg ${i + 1}
        <span class="meta" data-role="meta">—</span>
      </div>
      <div>
        <label class="lbl">Grade</label>
        <select data-role="grade">${gradeOptions(leg.grade)}</select>
      </div>
      <div>
        <label class="lbl">Travel</label>
        <select data-role="travel">${travelOptions(leg.travel)}</select>
      </div>
      <div>
        <label class="lbl">Distance (${distUnit()})</label>
        <input type="number" min="0" step="0.1" inputmode="decimal"
               data-role="distance" placeholder="0" value="${leg.distance}" />
      </div>
      <div>
        <label class="lbl">Elevation change (${elevUnit()})</label>
        <input type="number" min="0" step="50" inputmode="decimal"
               data-role="elevation" placeholder="0" value="${leg.elevation}" />
      </div>
      <div>
        <button class="btn danger remove" type="button" aria-label="Remove leg">✕</button>
      </div>`;

    card.querySelector('[data-role="grade"]').addEventListener("change", (e) => {
      leg.grade = e.target.value; recalc();
    });
    card.querySelector('[data-role="travel"]').addEventListener("change", (e) => {
      leg.travel = e.target.value; recalc();
    });
    card.querySelector('[data-role="distance"]').addEventListener("input", (e) => {
      leg.distance = e.target.value; recalc();
    });
    card.querySelector('[data-role="elevation"]').addEventListener("input", (e) => {
      leg.elevation = e.target.value; recalc();
    });
    card.querySelector(".remove").addEventListener("click", () => {
      legs.splice(i, 1); render(); recalc();
    });

    legsEl.appendChild(card);
  });
}

function addLeg(grade) {
  legs.push({ grade, travel: "ski", distance: "", elevation: "" });
  render();
  recalc();
  const inputs = legsEl.querySelectorAll('[data-role="distance"]');
  if (inputs.length) inputs[inputs.length - 1].focus();
}

// --- totals -------------------------------------------------------------
function recalc() {
  // per-leg meta
  legsEl.querySelectorAll(".leg").forEach((card, i) => {
    const leg = legs[i];
    const u = legUnits(leg);
    const h = legHours(leg);
    card.querySelector('[data-role="meta"]').textContent =
      `${fmtNum(u, 1)} units · ${fmtTime(h)}`;
  });

  // totals
  let dist = 0, elev = 0, hours = 0;
  legs.forEach((leg) => {
    dist += parseFloat(leg.distance) || 0;
    elev += Math.abs(parseFloat(leg.elevation) || 0);
    hours += legHours(leg);
  });
  const restMin = parseFloat($("rest-min").value) || 0;
  const totalMin = hours * 60 + restMin;

  $("r-distance").textContent = `${fmtNum(dist, 1)} ${distUnit()}`;
  $("r-elev").textContent = `${fmtNum(elev, unit === "imperial" ? 0 : 0)} ${elevUnit()}`;
  $("r-travel").textContent = fmtTime(hours);
  $("r-rest").textContent = fmtTime(restMin / 60);
  $("r-total").textContent = fmtTime(totalMin / 60);

  // finish time
  const st = $("start-time").value;
  if (st) {
    const [sh, sm] = st.split(":").map(Number);
    $("r-finish").textContent = fmtClock(sh * 60 + sm + totalMin);
    $("r-finish-row").style.display = "";
  } else {
    $("r-finish").textContent = "—";
  }
}

// --- tabs ---------------------------------------------------------------
function showTab(name) {
  document.querySelectorAll(".tab").forEach((btn) => {
    btn.setAttribute("aria-selected", String(btn.dataset.tab === name));
  });
  $("panel-time").hidden = name !== "time";
  $("panel-temp").hidden = name !== "temp";
}
document.querySelectorAll(".tab").forEach((btn) => {
  btn.addEventListener("click", () => showTab(btn.dataset.tab));
});

// --- temperature calculator ----------------------------------------------
// Standard environmental lapse rate: 6.5 °C per 1000 m.
const LAPSE_C_PER_KM = 6.5;
const TEMP_RANGE = { below: -1000, above: 2000, step: 100 };

const cToF = (c) => c * 9 / 5 + 32;
const fToC = (f) => (f - 32) * 5 / 9;

function tempInputs() {
  const t = parseFloat($("t-temp").value);
  const e = parseFloat($("t-elev").value);
  if (!isFinite(t) || !isFinite(e)) return null;
  // normalize to °C and meters
  return {
    tempC: unit === "imperial" ? fToC(t) : t,
    elevM: unit === "imperial" ? e * M_PER_FOOT : e
  };
}

function fmtTemp(c) {
  const v = unit === "imperial" ? cToF(c) : c;
  return `${fmtNum(v, 1)}${unit === "imperial" ? " °F" : " °C"}`;
}
function fmtElev(m) {
  const v = unit === "imperial" ? m / M_PER_FOOT : m;
  return `${fmtNum(v, 0)} ${elevUnit()}`;
}
function fmtDelta(d) {
  if (d === 0) return "reference";
  const sign = d > 0 ? "+" : "−";
  return `${sign} ${fmtElev(Math.abs(d))}`;
}

function renderTempTable(points) {
  const tbody = $("t-rows");
  tbody.innerHTML = "";
  points.forEach((p) => {
    const tr = document.createElement("tr");
    if (p.d === 0) tr.className = "ref";
    tr.innerHTML =
      `<td>${fmtDelta(p.d)}</td><td>${fmtElev(p.elevM)}</td><td>${fmtTemp(p.tempC)}</td>`;
    tbody.appendChild(tr);
  });
}

function renderTempGraph(points) {
  const svg = $("t-graph");
  const W = 860, H = 340;
  const pad = { left: 58, right: 18, top: 18, bottom: 46 };
  const ys = points.map((p) => p.tempC);
  const yMin = Math.min(...ys), yMax = Math.max(...ys);
  const yPad = Math.max((yMax - yMin) * 0.1, 1);
  const yLo = yMin - yPad, yHi = yMax + yPad;
  const xLo = TEMP_RANGE.below, xHi = TEMP_RANGE.above;
  let out = "";

  const px = (d) => pad.left + ((d - xLo) / (xHi - xLo)) * (W - pad.left - pad.right);
  const py = (t) => pad.top + ((yHi - t) / (yHi - yLo)) * (H - pad.top - pad.bottom);

  // defs: area gradient
  out += `<defs><linearGradient id="t-area" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" style="stop-color:var(--accent);stop-opacity:.35"/>
    <stop offset="1" style="stop-color:var(--accent);stop-opacity:0"/>
  </linearGradient></defs>`;

  // horizontal grid + y labels (nice-ish ticks)
  const yStep = niceStep((yHi - yLo) / 6);
  for (let t = Math.ceil(yLo / yStep) * yStep; t <= yHi; t += yStep) {
    const y = py(t);
    out += `<line class="t-grid" x1="${pad.left}" y1="${y}" x2="${W - pad.right}" y2="${y}"/>`;
    out += `<text class="t-label" x="${pad.left - 8}" y="${y + 4}" text-anchor="end">${fmtNum(unit === "imperial" ? cToF(t) : t, 0)}</text>`;
  }

  // vertical grid + x labels every 500 m (or every 1000 ft in imperial)
  const xTicks = [];
  if (unit === "imperial") {
    const loFt = Math.ceil((xLo / M_PER_FOOT) / 1000) * 1000;
    const hiFt = Math.floor((xHi / M_PER_FOOT) / 1000) * 1000;
    for (let ft = loFt; ft <= hiFt; ft += 1000) xTicks.push({ m: ft * M_PER_FOOT, label: fmtNum(ft, 0) });
  } else {
    for (let d = xLo; d <= xHi; d += 500) xTicks.push({ m: d, label: d === 0 ? "0" : (d > 0 ? "+" : "−") + fmtNum(Math.abs(d), 0) });
  }
  xTicks.forEach(({ m, label }) => {
    const x = px(m);
    out += `<line class="t-grid" x1="${x}" y1="${pad.top}" x2="${x}" y2="${H - pad.bottom}"/>`;
    out += `<text class="t-label" x="${x}" y="${H - pad.bottom + 18}" text-anchor="middle">${label}</text>`;
  });

  // axis titles
  out += `<text class="t-axis" x="${(pad.left + W - pad.right) / 2}" y="${H - 8}" text-anchor="middle">Elevation relative to reference (${elevUnit()})</text>`;
  out += `<text class="t-axis" x="14" y="${(pad.top + H - pad.bottom) / 2}" text-anchor="middle" transform="rotate(-90 14 ${(pad.top + H - pad.bottom) / 2})">Temperature (${unit === "imperial" ? "°F" : "°C"})</text>`;

  // area + line
  const line = points.map((p, i) => `${i === 0 ? "M" : "L"}${px(p.d).toFixed(1)},${py(p.tempC).toFixed(1)}`).join(" ");
  const area = `${line} L${px(xHi).toFixed(1)},${py(yLo).toFixed(1)} L${px(xLo).toFixed(1)},${py(yLo).toFixed(1)} Z`;
  out += `<path class="t-area" d="${area}"/>`;
  out += `<path class="t-line" d="${line}"/>`;

  // reference point (d = 0)
  const ref = points.find((p) => p.d === 0);
  if (ref) {
    out += `<line class="t-ref-line" x1="${px(0)}" y1="${pad.top}" x2="${px(0)}" y2="${H - pad.bottom}"/>`;
    out += `<circle class="t-ref-dot" cx="${px(0)}" cy="${py(ref.tempC)}" r="5"/>`;
    out += `<text class="t-ref-label" x="${px(0)}" y="${py(ref.tempC) - 12}" text-anchor="middle">${fmtTemp(ref.tempC)}</text>`;
  }

  svg.innerHTML = out;
}

function niceStep(raw) {
  const pow = Math.pow(10, Math.floor(Math.log10(raw)));
  for (const m of [1, 2, 2.5, 5, 10]) {
    if (raw <= m * pow) return m * pow;
  }
  return 10 * pow;
}

function tempRecalc() {
  const inputs = tempInputs();
  if (!inputs) {
    $("t-rows").innerHTML =
      `<tr><td colspan="3" style="text-align:center;color:var(--ink-faint)">Enter a temperature and elevation to see results.</td></tr>`;
    $("t-graph").innerHTML = "";
    return;
  }
  const points = [];
  for (let d = TEMP_RANGE.below; d <= TEMP_RANGE.above; d += TEMP_RANGE.step) {
    points.push({
      d,
      elevM: inputs.elevM + d,
      tempC: inputs.tempC - (LAPSE_C_PER_KM / 1000) * d
    });
  }
  renderTempTable(points);
  renderTempGraph(points);
}

$("t-temp").addEventListener("input", tempRecalc);
$("t-elev").addEventListener("input", tempRecalc);

// --- unit toggle --------------------------------------------------------
function setUnit(u) {
  if (u === unit) return;
  unit = u;
  const metric = u === "metric";
  [["unit-metric", "unit-imperial"], ["tunit-metric", "tunit-imperial"]].forEach(([mId, iId]) => {
    $(mId).setAttribute("aria-pressed", String(metric));
    $(iId).setAttribute("aria-pressed", String(!metric));
  });
  $("t-temp-unit").textContent = metric ? "°C" : "°F";
  $("t-elev-unit").textContent = metric ? "m" : "ft";
  render();   // refresh labels + inputs
  recalc();
  tempRecalc();
}

// --- init ---------------------------------------------------------------
$("unit-metric").addEventListener("click", () => setUnit("metric"));
$("unit-imperial").addEventListener("click", () => setUnit("imperial"));
$("tunit-metric").addEventListener("click", () => setUnit("metric"));
$("tunit-imperial").addEventListener("click", () => setUnit("imperial"));
$("rest-min").addEventListener("input", recalc);
$("start-time").addEventListener("input", recalc);
$("add-up").addEventListener("click", () => addLeg("up"));
$("add-down").addEventListener("click", () => addLeg("down"));

// sensible default: one uphill + one downhill leg
addLeg("up");
addLeg("down");
tempRecalc();
