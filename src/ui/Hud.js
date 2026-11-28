// @ts-nocheck
import { nextCost, upgradeOrder, upgrades } from "../config/upgradeConfig.js";

const FA_DIGITS = "۰۱۲۳۴۵۶۷۸۹";

function faNum(value) {
  return String(value).replace(/\d/g, (digit) => FA_DIGITS[Number(digit)]);
}

const HINT_FINE = "حرکت با جهت‌ها یا دبلیو اِی اِس دی · نشانه با موشواره · شلیک با کلیک · توقف با پی";
const HINT_COARSE = "اهرم چپ حرکت می‌کند · اهرم راست نشانه می‌گیرد و شلیک می‌کند";

const HELP_FINE = [
  ["حرکت", "جهت‌ها یا دبلیو، اِی، اِس، دی"],
  ["نشانه", "موشواره یا اهرم راست"],
  ["شلیک", "کلیک یا نگه داشتن اهرم"],
  ["ارتقاء", "با قراضه، ردیف بالای صفحه"],
  ["توقف", "پی یا خروج"],
];

const HELP_COARSE = [
  ["حرکت", "اهرم چپ"],
  ["نشانه و شلیک", "اهرم راست"],
  ["ارتقاء", "دکمه‌های بالای صفحه"],
  ["توقف", "دکمهٔ توقف"],
];

function helpList(rows) {
  return rows
    .map(([label, value]) => `<li><span>${label}</span><span>${value}</span></li>`)
    .join("");
}

function upgradeButtons() {
  return upgradeOrder
    .map((id) => {
      const upgrade = upgrades[id];
      return `<button type="button" data-upgrade="${id}">
        <span class="lt-up-name">${upgrade.name}</span>
        <span class="lt-up-meta"><span data-rank="${id}"></span><span data-cost="${id}"></span></span>
      </button>`;
    })
    .join("");
}

export function createHud(root) {
  const coarse = window.matchMedia("(pointer: coarse)").matches;
  root.replaceChildren();
  root.classList.add("lt-root");
  root.tabIndex = 0;
  root.setAttribute("role", "application");
  root.setAttribute("aria-label", "محله پایین‌شهر");
  root.setAttribute("lang", "fa");
  root.setAttribute("dir", "rtl");

  root.innerHTML = `
    <canvas lang="fa" dir="rtl" aria-label="خیابان‌های پایین‌شهر"></canvas>
    <header class="lt-hud">
      <div class="lt-brand">
        <p class="lt-kicker">تهران</p>
        <p class="lt-name">پایین‌شهر</p>
      </div>
      <div class="lt-stats">
        <p class="lt-stat">
          <span class="lt-label">قراضه</span>
          <span class="lt-value" data-scrap>۰</span>
        </p>
        <p class="lt-stat">
          <span class="lt-label">وضعیت</span>
          <span class="lt-meter" role="meter" aria-label="وضعیت" aria-valuemin="0" aria-valuemax="100" aria-valuenow="100">
            <span data-health></span>
          </span>
        </p>
      </div>
      <div class="lt-actions">
        <button type="button" data-pause>توقف</button>
        <button type="button" data-restart>شروع دوباره</button>
      </div>
      <div class="lt-upgrades">
        ${upgradeButtons()}
      </div>
    </header>
    <p class="lt-hint" data-hint>${coarse ? HINT_COARSE : HINT_FINE}</p>
    <div class="lt-overlay" data-ready>
      <section class="lt-panel">
        <p class="lt-kicker">نمای از بالا · نسخه ۰٫۲</p>
        <h1>پایین‌شهر</h1>
        <p class="lt-lead">ساختمان‌های تهران را خراب کن و با قراضه شلیک را سریع‌تر، درشت‌تر یا پراکنده کن. قراضه و ارتقاها در کوکی همین مرورگر می‌ماند.</p>
        <button type="button" class="lt-primary" data-play>شروع بازی</button>
        <ul class="lt-help">
          ${helpList(coarse ? HELP_COARSE : HELP_FINE)}
        </ul>
      </section>
    </div>
    <div class="lt-overlay" data-paused hidden>
      <section class="lt-panel lt-panel-pause">
        <p class="lt-kicker">درنگ</p>
        <h2>بازی متوقف است</h2>
        <button type="button" class="lt-primary" data-resume>ادامه</button>
        <button type="button" class="lt-secondary" data-restart-paused>شروع دوباره</button>
      </section>
    </div>
    <div class="lt-sticks" aria-hidden="true">
      <div class="lt-stick" data-move-stick>
        <span class="lt-stick-label">حرکت</span>
        <span class="lt-knob"></span>
      </div>
      <div class="lt-stick" data-aim-stick>
        <span class="lt-stick-label">نشانه</span>
        <span class="lt-knob"></span>
      </div>
    </div>
  `;

  const canvas = root.querySelector("canvas");
  const scrapEl = root.querySelector("[data-scrap]");
  const healthEl = root.querySelector("[data-health]");
  const meterEl = root.querySelector(".lt-meter");
  const pauseBtn = root.querySelector("[data-pause]");
  const restartBtn = root.querySelector("[data-restart]");
  const readyOverlay = root.querySelector("[data-ready]");
  const pauseOverlay = root.querySelector("[data-paused]");
  const upgradeButtonsEl = [...root.querySelectorAll("[data-upgrade]")];
  let scrapShown = "";
  let healthShown = -1;
  let upKey = "";

  const api = {
    canvas,
    root,
    setPhase(phase) {
      root.dataset.phase = phase;
      readyOverlay.hidden = phase !== "ready";
      pauseOverlay.hidden = phase !== "paused";
      pauseBtn.disabled = phase === "ready";
      restartBtn.disabled = phase === "ready";
      pauseBtn.textContent = phase === "paused" ? "ادامه" : "توقف";
    },
    sync(player, progress) {
      const nextScrap = String(player.scrap);
      if (nextScrap !== scrapShown) {
        scrapShown = nextScrap;
        scrapEl.textContent = faNum(nextScrap);
      }
      const ratio = player.maxHealth > 0 ? player.health / player.maxHealth : 0;
      const pct = Math.round(ratio * 100);
      if (pct !== healthShown) {
        healthShown = pct;
        healthEl.style.width = `${pct}%`;
        meterEl.setAttribute("aria-valuenow", String(pct));
      }
      if (!progress) return;
      const key = `${progress.scrap}:${progress.rapid}:${progress.caliber}:${progress.scatter}`;
      if (key === upKey) return;
      upKey = key;
      for (let i = 0; i < upgradeButtonsEl.length; i++) {
        const button = upgradeButtonsEl[i];
        const id = button.dataset.upgrade;
        const def = upgrades[id];
        const rank = progress[id] | 0;
        const cost = nextCost(def, rank);
        button.querySelector(`[data-rank="${id}"]`).textContent = `${faNum(rank)} از ${faNum(def.max)}`;
        const costEl = button.querySelector(`[data-cost="${id}"]`);
        if (cost == null) {
          costEl.textContent = "کامل";
          button.disabled = true;
        } else {
          costEl.textContent = `${faNum(cost)} قراضه`;
          button.disabled = progress.scrap < cost;
        }
      }
    },
    onPlay(fn) {
      root.querySelector("[data-play]").addEventListener("click", (event) => {
        event.preventDefault();
        fn();
      });
    },
    onTogglePause(fn) {
      pauseBtn.addEventListener("click", (event) => {
        event.preventDefault();
        fn();
      });
    },
    onResume(fn) {
      root.querySelector("[data-resume]").addEventListener("click", (event) => {
        event.preventDefault();
        fn();
      });
    },
    onRestart(fn) {
      const go = (event) => {
        event.preventDefault();
        fn();
      };
      restartBtn.addEventListener("click", go);
      root.querySelector("[data-restart-paused]").addEventListener("click", go);
    },
    onUpgrade(fn) {
      for (let i = 0; i < upgradeButtonsEl.length; i++) {
        const button = upgradeButtonsEl[i];
        button.addEventListener("click", (event) => {
          event.preventDefault();
          event.stopPropagation();
          fn(button.dataset.upgrade);
        });
      }
    },
    destroy() {
      root.replaceChildren();
      root.removeAttribute("data-phase");
    },
  };

  api.setPhase("ready");
  return api;
}
