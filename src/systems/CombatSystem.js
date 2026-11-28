// @ts-nocheck

/**
 * Moves firing cooldown and launches pooled projectiles when allowed.
 * `weapon.pellets` and `weapon.fan` come from upgrades. Returns true when
 * at least one shot was created.
 */
export function updateCombat(dt, player, world, fireHeld, weapon) {
  if (player.cooldown > 0) player.cooldown -= dt;
  if (player.muzzle > 0) player.muzzle -= dt;
  if (!fireHeld || player.cooldown > 0) return false;

  const count = weapon.pellets > 1 ? weapon.pellets : 1;
  const fan = count > 1 ? weapon.fan || 0 : 0;
  const jitter = weapon.spread || 0;
  let launched = 0;

  for (let i = 0; i < count; i++) {
    const projectile = world.acquireProjectile();
    if (!projectile) break;
    const t = count === 1 ? 0 : i / (count - 1) - 0.5;
    const aim = player.aim + t * fan + (Math.random() - 0.5) * jitter;
    const cos = Math.cos(aim);
    const sin = Math.sin(aim);
    const tip = player.radius + 6;
    projectile.launch(
      player.x + cos * tip,
      player.y + sin * tip,
      cos * weapon.speed,
      sin * weapon.speed,
      weapon.damage,
      weapon.lifetime,
      weapon.radius,
    );
    launched += 1;
  }

  if (!launched) return false;
  player.cooldown = weapon.cooldown;
  player.muzzle = 0.045;
  return true;
}
