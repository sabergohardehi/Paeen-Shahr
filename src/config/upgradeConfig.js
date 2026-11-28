// @ts-nocheck

/** Scrap upgrades. Ranks stack on the equipped weapon; combat stays generic. */
export const upgrades = {
  rapid: {
    id: "rapid",
    name: "شلیک سریع",
    max: 4,
    costs: [6, 12, 20, 32],
  },
  caliber: {
    id: "caliber",
    name: "گلوله درشت",
    max: 4,
    costs: [8, 14, 22, 34],
  },
  scatter: {
    id: "scatter",
    name: "شلیک پراکنده",
    max: 4,
    costs: [12, 22, 36, 52],
  },
};

export const upgradeOrder = ["rapid", "caliber", "scatter"];

const PELLETS = [1, 3, 3, 5, 5];
const FANS = [0, 0.34, 0.58, 0.5, 0.78];

export function nextCost(def, rank) {
  if (!def || rank >= def.max) return null;
  return def.costs[rank];
}

export function tryBuy(progress, id) {
  const def = upgrades[id];
  if (!def) return false;
  const rank = progress[id] | 0;
  if (rank >= def.max) return false;
  const cost = def.costs[rank];
  if ((progress.scrap | 0) < cost) return false;
  progress.scrap -= cost;
  progress[id] = rank + 1;
  return true;
}

/** Writes the ranked weapon into `out` so the hot loop does not allocate. */
export function resolveLoadout(weapon, progress, out) {
  const rapid = progress.rapid | 0;
  const caliber = progress.caliber | 0;
  const scatter = Math.max(0, Math.min(PELLETS.length - 1, progress.scatter | 0));
  out.speed = weapon.speed;
  out.damage = weapon.damage + caliber * 4;
  out.cooldown = Math.max(0.1, weapon.cooldown - rapid * 0.025);
  out.lifetime = weapon.lifetime;
  out.radius = weapon.radius + caliber * 1.15;
  out.spread = weapon.spread || 0;
  out.pellets = PELLETS[scatter];
  out.fan = FANS[scatter];
  return out;
}
