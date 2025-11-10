/* ============ Config ============ */
const WEATHERAPI_KEY = "0a50af08703c471e84463356250511";
const BASE = "https://api.weatherapi.com/v1/current.json";
const HISTORY_KEY = "wa_history_v1";  // localStorage key
const MAX_HISTORY = 8;

/* ============ Elements ============ */
const form = document.getElementById("weather-form");
const input = document.getElementById("q");
const statusEl = document.getElementById("status");
const result = document.getElementById("result");
const cityEl = document.getElementById("cityName");
const tempEl = document.getElementById("temp");
const updatedEl = document.getElementById("updated");
const iconEl = document.getElementById("wIcon");
const condEl = document.getElementById("cond");
const feelsEl = document.getElementById("feels");
const humidEl = document.getElementById("humid");
const windEl = document.getElementById("wind");
const historyEl = document.getElementById("history");
const gpsBtn = document.getElementById("use-gps");

/* ============ Helpers ============ */
const setStatus = (m) => statusEl.textContent = m || "";
const show = (el) => el.classList.remove("hidden");
const hide = (el) => el.classList.add("hidden");

function buildUrl(query){
  const params = new URLSearchParams({ key: WEATHERAPI_KEY, q: query, aqi: "yes" });
  return `${BASE}?${params.toString()}`;
}

function iconUrl(url){
  if (!url) return "";
  return url.startsWith("//") ? `https:${url}` : url;
}

function applyTheme(tempC){
  // Change background based on temperature
  // <=10 chilly blues, 11-24 mild teal, 25-32 warm orange, >32 hot red/pink
  let bg1="#0b1224", bg2="#0f172a";
  if (tempC <= 10){ bg1="#0a1738"; bg2="#10284f"; }
  else if (tempC <= 24){ bg1="#082a34"; bg2="#0b434b"; }
  else if (tempC <= 32){ bg1="#3b1b09"; bg2="#7a2d12"; }
  else { bg1="#3b0918"; bg2="#7a1238"; }
  document.documentElement.style.setProperty("--bg1", bg1);
  document.documentElement.style.setProperty("--bg2", bg2);
}

function saveHistory(q){
  const list = JSON.parse(localStorage.getItem(HISTORY_KEY) || "[]");
  const cleaned = list.filter(x => x.toLowerCase() !== q.toLowerCase());
  cleaned.unshift(q);
  while (cleaned.length > MAX_HISTORY) cleaned.pop();
  localStorage.setItem(HISTORY_KEY, JSON.stringify(cleaned));
  renderHistory();
}

function renderHistory(){
  const list = JSON.parse(localStorage.getItem(HISTORY_KEY) || "[]");
  historyEl.innerHTML = "";
  list.forEach(q => {
    const b = document.createElement("button");
    b.className = "tag";
    b.textContent = q;
    b.type = "button";
    b.addEventListener("click", () => fetchWeather(q));
    historyEl.appendChild(b);
  });
  if (list.length){
    const clear = document.createElement("button");
    clear.className = "tag clear";
    clear.textContent = "Clear";
    clear.type = "button";
    clear.addEventListener("click", ()=>{ localStorage.removeItem(HISTORY_KEY); renderHistory(); });
    historyEl.appendChild(clear);
  }
}

/* ============ Rendering ============ */
function render(data){
  const loc = data.location;
  const cur = data.current;

  const place = [loc.name, loc.region, loc.country].filter(Boolean).join(", ");
  cityEl.textContent = place;
  tempEl.textContent = Math.round(cur.temp_c) + "°C";
  condEl.textContent = cur.condition?.text || "—";
  feelsEl.textContent = `Feels like ${Math.round(cur.feelslike_c)}°C`;
  humidEl.textContent = `Humidity ${cur.humidity}%`;
  windEl.textContent = `Wind ${Math.round(cur.wind_kph)} km/h`;

  const dt = new Date(loc.localtime.replace(" ", "T"));
  updatedEl.textContent = `Updated: ${dt.toLocaleString()}`;

  const url = iconUrl(cur.condition?.icon);
  iconEl.src = url;
  iconEl.alt = cur.condition?.text || "icon";

  applyTheme(cur.temp_c);
  show(result);
}

/* ============ Fetch ============ */
async function fetchWeather(q){
  if (!q) { setStatus("Please enter a location."); hide(result); return; }
  setStatus("Fetching weather…"); hide(result);
  try{
    const res = await fetch(buildUrl(q));
    const data = await res.json();
    if (!res.ok) throw new Error(data?.error?.message || `Error ${res.status}`);
    render(data);
    setStatus("");
    saveHistory(q);
  }catch(e){
    setStatus(String(e.message || e));
  }
}

/* ============ Events ============ */
form.addEventListener("submit", (e)=>{
  e.preventDefault();
  fetchWeather((input.value || "").trim());
});

gpsBtn.addEventListener("click", ()=>{
  if (!("geolocation" in navigator)) { setStatus("Geolocation not supported on this device."); return; }
  setStatus("Getting your location…");
  navigator.geolocation.getCurrentPosition(
    pos => {
      const { latitude, longitude } = pos.coords;
      const q = `${latitude.toFixed(4)},${longitude.toFixed(4)}`;
      input.value = q;
      fetchWeather(q);
    },
    err => setStatus(err.message || "Unable to get location."),
    { enableHighAccuracy:true, timeout:10000, maximumAge:60000 }
  );
});

/* ============ Init ============ */
window.addEventListener("DOMContentLoaded", ()=>{
  renderHistory();
  // If we have a previous search, load it; else try GPS once.
  const list = JSON.parse(localStorage.getItem(HISTORY_KEY) || "[]");
  if (list.length){
    input.value = list[0];
    fetchWeather(list[0]);
  }else{
    // Silent GPS try; if permission denied, do nothing.
    if ("geolocation" in navigator){
      navigator.geolocation.getCurrentPosition(
        pos => {
          const q = `${pos.coords.latitude.toFixed(4)},${pos.coords.longitude.toFixed(4)}`;
          input.value = q; fetchWeather(q);
        },
        ()=>{}, { timeout:7000 }
      );
    }
  }
});
