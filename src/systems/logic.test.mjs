import assert from "node:assert/strict";
import test from "node:test";
import { clampMoveInto } from "./math.js";
import {
  circleHitsAabb,
  collectProjectileHits,
  createHitBuffer,
  pushCircleOut,
  resolveCircleAgainstBoxes,
} from "./CollisionSystem.js";
import { applyHits, damageBuilding, spawnDrops } from "./DestructionSystem.js";
import { updateResources } from "./ResourceSystem.js";
import { updateCombat } from "./CombatSystem.js";
import { keyboardAxes } from "../core/InputManager.js";
import { createMap } from "../world/Map.js";
import { World } from "../world/World.js";
import { Camera } from "../world/Camera.js";
import { gameConfig } from "../config/gameConfig.js";
import { getWeapon } from "../config/weaponConfig.js";
import { resolveLoadout, tryBuy } from "../config/upgradeConfig.js";
import { parseProgress, serializeProgress } from "../progress/cookieProgress.js";

test("movement axes: A left, D right, W up, S down", () => {
  const down = (code) => (held) => held === code;
  assert.ok(keyboardAxes(down("KeyA")).x < 0);
  assert.equal(keyboardAxes(down("KeyA")).y, 0);
  assert.ok(keyboardAxes(down("ArrowLeft")).x < 0);
  assert.ok(keyboardAxes(down("KeyD")).x > 0);
  assert.ok(keyboardAxes(down("ArrowRight")).x > 0);
  assert.ok(keyboardAxes(down("KeyW")).y < 0);
  assert.ok(keyboardAxes(down("ArrowUp")).y < 0);
  assert.ok(keyboardAxes(down("KeyS")).y > 0);
  assert.equal(keyboardAxes(down("KeyW")).x, 0);
});

test("diagonal movement is not faster than axis movement", () => {
  const out = { x: 0, y: 0 };
  clampMoveInto(out, 1, 1);
  assert.ok(Math.abs(Math.hypot(out.x, out.y) - 1) < 1e-9);
  clampMoveInto(out, 0.2, -0.2);
  assert.ok(Math.hypot(out.x, out.y) <= 1);
});

test("circle overlaps an AABB and stays clear when outside", () => {
  const box = { x: 0, y: 0, w: 40, h: 20 };
  assert.equal(circleHitsAabb(10, 10, 4, box), true);
  assert.equal(circleHitsAabb(100, 100, 4, box), false);
  const pushed = pushCircleOut(44, 10, 8, box);
  assert.equal(pushed.hit, true);
  assert.ok(pushed.x >= 40 + 8 - 1e-6);
});

test("destroyed buildings do not block, live buildings do", () => {
  const live = { x: 0, y: 0, w: 100, h: 40, solid: true, destroyed: false };
  const blocked = resolveCircleAgainstBoxes(100, 20, 12, [live]);
  assert.ok(blocked.x > 100);

  const rubble = { x: 0, y: 0, w: 100, h: 40, solid: false, destroyed: true };
  const free = resolveCircleAgainstBoxes(90, 20, 12, [rubble]);
  assert.equal(free.x, 90);
  assert.equal(free.y, 20);
});

test("projectiles damage buildings and stop on hit", () => {
  const buffer = createHitBuffer(4);
  const projectile = { active: true, x: 10, y: 10, radius: 3, damage: 16 };
  const building = {
    id: 4,
    x: 0,
    y: 0,
    w: 30,
    h: 30,
    solid: true,
    destroyed: false,
    health: 48,
    maxHealth: 48,
    dropCount: 2,
    hitFlash: 0,
  };
  collectProjectileHits(buffer, [projectile], [building]);
  assert.equal(buffer.count, 1);
  const gained = [];
  const world = {
    acquireResource() {
      const resource = {
        active: false,
        activate(x, y, value, size) {
          this.x = x;
          this.y = y;
          this.value = value;
          this.size = size;
          this.active = true;
          gained.push(this);
        },
      };
      return resource;
    },
  };
  const result = applyHits(world, buffer);
  assert.equal(projectile.active, false);
  assert.equal(building.health, 32);
  assert.equal(result.destroyed, 0);
  assert.equal(building.solid, true);

  const lethal = damageBuilding(building, 32);
  assert.equal(lethal.destroyed, true);
  assert.equal(building.solid, false);
  const spawned = spawnDrops(world, building, lethal.drops);
  assert.equal(spawned, 2);
  assert.equal(gained.length, 2);
  for (const resource of gained) {
    assert.ok(resource.x >= building.x && resource.x <= building.x + building.w);
    assert.ok(resource.y >= building.y && resource.y <= building.y + building.h);
  }
});

test("resources are collected only within reach", () => {
  const player = { x: 0, y: 0, scrap: 0 };
  const resources = [
    { x: 10, y: 0, active: true, value: 1 },
    { x: 80, y: 0, active: true, value: 2 },
  ];
  const gained = updateResources(player, resources, 28);
  assert.equal(gained, 1);
  assert.equal(player.scrap, 1);
  assert.equal(resources[0].active, false);
  assert.equal(resources[1].active, true);
});

test("projectile pool does not grow and expired shots are released", () => {
  const world = new World(gameConfig);
  const pool = world.projectiles.length;
  const weapon = getWeapon("pistol");
  for (let i = 0; i < pool + 25; i++) {
    world.player.cooldown = 0;
    updateCombat(0.016, world.player, world, true, weapon);
  }
  assert.equal(world.projectiles.length, pool);
  assert.equal(world.activeProjectileCount(), pool);
  for (const shot of world.projectiles) shot.update(5);
  assert.equal(world.activeProjectileCount(), 0);
});

test("spawn plaza is clear of buildings", () => {
  const map = createMap(gameConfig);
  for (const building of map.buildings) {
    assert.equal(circleHitsAabb(map.spawn.x, map.spawn.y, gameConfig.player.radius, building), false);
  }
  assert.ok(map.worldW > 1280);
  assert.ok(map.worldH > 720);
});

test("camera converts world and screen without drift", () => {
  const camera = new Camera();
  camera.x = 120;
  camera.y = 80;
  camera.zoom = 1;
  const screen = camera.worldToScreen(200, 140);
  const world = camera.screenToWorld(screen.x, screen.y);
  assert.ok(Math.abs(world.x - 200) < 1e-6);
  assert.ok(Math.abs(world.y - 140) < 1e-6);
});

test("upgrades change fire rate, size, and pellet count", () => {
  const base = getWeapon("pistol");
  const out = {};
  resolveLoadout(base, { scrap: 0, rapid: 0, caliber: 0, scatter: 0 }, out);
  assert.equal(out.pellets, 1);
  assert.equal(out.cooldown, base.cooldown);
  resolveLoadout(base, { scrap: 0, rapid: 4, caliber: 2, scatter: 1 }, out);
  assert.ok(out.cooldown < base.cooldown);
  assert.ok(out.radius > base.radius);
  assert.ok(out.damage > base.damage);
  assert.equal(out.pellets, 3);

  const world = new World(gameConfig);
  world.player.cooldown = 0;
  updateCombat(0.016, world.player, world, true, out);
  assert.equal(world.activeProjectileCount(), 3);
});

test("buying an upgrade spends scrap and refuses a poor or finished rank", () => {
  const progress = { scrap: 6, rapid: 0, caliber: 0, scatter: 0 };
  assert.equal(tryBuy(progress, "scatter"), false);
  assert.equal(tryBuy(progress, "rapid"), true);
  assert.equal(progress.rapid, 1);
  assert.equal(progress.scrap, 0);
  assert.equal(tryBuy(progress, "rapid"), false);
  progress.scrap = 9999;
  progress.rapid = 4;
  assert.equal(tryBuy(progress, "rapid"), false);
  assert.equal(progress.rapid, 4);
});

test("cookie progress ignores junk and keeps ranks", () => {
  assert.deepEqual(parseProgress(""), { scrap: 0, rapid: 0, caliber: 0, scatter: 0 });
  assert.deepEqual(parseProgress("%7B%7D"), { scrap: 0, rapid: 0, caliber: 0, scatter: 0 });
  const raw = serializeProgress({ scrap: 18.9, rapid: 9, caliber: 2, scatter: -3 });
  assert.deepEqual(parseProgress(raw), { scrap: 18, rapid: 4, caliber: 2, scatter: 0 });
  assert.deepEqual(parseProgress("not-json"), { scrap: 0, rapid: 0, caliber: 0, scatter: 0 });
});

test("tehran streets and landmarks name the district", () => {
  const map = createMap(gameConfig);
  const streets = map.roads.map((road) => road.name);
  assert.ok(streets.includes("خیابان انقلاب"));
  assert.ok(streets.includes("ولیعصر"));
  assert.equal(map.plazaName, "میدان آزادی");
  const labels = map.buildings.map((building) => building.label);
  assert.ok(labels.includes("برج آزادی"));
  assert.ok(labels.includes("کاخ گلستان"));
});
