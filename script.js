"use strict";

// El desplazamiento -04:00 fija un único instante para todos los visitantes.
const TARGET_DATE = "2026-12-15T18:30:00-04:00";
const TARGET_TIME = new Date(TARGET_DATE).getTime();
const numberFormat = new Intl.NumberFormat("es-BO");

const elements = {
  days: document.getElementById("days"),
  hours: document.getElementById("hours"),
  minutes: document.getElementById("minutes"),
  seconds: document.getElementById("seconds"),
  totalSeconds: document.getElementById("total-seconds"),
  finalMessage: document.getElementById("final-message"),
  celebration: document.getElementById("celebration"),
};

let timeoutId;
let celebrated = false;

function celebrate() {
  if (celebrated || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  celebrated = true;

  const colors = ["#f74b9d", "#ffc44d", "#9b69e9", "#65cde8", "#ff8b79"];
  const pieces = document.createDocumentFragment();

  for (let index = 0; index < 48; index += 1) {
    const piece = document.createElement("span");
    const isHeart = index % 4 === 0;
    piece.className = `confetti-piece${isHeart ? " heart" : ""}`;
    if (isHeart) piece.textContent = "♥";
    piece.style.setProperty("--x", `${Math.random() * 100}%`);
    piece.style.setProperty("--drift", `${Math.random() * 180 - 90}px`);
    piece.style.setProperty("--delay", `${Math.random() * 1.2}s`);
    piece.style.setProperty("--duration", `${3 + Math.random() * 1.7}s`);
    piece.style.setProperty("--color", colors[index % colors.length]);
    pieces.appendChild(piece);
  }

  elements.celebration.appendChild(pieces);
  setTimeout(() => elements.celebration.replaceChildren(), 6500);
}

function updateCountdown() {
  // La hora actual se consulta en cada actualización para evitar desfases acumulativos.
  const remaining = Math.max(0, TARGET_TIME - Date.now());
  const totalSeconds = Math.ceil(remaining / 1000);

  elements.days.textContent = String(Math.floor(totalSeconds / 86400)).padStart(2, "0");
  elements.hours.textContent = String(Math.floor((totalSeconds % 86400) / 3600)).padStart(2, "0");
  elements.minutes.textContent = String(Math.floor((totalSeconds % 3600) / 60)).padStart(2, "0");
  elements.seconds.textContent = String(totalSeconds % 60).padStart(2, "0");
  elements.totalSeconds.textContent = numberFormat.format(totalSeconds);
  elements.finalMessage.hidden = totalSeconds > 0;

  clearTimeout(timeoutId);
  if (totalSeconds > 0) {
    timeoutId = setTimeout(updateCountdown, (remaining % 1000) || 1000);
  } else {
    celebrate();
  }
}

updateCountdown();
document.addEventListener("visibilitychange", updateCountdown);
window.addEventListener("pageshow", updateCountdown);
