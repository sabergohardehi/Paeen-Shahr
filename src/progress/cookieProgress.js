// @ts-nocheck
import { upgrades } from "../config/upgradeConfig.js";

const COOKIE = "payinshahr";
const MAX_AGE = 60 * 60 * 24 * 365;
const SCRAP_CAP = 99999;

function clampInt(value, max) {
  const n = Number(value);
  if (!Number.isFinite(n)) return 0;
  return Math.max(0, Math.min(max, Math.floor(n)));
}

export function emptyProgress() {
  return { scrap: 0, rapid: 0, caliber: 0, scatter: 0 };
}

export function readCookieValue(header, name) {
  if (!header) return "";
  const parts = String(header).split("; ");
  const prefix = `${name}=`;
  for (let i = 0; i < parts.length; i++) {
    if (parts[i].startsWith(prefix)) return parts[i].slice(prefix.length);
  }
  return "";
}

export function parseProgress(raw) {
  const progress = emptyProgress();
  if (!raw) return progress;
  try {
    const data = JSON.parse(decodeURIComponent(raw));
    progress.scrap = clampInt(data.scrap, SCRAP_CAP);
    progress.rapid = clampInt(data.rapid, upgrades.rapid.max);
    progress.caliber = clampInt(data.caliber, upgrades.caliber.max);
    progress.scatter = clampInt(data.scatter, upgrades.scatter.max);
  } catch {
    return emptyProgress();
  }
  return progress;
}

export function serializeProgress(progress) {
  return encodeURIComponent(
    JSON.stringify({
      scrap: clampInt(progress.scrap, SCRAP_CAP),
      rapid: clampInt(progress.rapid, upgrades.rapid.max),
      caliber: clampInt(progress.caliber, upgrades.caliber.max),
      scatter: clampInt(progress.scatter, upgrades.scatter.max),
    }),
  );
}

export function readProgress() {
  if (typeof document === "undefined") return emptyProgress();
  return parseProgress(readCookieValue(document.cookie, COOKIE));
}

export function writeProgress(progress) {
  if (typeof document === "undefined") return;
  try {
    document.cookie = `${COOKIE}=${serializeProgress(progress)}; Max-Age=${MAX_AGE}; Path=/; SameSite=Lax`;
  } catch {
    /* A blocked cookie must not stop the round. */
  }
}
