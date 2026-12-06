(() => {
  "use strict";
  const el = id => document.getElementById(id);
  const game = el("game"), gate = el("gate"), board = el("board"), draw = el("draw");
  const action = el("gate-action"), error = el("error");
  const sizes = { 2: 10, 4: 7, 5: 5, 7: 3 };
  let bombs = 2, revision = 0, accessRevision = 0, pending = false, telegram;
  let polling;
  const languageChoice = el("language-choice");
  const translations = {
    ru: { bombs: "Количество бомб", draw: "Выдать Сигнал", retry: "Повторить", board: "Поле Mines, 5 на 5",
      access: "Доступ к Mines", loading: "Загрузка", star: "Звезда", closed: "Закрыто", cleared: "Поле очищено.",
      count: "Открыто клеток — ", notice: "После подтверждения регистрации бот пришлёт сообщение с доступом.",
      wait: "Ссылка на регистрацию пока недоступна. Попробуйте позже.", register: "Зарегистрироваться на 1win",
      start: "Откройте чат с ботом, нажмите /start и выберите язык.", bot: "Открыть бота", again: "Откройте приложение заново из Telegram.",
      setup: "Для подключения Mini App укажите HTTPS-адрес VPS в config.js.", failed: "Не удалось проверить доступ.", signalFailed: "Не удалось получить сигнал. Попробуйте ещё раз.",
      languageFailed: "Не удалось сохранить язык. Попробуйте ещё раз." },
    en: { bombs: "Number of bombs", draw: "Get signal", retry: "Try again", board: "Mines board, 5 by 5",
      access: "Access to Mines", loading: "Loading", star: "Star", closed: "Closed", cleared: "Board cleared.",
      count: "Cells revealed: ", notice: "Once your registration is confirmed, the bot will send you a message with access.",
      wait: "The registration link is currently unavailable. Please try again later.", register: "Register on 1win",
      start: "Open the bot chat, send /start and choose your language.", bot: "Open bot", again: "Reopen the app from Telegram.",
      setup: "Set the VPS HTTPS address in config.js to connect the Mini App.", failed: "Couldn't check access.", signalFailed: "Couldn't get a signal. Please try again.",
      languageFailed: "Couldn't save your language. Please try again." },
  };
  function savedLanguage() {
    try { return localStorage.getItem("mines-language"); } catch { return null; }
  }
  const hint = window.Telegram?.WebApp?.initDataUnsafe?.user?.language_code;
  let language = hint ? (/^ru/i.test(hint) ? "ru" : "en") : savedLanguage() === "en" ? "en" : "ru";
  let languageRevision = 0, gateState;
  const t = key => translations[language][key];
  function translate() {
    document.documentElement.lang = language;
    languageChoice.value = language;
    document.querySelector(".bombs legend").textContent = t("bombs");
    draw.textContent = t("draw");
    el("retry").textContent = t("retry");
    board.setAttribute("aria-label", t("board"));
    gate.setAttribute("aria-label", t("access"));
    el("spinner").setAttribute("aria-label", t("loading"));
    board.querySelectorAll(".tile").forEach(tile => tile.setAttribute("aria-label", t(tile.classList.contains("open") ? "star" : "closed")));
    if (gateState && !gate.hidden) showGate(...gateState);
    if (!error.hidden) error.textContent = t("signalFailed");
    el("announcement").textContent = "";
  }
  languageChoice.addEventListener("change", async () => {
    const old = language, choice = languageChoice.value;
    if (!translations[choice]) return;
    ++languageRevision;
    languageChoice.disabled = true;
    el("language-error").hidden = true;
    language = choice;
    translate();
    try {
      if (initData()) await api("language", { language: choice });
      else { try { localStorage.setItem("mines-language", choice); } catch {} }
    } catch {
      language = old;
      translate();
      el("language-error").textContent = t("languageFailed");
      el("language-error").hidden = false;
    } finally { ++languageRevision; languageChoice.disabled = false; }
  });

  function initData() {
    return window.Telegram?.WebApp?.initData ||
      new URLSearchParams(location.hash.slice(1)).get("tgWebAppData") || "";
  }
  function configuredOrigin() {
    try {
      const url = new URL(window.MINES_API_ORIGIN);
      if (url.protocol === "https:" && url.pathname === "/" && !url.username && !url.password &&
          !url.search && !url.hash && !url.hostname.endsWith(".invalid")) return url.origin;
    } catch { /* Missing or incomplete configuration. */ }
    return "";
  }
  const apiOrigin = configuredOrigin();

  async function api(path, extra = {}) {
    if (!apiOrigin) throw Object.assign(new Error("Missing API origin"), { code: "API_CONFIG" });
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 12000);
    try {
      const response = await fetch(new URL("/api/" + path, apiOrigin), {
        method: "POST", cache: "no-store", mode: "cors", credentials: "omit", redirect: "error", referrerPolicy: "no-referrer", signal: controller.signal,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ initData: initData(), ...extra }),
      });
      const data = await response.json();
      if (!response.ok) throw Object.assign(new Error("request failed"), { status: response.status });
      return data;
    } finally { clearTimeout(timer); }
  }

  function render(picks = []) {
    const order = new Map(picks.map((index, i) => [index, i]));
    const rows = document.createDocumentFragment();
    for (let y = 0; y < 5; y++) {
      const row = document.createElement("div");
      row.className = "board-row";
      row.setAttribute("role", "row");
      for (let x = 0; x < 5; x++) {
        const index = 5 * y + x, open = order.has(index);
        const tile = document.createElement("span");
        tile.className = open ? "tile open" : "tile";
        tile.setAttribute("role", "cell");
        tile.setAttribute("aria-label", t(open ? "star" : "closed"));
        if (open) tile.style.setProperty("--delay", order.get(index) * 23 + "ms");
        row.append(tile);
      }
      rows.append(row);
    }
    board.replaceChildren(rows);
  }

  function showGate(message, buttonText = "", href = "", retry = false) {
    if (!game.hidden) {
      revision++;
      draw.disabled = false;
      render();
    }
    gateState = [message, buttonText, href, retry];
    game.hidden = true;
    gate.hidden = false;
    el("spinner").hidden = true;
    el("gate-message").textContent = t(message);
    el("retry").hidden = !retry;
    action.hidden = !href;
    if (href) {
      action.href = href;
      action.textContent = t(buttonText);
    } else { action.removeAttribute("href"); }
  }

  async function checkAccess() {
    const request = ++accessRevision, langVersion = languageRevision;
    clearTimeout(polling);
    try {
      const state = await api("access");
      if (request !== accessRevision) return;
      if (translations[state.language] && langVersion === languageRevision && !languageChoice.disabled && language !== state.language) {
        language = state.language; translate();
      }
      pending = state.status === "pending";
      if (state.status === "open") {
        game.hidden = false;
        gate.hidden = true;
        return;
      }
      if (pending) {
        showGate(state.registrationUrl ? "notice" : "wait", "register", state.registrationUrl);
        if (!document.hidden) polling = setTimeout(checkAccess, 12000);
      } else {
        showGate("start", "bot", state.botUrl);
      }
    } catch (e) {
      if (request !== accessRevision) return;
      if (e.code === "API_CONFIG") showGate("setup");
      else if (e.status === 401) showGate("again");
      else showGate("failed", "", "", true);
    }
  }

  function connectTelegram() {
    const app = window.Telegram?.WebApp;
    if (telegram || !app || app.platform === "unknown") return;
    telegram = app;
    document.documentElement.classList.add("in-telegram");
    app.ready();
    app.expand();
    if (app.isVersionAtLeast("6.9")) {
      app.setHeaderColor("#0a101e");
      app.setBackgroundColor("#0a101e");
    }
    if (app.initData && !gate.hidden) checkAccess();
  }

  document.querySelectorAll('input[name="bombs"]').forEach(choice => {
    choice.addEventListener("change", () => {
      if (!choice.checked) return;
      bombs = Number(choice.value);
      revision++;
      draw.disabled = false;
      error.hidden = true;
      render();
      el("announcement").textContent = t("cleared");
      if (telegram?.isVersionAtLeast("6.1")) telegram.HapticFeedback.selectionChanged();
    });
  });
  draw.addEventListener("click", async () => {
    const request = ++revision;
    draw.disabled = true;
    error.hidden = true;
    try {
      const { cells } = await api("signal", { bombs });
      if (request !== revision) return;
      if (!Array.isArray(cells) || cells.length !== sizes[bombs] ||
          new Set(cells).size !== cells.length || !cells.every(i => Number.isInteger(i) && i >= 0 && i < 25)) {
        throw new Error("invalid cells");
      }
      render(cells);
      el("announcement").textContent = t("count") + cells.length + ".";
      if (telegram?.isVersionAtLeast("6.1")) telegram.HapticFeedback.impactOccurred("light");
    } catch (e) {
      if (request !== revision) return;
      if (e.status === 401 || e.status === 403) {
        render();
        await checkAccess();
      } else {
        error.textContent = t("signalFailed");
        error.hidden = false;
      }
    } finally { if (request === revision) draw.disabled = false; }
  });
  action.addEventListener("click", event => {
    if (!telegram || !action.href) return;
    const url = new URL(action.href);
    if (url.hostname === "t.me") { event.preventDefault(); telegram.openTelegramLink(url.href); }
    else if (telegram.isVersionAtLeast("6.1")) { event.preventDefault(); telegram.openLink(url.href); }
  });
  action.target = "_blank";
  action.rel = "noopener noreferrer";
  el("retry").addEventListener("click", checkAccess);
  document.addEventListener("visibilitychange", () => {
    clearTimeout(polling);
    if (!document.hidden && (pending || initData())) checkAccess();
  });
  const selected = document.querySelector('input[name="bombs"]:checked');
  bombs = Number(selected.value);
  translate();
  render();
  el("telegram-sdk").addEventListener("load", connectTelegram, { once: true });
  connectTelegram();
  checkAccess();
})();
