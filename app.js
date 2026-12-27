"use strict";

/* Zuh's health — lógica da página.
   Tudo o que a Zuh regista (marcas do dia, horas, peso, preferências)
   fica guardado apenas neste telemóvel, no localStorage do navegador. */

const TASK_IDS = ["acordar", "pequeno-almoco", "lanche-manha", "almoco", "lanche-tarde", "agua", "jantar", "dormir"];
const SETTINGS_KEY = "zuhs-health-settings";
const PREFS_KEY = "zuhs-health-prefs";
const WEIGHT_KEY = "zuhs-health-weight";

function readJSON(key, fallback) {
  try {
    const value = JSON.parse(localStorage.getItem(key));
    return value === null || value === undefined ? fallback : value;
  } catch {
    return fallback;
  }
}

function writeJSON(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* sem armazenamento disponível: a página continua a funcionar */
  }
}

function dateKey(date) {
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("-");
}

function checklistKey(date) {
  return `zuhs-health-checklist-${dateKey(date)}`;
}

const today = new Date();
const todayKey = dateKey(today);

/* ---------- Ícones SVG da interface (os emojis ficam só no texto) ---------- */
const ICON_PATHS = {
  moon: '<path d="M20 14.5A8.5 8.5 0 1 1 9.5 4a7 7 0 0 0 10.5 10.5z"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5 5l1.6 1.6M17.4 17.4L19 19M19 5l-1.6 1.6M6.6 17.4L5 19"/>',
  sprout: '<path d="M12 21v-8"/><path d="M12 13c0-3.5-2.6-5.5-7-5.5 0 4.4 2 7 7 5.5z"/><path d="M12 10c0-3.2 2.4-5 6.5-5 0 4-1.8 6.5-6.5 5z"/>',
  heart: '<path d="M12 20.7C6.4 17 3 13.6 3 9.9 3 7.2 5 5 7.6 5c1.7 0 3.4.9 4.4 2.4C13 5.9 14.7 5 16.4 5 19 5 21 7.2 21 9.9c0 3.7-3.4 7.1-9 10.8z"/>',
  dumbbell: '<path d="M6.5 6.5v11M3.5 9v6M17.5 6.5v11M20.5 9v6M6.5 12h11"/>',
  flame: '<path d="M12 21c-3.9 0-6.5-2.6-6.5-6.2 0-2.5 1.4-4.4 2.8-6.1C9.8 7 11 5.3 11.2 3c2.9 1.9 4.6 4.6 4.6 7.4 0 .8-.1 1.5-.4 2.2.7-.6 1.2-1.4 1.6-2.4 1.1 1.3 1.8 2.9 1.8 4.6 0 3.6-2.7 6.2-6.8 6.2z"/>',
  trophy: '<path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0V4z"/><path d="M7 5H4a1 1 0 0 0-1 1c0 2.2 1.8 4 4 4M17 5h3a1 1 0 0 1 1 1c0 2.2-1.8 4-4 4"/>',
};

function iconSVG(name, large) {
  return `<svg class="icon${large ? " icon-large" : ""}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${ICON_PATHS[name]}</svg>`;
}


/* ---------- Preferências: tema e letras maiores ---------- */
const prefs = readJSON(PREFS_KEY, {});
const themeButton = document.getElementById("themeButton");
const fontButton = document.getElementById("fontButton");

function applyPrefs() {
  const theme = prefs.theme ||
    (window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
  document.documentElement.dataset.theme = theme;
  document.documentElement.classList.toggle("large-text", Boolean(prefs.largeText));
  if (themeButton) {
    const dark = theme === "dark";
    themeButton.innerHTML = iconSVG(dark ? "sun" : "moon");
    themeButton.setAttribute("aria-pressed", String(dark));
    themeButton.setAttribute("aria-label", dark ? "Modo claro" : "Modo escuro");
    themeButton.title = dark ? "Modo claro" : "Modo escuro";
  }
  if (fontButton) {
    fontButton.setAttribute("aria-pressed", String(Boolean(prefs.largeText)));
    fontButton.setAttribute("aria-label", prefs.largeText ? "Letras normais" : "Letras maiores");
  }
}

if (themeButton) {
  themeButton.addEventListener("click", () => {
    const current = document.documentElement.dataset.theme === "dark" ? "dark" : "light";
    prefs.theme = current === "dark" ? "light" : "dark";
    writeJSON(PREFS_KEY, prefs);
    applyPrefs();
  });
}

if (fontButton) {
  fontButton.addEventListener("click", () => {
    prefs.largeText = !prefs.largeText;
    writeJSON(PREFS_KEY, prefs);
    applyPrefs();
  });
}

applyPrefs();

/* ---------- Separadores Hoje / Rotina / Progresso ---------- */
const tabs = [...document.querySelectorAll(".tab")];
const panels = {
  hoje: document.getElementById("panel-hoje"),
  rotina: document.getElementById("panel-rotina"),
  progresso: document.getElementById("panel-progresso"),
};

function selectTab(name, focus) {
  tabs.forEach((tab) => {
    const active = tab.dataset.tab === name;
    tab.classList.toggle("is-active", active);
    tab.setAttribute("aria-selected", String(active));
    if (active && focus) tab.focus();
  });
  Object.entries(panels).forEach(([key, panel]) => {
    if (!panel) return;
    const active = key === name;
    panel.hidden = !active;
    panel.classList.toggle("is-active", active);
  });
}

tabs.forEach((tab, index) => {
  tab.addEventListener("click", () => selectTab(tab.dataset.tab, false));
  tab.addEventListener("keydown", (event) => {
    if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
    const step = event.key === "ArrowRight" ? 1 : -1;
    const next = tabs[(index + step + tabs.length) % tabs.length];
    selectTab(next.dataset.tab, true);
  });
});

/* ---------- Horas definidas com o Dadilson ---------- */
const settings = readJSON(SETTINGS_KEY, {});

function applySettings() {
  const dormir = settings.dormir || "";

  const dormirItem = document.getElementById("dormirItem");
  const dormirTime = document.getElementById("dormirTime");
  const dormirNote = document.getElementById("dormirNote");
  const dormirTaskTitle = document.getElementById("dormirTaskTitle");
  const dormirTaskNote = document.getElementById("dormirTaskNote");
  if (dormirItem && dormirTime) {
    dormirItem.classList.toggle("pending", !dormir);
    dormirTime.textContent = dormir || "Mais cedo";
    if (dormir) dormirTime.setAttribute("datetime", dormir);
    else dormirTime.removeAttribute("datetime");
    if (dormirNote) {
      dormirNote.textContent = dormir
        ? `A hora combinada com o Dadilson é às ${dormir}. Assim descansas bem e acordas com energia.`
        : "Ficar acordada até à meia-noite deixa-te só cerca de 5 horas de sono — e isso não chega. A hora de deitar também vai ficar definida.";
    }
    if (dormirTaskTitle) {
      dormirTaskTitle.textContent = dormir
        ? `Preparei-me para dormir às ${dormir}`
        : "Preparei-me para dormir cedo";
    }
    if (dormirTaskNote) {
      dormirTaskNote.textContent = dormir
        ? "A hora de deitar combinada com o Dadilson."
        : "Desligar a tempo para descansar bem.";
    }
  }

  const dormirInput = document.getElementById("dormirInput");
  if (dormirInput) dormirInput.value = dormir;
}

const hoursForm = document.getElementById("hoursForm");
const hoursFeedback = document.getElementById("hoursFeedback");

function showHoursFeedback(message) {
  if (!hoursFeedback) return;
  hoursFeedback.textContent = message;
  hoursFeedback.hidden = false;
}

if (hoursForm) {
  hoursForm.addEventListener("submit", (event) => {
    event.preventDefault();
    settings.dormir = document.getElementById("dormirInput").value || "";
    writeJSON(SETTINGS_KEY, settings);
    applySettings();
    showHoursFeedback(
      settings.dormir
        ? "Hora de deitar guardada neste telemóvel. 💜"
        : "Ainda sem hora de deitar definida — combina-a com o Dadilson."
    );
  });
}

const clearHoursButton = document.getElementById("clearHoursButton");
if (clearHoursButton) {
  clearHoursButton.addEventListener("click", () => {
    settings.dormir = "";
    writeJSON(SETTINGS_KEY, settings);
    applySettings();
    showHoursFeedback("Hora apagada. Podes definir outra quando combinares com o Dadilson.");
  });
}

applySettings();

/* ---------- Checklist de hoje + incentivo ---------- */
const checklist = document.getElementById("checklist");
const progressBar = document.getElementById("progressBar");
const progressLabel = document.getElementById("progressLabel");
const todayDate = document.getElementById("todayDate");
const incentiveIcon = document.getElementById("incentiveIcon");
const incentiveText = document.getElementById("incentiveText");
const incentiveStreak = document.getElementById("incentiveStreak");

if (todayDate) {
  const formatted = new Intl.DateTimeFormat("pt-PT", {
    weekday: "long",
    day: "numeric",
    month: "long",
  }).format(today);
  todayDate.textContent = `Hoje é ${formatted}. Marca o que já fizeste.`;
}

function dayState(date) {
  const state = readJSON(checklistKey(date), {});
  const known = TASK_IDS.filter((id) => id in state);
  const done = TASK_IDS.filter((id) => state[id]).length;
  /* Dias antigos tinham uma lista mais curta; o total conta o que existia. */
  const total = dateKey(date) === todayKey
    ? TASK_IDS.length
    : Math.min(TASK_IDS.length, Math.max(known.length, done, 4));
  return { state, done, total, complete: done >= total && done >= 4 };
}

function currentStreak() {
  let streak = 0;
  const cursor = new Date(today);
  /* Se hoje ainda não está completo, a sequência conta a partir de ontem. */
  if (!dayState(cursor).complete) cursor.setDate(cursor.getDate() - 1);
  while (dayState(cursor).complete) {
    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}

function updateIncentive(done, total) {
  if (!incentiveText || !incentiveIcon) return;
  const streak = currentStreak();
  let icon = "sprout";
  let message = "Vamos começar o dia com calma, Zuh. Um passo de cada vez.";
  if (done > 0 && done < total / 2) {
    icon = "heart";
    message = "Já começaste — é assim mesmo. Continua sem pressas.";
  } else if (done === total / 2) {
    icon = "dumbbell";
    message = "Metade do dia feito! Continua assim, Zuh.";
  } else if (done > total / 2 && done < total) {
    icon = "flame";
    message = "Mais de metade feito! Estás a ir muito bem, Zuh.";
  } else if (done === total && total > 0) {
    icon = "trophy";
    message = "Tudo feito hoje! Bom trabalho, Zuh — o Dadilson vai ficar orgulhoso.";
  }
  incentiveIcon.innerHTML = iconSVG(icon, true);
  incentiveText.textContent = message;
  if (incentiveStreak) {
    incentiveStreak.hidden = streak < 2;
    incentiveStreak.textContent = streak >= 2
      ? `🔥 ${streak} dias seguidos com tudo feito!`
      : "";
  }
}

function updateProgress() {
  if (!checklist) return;
  const boxes = [...checklist.querySelectorAll('input[type="checkbox"]')];
  const done = boxes.filter((box) => box.checked).length;
  if (progressBar) progressBar.style.width = boxes.length ? `${(done / boxes.length) * 100}%` : "0";
  if (progressLabel) {
    progressLabel.textContent =
      done === boxes.length && boxes.length > 0
        ? "Tudo feito hoje. Bom trabalho, Zuh! 🎉"
        : `${done} de ${boxes.length} feitos`;
  }
  updateIncentive(done, boxes.length);
  renderProgress();
}

if (checklist) {
  const state = readJSON(checklistKey(today), {});
  checklist.querySelectorAll('input[type="checkbox"]').forEach((box) => {
    box.checked = Boolean(state[box.dataset.task]);
    box.addEventListener("change", () => {
      const all = {};
      checklist.querySelectorAll('input[type="checkbox"]').forEach((item) => {
        all[item.dataset.task] = item.checked;
      });
      writeJSON(checklistKey(today), all);
      updateProgress();
    });
  });
}

/* ---------- Progresso: sequência e últimos 7 dias ---------- */
const streakCount = document.getElementById("streakCount");
const streakLabel = document.getElementById("streakLabel");
const streakNote = document.getElementById("streakNote");
const historyList = document.getElementById("historyList");

function renderProgress() {
  const streak = currentStreak();
  if (streakCount) streakCount.textContent = String(streak);
  if (streakLabel) streakLabel.textContent = streak === 1 ? "dia" : "dias";
  if (streakNote) {
    streakNote.textContent =
      streak === 0
        ? "Completa a lista de hoje para começares a tua sequência. 🌱"
        : streak === 1
          ? "Primeiro dia completo. Amanhã fazemos dois! 💜"
          : `Muito bem, Zuh — ${streak} dias seguidos. Não pares agora! 🔥`;
  }

  if (!historyList) return;
  historyList.innerHTML = "";
  const dayFormat = new Intl.DateTimeFormat("pt-PT", { weekday: "short" });
  for (let offset = 6; offset >= 0; offset -= 1) {
    const date = new Date(today);
    date.setDate(date.getDate() - offset);
    const { done, total } = dayState(date);
    const percent = total ? Math.round((done / total) * 100) : 0;

    const item = document.createElement("li");
    if (offset === 0) item.className = "is-today";

    const day = document.createElement("span");
    day.className = "day";
    day.textContent = offset === 0 ? "Hoje" : dayFormat.format(date).replace(".", "");

    const bar = document.createElement("span");
    bar.className = "bar";
    const fill = document.createElement("span");
    fill.style.width = `${percent}%`;
    bar.appendChild(fill);

    const count = document.createElement("span");
    count.className = "count";
    count.textContent = `${done}/${total}`;

    item.append(day, bar, count);
    historyList.appendChild(item);
  }
}

/* ---------- Registo de peso ---------- */
const weightForm = document.getElementById("weightForm");
const weightDate = document.getElementById("weightDate");
const weightKg = document.getElementById("weightKg");
const weightFeedback = document.getElementById("weightFeedback");
const weightChart = document.getElementById("weightChart");
const weightList = document.getElementById("weightList");

function loadWeights() {
  const entries = readJSON(WEIGHT_KEY, []);
  if (!Array.isArray(entries)) return [];
  return entries
    .filter((entry) => entry && entry.date && Number.isFinite(Number(entry.kg)))
    .map((entry) => ({ id: entry.id || `${entry.date}-${entry.kg}`, date: entry.date, kg: Number(entry.kg) }))
    .sort((a, b) => a.date.localeCompare(b.date));
}

function formatKg(kg) {
  return `${kg.toLocaleString("pt-PT", { minimumFractionDigits: 1, maximumFractionDigits: 1 })} kg`;
}

function formatWeightDate(iso) {
  const [year, month, day] = iso.split("-").map(Number);
  return new Intl.DateTimeFormat("pt-PT", { day: "numeric", month: "short", year: "numeric" })
    .format(new Date(year, month - 1, day));
}

function renderWeights() {
  const entries = loadWeights();

  if (weightChart) {
    weightChart.innerHTML = "";
    if (entries.length === 0) {
      const empty = document.createElement("p");
      empty.className = "empty";
      empty.textContent = "Ainda não há registos. Quando te pesares, adiciona aqui o primeiro. 💜";
      weightChart.appendChild(empty);
    } else {
      const width = 640;
      const height = 220;
      const pad = 36;
      const kgs = entries.map((entry) => entry.kg);
      let min = Math.min(...kgs);
      let max = Math.max(...kgs);
      if (min === max) { min -= 1; max += 1; }
      const x = (index) => entries.length === 1
        ? width / 2
        : pad + (index * (width - pad * 2)) / (entries.length - 1);
      const y = (kg) => height - pad - ((kg - min) * (height - pad * 2)) / (max - min);
      const points = entries.map((entry, index) => `${x(index)},${y(entry.kg)}`).join(" ");
      const circles = entries
        .map((entry, index) =>
          `<circle cx="${x(index)}" cy="${y(entry.kg)}" r="7" fill="#ec4899" stroke="#fff" stroke-width="3"><title>${formatWeightDate(entry.date)}: ${formatKg(entry.kg)}</title></circle>`)
        .join("");
      weightChart.innerHTML =
        `<svg viewBox="0 0 ${width} ${height}" role="img" aria-label="Gráfico do peso registado">` +
        (entries.length > 1
          ? `<polyline points="${points}" fill="none" stroke="#8b5cf6" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>`
          : "") +
        circles +
        `<text x="${pad}" y="24" font-size="22" fill="currentColor" opacity="0.65">${formatKg(max)}</text>` +
        `<text x="${pad}" y="${height - 8}" font-size="22" fill="currentColor" opacity="0.65">${formatKg(min)}</text>` +
        "</svg>";
      const summary = document.createElement("p");
      summary.className = "weight-summary";
      const first = entries[0];
      const last = entries[entries.length - 1];
      summary.textContent = entries.length === 1
        ? `Primeiro registo: ${formatKg(last.kg)} em ${formatWeightDate(last.date)}.`
        : `De ${formatKg(first.kg)} para ${formatKg(last.kg)} — com calma, um registo de cada vez.`;
      weightChart.appendChild(summary);
    }
  }

  if (weightList) {
    weightList.innerHTML = "";
    [...entries].reverse().forEach((entry) => {
      const item = document.createElement("li");
      const when = document.createElement("span");
      when.className = "when";
      when.textContent = formatWeightDate(entry.date);
      const kg = document.createElement("span");
      kg.className = "kg";
      kg.textContent = formatKg(entry.kg);
      const remove = document.createElement("button");
      remove.type = "button";
      remove.className = "delete-button";
      remove.textContent = "Apagar";
      remove.setAttribute("aria-label", `Apagar registo de ${formatWeightDate(entry.date)}`);
      remove.addEventListener("click", () => {
        writeJSON(WEIGHT_KEY, loadWeights().filter((item2) => item2.id !== entry.id));
        renderWeights();
      });
      item.append(when, kg, remove);
      weightList.appendChild(item);
    });
  }
}

if (weightDate) weightDate.value = todayKey;

if (weightForm) {
  weightForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const date = weightDate.value;
    const kg = Number(String(weightKg.value).replace(",", "."));
    if (!date || !Number.isFinite(kg) || kg < 20 || kg > 300) {
      if (weightFeedback) {
        weightFeedback.textContent = "Confirma a data e o peso, por favor.";
        weightFeedback.hidden = false;
      }
      return;
    }
    const entries = loadWeights();
    entries.push({ id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`, date, kg });
    writeJSON(WEIGHT_KEY, entries);
    weightKg.value = "";
    if (weightFeedback) {
      weightFeedback.textContent = `Registado: ${formatKg(kg)}. 💜`;
      weightFeedback.hidden = false;
    }
    renderWeights();
  });
}

renderWeights();
updateProgress();

/* ---------- Enviar progresso ao Dadilson (sem base de dados) ----------
   Gera um resumo em texto a partir dos dados deste telemóvel e abre a
   folha de partilha do sistema, para a Zuh escolher onde enviar
   (Messenger, WhatsApp…). Nada sai daqui sem ela tocar e escolher. */
const TASK_LABELS = {
  "acordar": "Acordei por volta das 05:00",
  "pequeno-almoco": "Pequeno-almoço às 07:00",
  "lanche-manha": "Lanche das 10:00",
  "almoco": "Almoço entre as 12:00 e as 13:00",
  "lanche-tarde": "Lanche das 15:00",
  "agua": "Bebi água durante o dia",
  "jantar": "Jantei (sem hora fixa)",
  "dormir": "Preparei-me para dormir cedo",
};

function progressSummary() {
  const { state, done, total } = dayState(today);
  const dateText = new Intl.DateTimeFormat("pt-PT", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(today);
  const lines = [
    "O meu progresso de hoje no Zuh's health 💜",
    dateText.charAt(0).toUpperCase() + dateText.slice(1),
    "",
  ];
  TASK_IDS.forEach((id) => {
    let label = TASK_LABELS[id];
    if (id === "dormir" && settings.dormir) {
      label = `Preparei-me para dormir às ${settings.dormir}`;
    }
    lines.push(`${state[id] ? "✅" : "⬜"} ${label}`);
  });
  lines.push("", `Feitos: ${done} de ${total}`);
  const streak = currentStreak();
  if (streak > 0) {
    lines.push(`Sequência: ${streak} ${streak === 1 ? "dia seguido" : "dias seguidos"} com tudo feito`);
  }
  const weights = loadWeights();
  if (weights.length > 0) {
    const latest = weights[weights.length - 1];
    lines.push(`Peso mais recente: ${formatKg(latest.kg)} (${formatWeightDate(latest.date)})`);
  }
  if (settings.dormir) {
    lines.push(`Hora de deitar definida: ${settings.dormir}`);
  }
  return lines.join("\n");
}

async function copySummary(text) {
  if (navigator.clipboard && navigator.clipboard.writeText) {
    await navigator.clipboard.writeText(text);
    return;
  }
  const area = document.createElement("textarea");
  area.value = text;
  area.setAttribute("readonly", "");
  area.style.position = "fixed";
  area.style.opacity = "0";
  document.body.appendChild(area);
  area.select();
  try {
    if (!document.execCommand("copy")) throw new Error("copy failed");
  } finally {
    area.remove();
  }
}

document.querySelectorAll("[data-share-progress]").forEach((button) => {
  button.addEventListener("click", async () => {
    const block = button.closest(".share-block");
    const feedback = block ? block.querySelector(".share-feedback") : null;
    const showFeedback = (message) => {
      if (!feedback) return;
      feedback.textContent = message;
      feedback.hidden = false;
    };
    if (feedback) feedback.hidden = true;
    const text = progressSummary();
    if (navigator.share) {
      try {
        await navigator.share({ title: "O meu progresso no Zuh's health", text });
        return;
      } catch (error) {
        /* Cancelar a partilha não é um erro: não mostrar nada. */
        if (error && error.name === "AbortError") return;
        /* Outra falha da partilha: cai para a cópia abaixo. */
      }
    }
    try {
      await copySummary(text);
      showFeedback("Resumo copiado — cola na conversa com o Dadilson. 💜");
    } catch {
      showFeedback("Não consegui copiar o resumo. Tenta outra vez, por favor.");
    }
  });
});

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

function hideInstall() {
  installButtons.forEach((button) => { button.hidden = true; });
  if (installHelp) installHelp.hidden = true;
}

if (isStandalone) hideInstall();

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
      /* O Chrome nem sempre liberta o pedido de instalação para o botão da
         página. Nesse caso, o caminho é o menu de três pontinhos do Chrome,
         fazendo scroll até ao topo do menu. */
      installHelp.hidden = false;
      installHelp.classList.add("highlight");
      installHelp.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  });
});

window.addEventListener("appinstalled", hideInstall);

/* ---------- Service worker (funciona offline depois da 1.ª visita) ---------- */
if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("service-worker.js").catch(() => {
      /* a página funciona na mesma sem modo offline */
    });
  });
}
