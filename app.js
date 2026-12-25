"use strict";

/* ---------- Checklist diária (guardada neste telemóvel) ---------- */
const checklist = document.getElementById("checklist");
const progressBar = document.getElementById("progressBar");
const progressLabel = document.getElementById("progressLabel");
const todayDate = document.getElementById("todayDate");

const today = new Date();
const todayKey = [
  today.getFullYear(),
  String(today.getMonth() + 1).padStart(2, "0"),
  String(today.getDate()).padStart(2, "0"),
].join("-");
const storageKey = `zuhs-health-checklist-${todayKey}`;

if (todayDate) {
  const formatted = new Intl.DateTimeFormat("pt-PT", {
    weekday: "long",
    day: "numeric",
    month: "long",
  }).format(today);
  todayDate.textContent = `Hoje é ${formatted}. Marca o que já fizeste.`;
}

function loadChecklist() {
  try {
    return JSON.parse(localStorage.getItem(storageKey)) || {};
  } catch {
    return {};
  }
}

function saveChecklist(state) {
  try {
    localStorage.setItem(storageKey, JSON.stringify(state));
  } catch {
    /* sem armazenamento disponível: a lista continua a funcionar na página */
  }
}

function updateProgress() {
  const boxes = [...checklist.querySelectorAll('input[type="checkbox"]')];
  const done = boxes.filter((box) => box.checked).length;
  progressBar.style.width = boxes.length ? `${(done / boxes.length) * 100}%` : "0";
  progressLabel.textContent =
    done === boxes.length && boxes.length > 0
      ? `Tudo feito hoje. Bom trabalho, Zuh! 🎉`
      : `${done} de ${boxes.length} feitos`;
}

if (checklist) {
  const state = loadChecklist();
  checklist.querySelectorAll('input[type="checkbox"]').forEach((box) => {
    box.checked = Boolean(state[box.dataset.task]);
    box.addEventListener("change", () => {
      state[box.dataset.task] = box.checked;
      saveChecklist(state);
      updateProgress();
    });
  });
  updateProgress();
}

/* ---------- Instalar como app (PWA) ---------- */
const installButtons = [
  document.getElementById("installButton"),
  document.getElementById("installButtonBottom"),
].filter(Boolean);
const installHelp = document.getElementById("installHelp");
let deferredInstallPrompt = null;

const isStandalone =
  window.matchMedia("(display-mode: standalone)").matches ||
  window.navigator.standalone === true;

if (isStandalone) {
  installButtons.forEach((button) => {
    button.hidden = true;
  });
}

window.addEventListener("beforeinstallprompt", (event) => {
  event.preventDefault();
  deferredInstallPrompt = event;
});

installButtons.forEach((button) => {
  button.addEventListener("click", async () => {
    if (deferredInstallPrompt) {
      deferredInstallPrompt.prompt();
      await deferredInstallPrompt.userChoice;
      deferredInstallPrompt = null;
    } else if (installHelp) {
      installHelp.hidden = false;
      installHelp.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }
  });
});

window.addEventListener("appinstalled", () => {
  installButtons.forEach((button) => {
    button.hidden = true;
  });
  if (installHelp) installHelp.hidden = true;
});

/* ---------- Service worker (funciona offline depois da 1.ª visita) ---------- */
if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("service-worker.js").catch(() => {
      /* a página funciona na mesma sem modo offline */
    });
  });
}
