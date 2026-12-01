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

// --- unit toggle --------------------------------------------------------
function setUnit(u) {
  if (u === unit) return;
  unit = u;
  $("unit-metric").setAttribute("aria-pressed", String(u === "metric"));
  $("unit-imperial").setAttribute("aria-pressed", String(u === "imperial"));
  render();   // refresh labels + inputs
  recalc();
}

// --- init ---------------------------------------------------------------
$("unit-metric").addEventListener("click", () => setUnit("metric"));
$("unit-imperial").addEventListener("click", () => setUnit("imperial"));
$("rest-min").addEventListener("input", recalc);
$("start-time").addEventListener("input", recalc);
$("add-up").addEventListener("click", () => addLeg("up"));
$("add-down").addEventListener("click", () => addLeg("down"));

// sensible default: one uphill + one downhill leg
addLeg("up");
addLeg("down");
