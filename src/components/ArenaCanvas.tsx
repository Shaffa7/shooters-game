import React, { useEffect, useRef } from 'react';
import {
  ARENA_HEIGHT,
  ARENA_OBSTACLES,
  ARENA_WIDTH,
  BOT_SPEED,
  BULLET_RADIUS,
  BULLET_SPEED,
  MAP_THEMES,
  MAX_HP,
  PLAYER_SPEED,
  POINTS_PER_HIT,
  SOLDIER_RADIUS,
  SURVIVAL_BONUS,
  clamp,
  createInitialSoldiers,
  hasLineOfSight,
  pointHitsObstacle,
  resolveSoldierPosition,
  type Bullet,
  type CamoId,
  type FloatingPopup,
  type MapThemeId,
  type Particle,
  type Soldier,
} from '../game/shootersEngine';
import { playShooterSound } from '../utils/sound';

export interface SoldierSummary {
  id: number;
  name: string;
  isPlayer: boolean;
  hp: number;
  alive: boolean;
  hitScore: number;
  survivalBonus: number;
  score: number;
  hitsLanded: number;
  trimColor: string;
  jacketColor: string;
  uniformLabel: string;
}

interface ArenaCanvasProps {
  playerName: string;
  playerCamo: CamoId;
  mapTheme: MapThemeId;
  matchId: number;
  muted: boolean;
  active: boolean;
  onSoldiersSync: (summaries: SoldierSummary[]) => void;
  onMatchEnd: (finalSummaries: SoldierSummary[], endReason: 'eliminated' | 'last_standing') => void;
}

function toSummaries(soldiers: Soldier[]): SoldierSummary[] {
  return soldiers.map((s) => ({
    id: s.id,
    name: s.name,
    isPlayer: s.isPlayer,
    hp: s.hp,
    alive: s.alive,
    hitScore: s.hitScore,
    survivalBonus: s.survivalBonus,
    score: s.score,
    hitsLanded: s.hitsLanded,
    trimColor: s.uniform.trim,
    jacketColor: s.uniform.jacket,
    uniformLabel: s.uniform.label,
  }));
}

function drawMiniHeart(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  size: number,
  filled: boolean
): void {
  const s = size * 0.5;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.beginPath();
  ctx.moveTo(0, s * 0.85);
  ctx.bezierCurveTo(-s * 1.3, s * 0.1, -s * 1.15, -s * 0.85, 0, -s * 0.25);
  ctx.bezierCurveTo(s * 1.15, -s * 0.85, s * 1.3, s * 0.1, 0, s * 0.85);
  ctx.closePath();

  if (filled) {
    ctx.fillStyle = '#F43F5E';
    ctx.fill();
    ctx.lineWidth = 1;
    ctx.strokeStyle = '#881337';
    ctx.stroke();
  } else {
    ctx.fillStyle = 'rgba(15, 23, 42, 0.65)';
    ctx.fill();
    ctx.lineWidth = 1;
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.55)';
    ctx.stroke();
  }
  ctx.restore();
}

export function ArenaCanvas({
  playerName,
  playerCamo,
  mapTheme,
  matchId,
  muted,
  active,
  onSoldiersSync,
  onMatchEnd,
}: ArenaCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const mutedRef = useRef(muted);
  mutedRef.current = muted;
  const activeRef = useRef(active);
  activeRef.current = active;
  const themeRef = useRef(mapTheme);
  themeRef.current = mapTheme;

  const onSoldiersSyncRef = useRef(onSoldiersSync);
  onSoldiersSyncRef.current = onSoldiersSync;
  const onMatchEndRef = useRef(onMatchEnd);
  onMatchEndRef.current = onMatchEnd;

  const keysRef = useRef<Set<string>>(new Set());
  const mouseRef = useRef<{ x: number; y: number; down: boolean }>({
    x: ARENA_WIDTH / 2,
    y: ARENA_HEIGHT / 2,
    down: false,
  });

  useEffect(() => {
    keysRef.current.clear();
    mouseRef.current.down = false;

    const soldiers = createInitialSoldiers(playerName, playerCamo);
    let bullets: Bullet[] = [];
    let particles: Particle[] = [];
    let popups: FloatingPopup[] = [];
    let nextBulletId = 1;
    let matchEnded = false;
    let damageOverlayAlpha = 0;

    onSoldiersSyncRef.current(toSummaries(soldiers));

    const spawnParticles = (
      x: number,
      y: number,
      color: string,
      count: number,
      speedScale = 1
    ) => {
      for (let i = 0; i < count; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = (45 + Math.random() * 120) * speedScale;
        const life = 0.22 + Math.random() * 0.22;
        particles.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          life,
          maxLife: life,
          radius: 2 + Math.random() * 2.5,
          color,
        });
      }
    };

    const fireBullet = (shooter: Soldier, aimAngle: number) => {
      const muzzleDist = SOLDIER_RADIUS + 13;
      const bx = shooter.x + Math.cos(aimAngle) * muzzleDist;
      const by = shooter.y + Math.sin(aimAngle) * muzzleDist;

      if (pointHitsObstacle(bx, by, 2, ARENA_OBSTACLES) !== null) {
        shooter.fireCooldown = 0.18;
        return;
      }

      bullets.push({
        id: nextBulletId++,
        ownerId: shooter.id,
        x: bx,
        y: by,
        vx: Math.cos(aimAngle) * BULLET_SPEED,
        vy: Math.sin(aimAngle) * BULLET_SPEED,
        color: shooter.uniform.trim,
        trail: [{ x: bx, y: by }],
      });

      shooter.fireCooldown = shooter.isPlayer ? 0.3 : 1.05 + Math.random() * 0.45;
      shooter.muzzleFlashTimer = 0.09;
      playShooterSound(shooter.isPlayer ? 'shoot' : 'botShoot', mutedRef.current);
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase();
      if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(key)) {
        if (activeRef.current) {
          e.preventDefault();
        }
      }
      keysRef.current.add(key);
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      keysRef.current.delete(e.key.toLowerCase());
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);

    let lastTimestamp = performance.now();
    let rafId = 0;

    const update = (dt: number) => {
      if (matchEnded || !activeRef.current) return;

      const player = soldiers[0];

      // 1. Update Human Player movement & aiming
      if (player.alive) {
        let moveX = 0;
        let moveY = 0;
        if (keysRef.current.has('w') || keysRef.current.has('arrowup')) moveY -= 1;
        if (keysRef.current.has('s') || keysRef.current.has('arrowdown')) moveY += 1;
        if (keysRef.current.has('a') || keysRef.current.has('arrowleft')) moveX -= 1;
        if (keysRef.current.has('d') || keysRef.current.has('arrowright')) moveX += 1;

        if (moveX !== 0 || moveY !== 0) {
          const len = Math.hypot(moveX, moveY);
          const nx = player.x + (moveX / len) * PLAYER_SPEED * dt;
          const ny = player.y + (moveY / len) * PLAYER_SPEED * dt;
          const resolved = resolveSoldierPosition(nx, ny, SOLDIER_RADIUS, ARENA_OBSTACLES);
          player.x = resolved.x;
          player.y = resolved.y;
        }

        player.angle = Math.atan2(mouseRef.current.y - player.y, mouseRef.current.x - player.x);

        if (player.fireCooldown > 0) player.fireCooldown -= dt;
        if (player.muzzleFlashTimer > 0) player.muzzleFlashTimer -= dt;
        if (player.hitFlashTimer > 0) player.hitFlashTimer -= dt;

        const wantsShoot = mouseRef.current.down || keysRef.current.has(' ');
        if (wantsShoot && player.fireCooldown <= 0) {
          fireBullet(player, player.angle);
        }
      }

      // 2. Update AI Bot Soldiers
      for (const bot of soldiers) {
        if (bot.isPlayer || !bot.alive) continue;

        if (bot.fireCooldown > 0) bot.fireCooldown -= dt;
        if (bot.muzzleFlashTimer > 0) bot.muzzleFlashTimer -= dt;
        if (bot.hitFlashTimer > 0) bot.hitFlashTimer -= dt;
        bot.aiDecisionTimer -= dt;

        let target: Soldier | null = null;
        let bestDist = Infinity;
        for (const other of soldiers) {
          if (other.id === bot.id || !other.alive) continue;
          const d = Math.hypot(other.x - bot.x, other.y - bot.y);
          if (d < bestDist) {
            bestDist = d;
            target = other;
          }
        }

        if (target) {
          const angleToTarget = Math.atan2(target.y - bot.y, target.x - bot.x);
          const canSeeTarget = hasLineOfSight(
            bot.x,
            bot.y,
            target.x,
            target.y,
            ARENA_OBSTACLES
          );

          bot.angle = angleToTarget;

          if (bot.aiDecisionTimer <= 0) {
            bot.aiDecisionTimer = 0.65 + Math.random() * 0.7;
            if (Math.random() < 0.45) {
              bot.aiStrafeDir *= -1;
            }
            if (canSeeTarget) {
              const desiredDist = bot.hp === 1 ? 310 : 210;
              const radialBias = bestDist > desiredDist ? 0.45 : bestDist < 130 ? -0.55 : 0;
              bot.aiDesiredAngle =
                angleToTarget + bot.aiStrafeDir * (Math.PI / 2 - radialBias);
            } else {
              bot.aiDesiredAngle = angleToTarget + bot.aiStrafeDir * 0.65;
            }
          }

          const vx = Math.cos(bot.aiDesiredAngle) * BOT_SPEED * dt;
          const vy = Math.sin(bot.aiDesiredAngle) * BOT_SPEED * dt;
          const resolved = resolveSoldierPosition(
            bot.x + vx,
            bot.y + vy,
            SOLDIER_RADIUS,
            ARENA_OBSTACLES
          );

          if (Math.hypot(resolved.x - bot.x, resolved.y - bot.y) < BOT_SPEED * dt * 0.25) {
            bot.aiStrafeDir *= -1;
            bot.aiDesiredAngle += Math.PI * 0.6 * bot.aiStrafeDir;
          }
          bot.x = resolved.x;
          bot.y = resolved.y;

          if (canSeeTarget && bestDist < 540 && bot.fireCooldown <= 0) {
            const inaccuracy = (Math.random() - 0.5) * 0.16;
            fireBullet(bot, angleToTarget + inaccuracy);
          }
        }
      }

      // Soldier separation
      for (let i = 0; i < soldiers.length; i++) {
        for (let j = i + 1; j < soldiers.length; j++) {
          const a = soldiers[i];
          const b = soldiers[j];
          if (!a.alive || !b.alive) continue;
          const dx = b.x - a.x;
          const dy = b.y - a.y;
          const dist = Math.hypot(dx, dy) || 0.01;
          const minSep = SOLDIER_RADIUS * 2.1;
          if (dist < minSep) {
            const push = (minSep - dist) * 0.5;
            const nx = (dx / dist) * push;
            const ny = (dy / dist) * push;
            const resA = resolveSoldierPosition(a.x - nx, a.y - ny, SOLDIER_RADIUS, ARENA_OBSTACLES);
            const resB = resolveSoldierPosition(b.x + nx, b.y + ny, SOLDIER_RADIUS, ARENA_OBSTACLES);
            a.x = resA.x;
            a.y = resA.y;
            b.x = resB.x;
            b.y = resB.y;
          }
        }
      }

      // 3. Update Bullets, Trails & Hit Detection
      let stateChanged = false;
      const survivingBullets: Bullet[] = [];

      for (const b of bullets) {
        const nextX = b.x + b.vx * dt;
        const nextY = b.y + b.vy * dt;

        if (
          nextX < 0 ||
          nextX > ARENA_WIDTH ||
          nextY < 0 ||
          nextY > ARENA_HEIGHT
        ) {
          continue;
        }

        const hitObs = pointHitsObstacle(nextX, nextY, BULLET_RADIUS, ARENA_OBSTACLES);
        if (hitObs) {
          const sparkColor =
            hitObs.kind === 'tree'
              ? '#84CC16'
              : hitObs.kind === 'boulder'
              ? '#E2E8F0'
              : '#FBBF24';
          spawnParticles(nextX, nextY, sparkColor, 7, 0.9);
          playShooterSound('ricochet', mutedRef.current);
          continue;
        }

        let hitSoldier: Soldier | null = null;
        for (const s of soldiers) {
          if (!s.alive || s.id === b.ownerId) continue;
          const dist = Math.hypot(nextX - s.x, nextY - s.y);
          if (dist <= SOLDIER_RADIUS + BULLET_RADIUS) {
            hitSoldier = s;
            break;
          }
        }

        if (hitSoldier) {
          hitSoldier.hp = Math.max(0, hitSoldier.hp - 1);
          hitSoldier.hitFlashTimer = 0.18;
          stateChanged = true;

          const shooter = soldiers.find((s) => s.id === b.ownerId);
          if (shooter) {
            shooter.hitScore += POINTS_PER_HIT;
            shooter.score = shooter.hitScore + shooter.survivalBonus;
            shooter.hitsLanded += 1;
            popups.push({
              x: hitSoldier.x,
              y: hitSoldier.y - 26,
              text: `+${POINTS_PER_HIT}`,
              color: shooter.isPlayer ? '#FDE047' : shooter.uniform.trim,
              life: 0.85,
              maxLife: 0.85,
            });
          }

          spawnParticles(nextX, nextY, '#EF4444', 11, 1.05);

          if (hitSoldier.isPlayer) {
            damageOverlayAlpha = 0.42;
            playShooterSound('playerHit', mutedRef.current);
          } else if (shooter?.isPlayer) {
            playShooterSound('hitTarget', mutedRef.current);
          }

          if (hitSoldier.hp <= 0) {
            hitSoldier.alive = false;
            spawnParticles(hitSoldier.x, hitSoldier.y, hitSoldier.uniform.trim, 16, 1.3);
            playShooterSound('eliminated', mutedRef.current);
          }

          continue;
        }

        b.trail.push({ x: nextX, y: nextY });
        if (b.trail.length > 7) {
          b.trail.shift();
        }
        b.x = nextX;
        b.y = nextY;
        survivingBullets.push(b);
      }

      bullets = survivingBullets;

      // 4. Particles, Popups & Red Damage Flash
      particles = particles
        .map((p) => ({
          ...p,
          x: p.x + p.vx * dt,
          y: p.y + p.vy * dt,
          life: p.life - dt,
        }))
        .filter((p) => p.life > 0);

      popups = popups
        .map((p) => ({
          ...p,
          y: p.y - 28 * dt,
          life: p.life - dt,
        }))
        .filter((p) => p.life > 0);

      if (damageOverlayAlpha > 0) {
        damageOverlayAlpha = Math.max(0, damageOverlayAlpha - dt * 1.45);
      }

      if (stateChanged) {
        const aliveSoldiers = soldiers.filter((s) => s.alive);

        // Last soldier standing receives +300 Survival Bonus
        if (aliveSoldiers.length === 1) {
          const soleSurvivor = aliveSoldiers[0];
          soleSurvivor.survivalBonus = SURVIVAL_BONUS;
          soleSurvivor.score = soleSurvivor.hitScore + soleSurvivor.survivalBonus;
        }

        const summaries = toSummaries(soldiers);
        onSoldiersSyncRef.current(summaries);

        if (aliveSoldiers.length <= 1) {
          matchEnded = true;
          playShooterSound(player.alive ? 'victory' : 'defeat', mutedRef.current);
          onMatchEndRef.current(
            summaries,
            player.alive ? 'last_standing' : 'eliminated'
          );
        } else if (!player.alive) {
          matchEnded = true;
          playShooterSound('defeat', mutedRef.current);
          onMatchEndRef.current(summaries, 'eliminated');
        }
      }
    };

    const draw = () => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const dpr = window.devicePixelRatio || 1;
      const targetW = ARENA_WIDTH * dpr;
      const targetH = ARENA_HEIGHT * dpr;
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }

      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const theme =
        MAP_THEMES.find((t) => t.id === themeRef.current) ?? MAP_THEMES[0];

      ctx.save();
      ctx.scale(dpr, dpr);

      // 1. Map Theme Terrain
      ctx.fillStyle = theme.ground;
      ctx.fillRect(0, 0, ARENA_WIDTH, ARENA_HEIGHT);

      ctx.fillStyle = theme.pathColor;
      ctx.globalAlpha = 0.52;
      ctx.fillRect(ARENA_WIDTH / 2 - 44, 0, 88, ARENA_HEIGHT);
      ctx.fillRect(0, ARENA_HEIGHT / 2 - 40, ARENA_WIDTH, 80);
      ctx.globalAlpha = 1;

      ctx.fillStyle = theme.patchColor;
      const terrainPatches = [
        [140, 185, 65],
        [780, 175, 58],
        [230, 355, 72],
        [695, 340, 66],
        [460, 82, 54],
        [460, 458, 54],
      ];
      for (const [gx, gy, gr] of terrainPatches) {
        ctx.beginPath();
        ctx.arc(gx, gy, gr, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.strokeStyle = theme.borderColor;
      ctx.lineWidth = 8;
      ctx.strokeRect(4, 4, ARENA_WIDTH - 8, ARENA_HEIGHT - 8);

      // 2. Ground Obstacles
      for (const obs of ARENA_OBSTACLES) {
        if (obs.shape === 'rect') {
          ctx.fillStyle = 'rgba(0,0,0,0.28)';
          ctx.fillRect(obs.x + 4, obs.y + 5, obs.w, obs.h);

          if (obs.kind === 'crate') {
            ctx.fillStyle = theme.crateFill;
            ctx.fillRect(obs.x, obs.y, obs.w, obs.h);
            ctx.strokeStyle = theme.crateBorder;
            ctx.lineWidth = 2.5;
            ctx.strokeRect(obs.x, obs.y, obs.w, obs.h);

            ctx.beginPath();
            ctx.moveTo(obs.x + 5, obs.y + 5);
            ctx.lineTo(obs.x + obs.w - 5, obs.y + obs.h - 5);
            ctx.moveTo(obs.x + obs.w - 5, obs.y + 5);
            ctx.lineTo(obs.x + 5, obs.y + obs.h - 5);
            ctx.strokeStyle = theme.crateBorder;
            ctx.lineWidth = 2;
            ctx.stroke();
          } else {
            ctx.fillStyle = theme.sandbagFill;
            ctx.beginPath();
            ctx.roundRect(obs.x, obs.y, obs.w, obs.h, 8);
            ctx.fill();
            ctx.strokeStyle = theme.sandbagBorder;
            ctx.lineWidth = 2;
            ctx.stroke();

            ctx.beginPath();
            ctx.moveTo(obs.x + obs.w * 0.33, obs.y + 2);
            ctx.lineTo(obs.x + obs.w * 0.33, obs.y + obs.h - 2);
            ctx.moveTo(obs.x + obs.w * 0.66, obs.y + 2);
            ctx.lineTo(obs.x + obs.w * 0.66, obs.y + obs.h - 2);
            ctx.strokeStyle = theme.sandbagBorder;
            ctx.globalAlpha = 0.55;
            ctx.stroke();
            ctx.globalAlpha = 1;
          }
        } else if (obs.kind === 'boulder') {
          ctx.fillStyle = 'rgba(0,0,0,0.28)';
          ctx.beginPath();
          ctx.arc(obs.x + 4, obs.y + 5, obs.radius, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = theme.boulderFill;
          ctx.beginPath();
          ctx.arc(obs.x, obs.y, obs.radius, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = theme.boulderBorder;
          ctx.lineWidth = 2.5;
          ctx.stroke();

          ctx.fillStyle = theme.boulderHighlight;
          ctx.beginPath();
          ctx.arc(obs.x - 6, obs.y - 6, obs.radius * 0.45, 0, Math.PI * 2);
          ctx.fill();
        } else if (obs.kind === 'tree') {
          ctx.fillStyle = 'rgba(0,0,0,0.28)';
          ctx.beginPath();
          ctx.arc(obs.x + 5, obs.y + 6, obs.radius + 4, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = theme.treeTrunk;
          ctx.beginPath();
          ctx.arc(obs.x, obs.y, obs.radius, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = theme.treeTrunkBorder;
          ctx.lineWidth = 2.5;
          ctx.stroke();
        }
      }

      // 3. Eliminated Markers
      for (const s of soldiers) {
        if (s.alive) continue;
        ctx.save();
        ctx.translate(s.x, s.y);
        ctx.fillStyle = 'rgba(15, 23, 42, 0.58)';
        ctx.beginPath();
        ctx.arc(0, 0, SOLDIER_RADIUS, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = s.uniform.trim;
        ctx.lineWidth = 1.5;
        ctx.stroke();

        ctx.fillStyle = '#F1F5F9';
        ctx.font = '700 9px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('OUT', 0, 0);
        ctx.restore();
      }

      // 4. Alive Camo Soldiers + 3 Hearts Above Heads
      for (const s of soldiers) {
        if (!s.alive) continue;

        ctx.save();
        ctx.translate(s.x, s.y);

        if (s.isPlayer) {
          ctx.beginPath();
          ctx.arc(0, 0, SOLDIER_RADIUS + 6, 0, Math.PI * 2);
          ctx.strokeStyle = s.uniform.trim;
          ctx.globalAlpha = 0.65;
          ctx.lineWidth = 2;
          ctx.stroke();
          ctx.globalAlpha = 1;
        }

        // Shadow
        ctx.fillStyle = 'rgba(0,0,0,0.34)';
        ctx.beginPath();
        ctx.arc(2, 4, SOLDIER_RADIUS, 0, Math.PI * 2);
        ctx.fill();

        ctx.save();
        ctx.rotate(s.angle);

        // Tactical Rifle
        ctx.fillStyle = '#1E293B';
        ctx.fillRect(4, -3, SOLDIER_RADIUS + 11, 6);
        ctx.fillStyle = '#475569';
        ctx.fillRect(SOLDIER_RADIUS + 8, -2, 8, 4);

        // Muzzle Flash
        if (s.muzzleFlashTimer > 0) {
          ctx.fillStyle = '#FEF08A';
          ctx.beginPath();
          ctx.moveTo(SOLDIER_RADIUS + 16, 0);
          ctx.lineTo(SOLDIER_RADIUS + 28, -6);
          ctx.lineTo(SOLDIER_RADIUS + 24, 0);
          ctx.lineTo(SOLDIER_RADIUS + 28, 6);
          ctx.closePath();
          ctx.fill();

          ctx.fillStyle = '#F59E0B';
          ctx.beginPath();
          ctx.arc(SOLDIER_RADIUS + 18, 0, 5, 0, Math.PI * 2);
          ctx.fill();
        }

        // Camo Military Uniform Torso
        ctx.fillStyle = s.hitFlashTimer > 0 ? '#EF4444' : s.uniform.jacket;
        ctx.beginPath();
        ctx.roundRect(-11, -15, 22, 30, 8);
        ctx.fill();

        // Camo blotches on uniform
        if (s.hitFlashTimer <= 0) {
          ctx.fillStyle = s.uniform.camoSpot;
          ctx.beginPath();
          ctx.ellipse(-4, -8, 4.5, 3, 0.4, 0, Math.PI * 2);
          ctx.ellipse(2, 7, 5, 3.2, -0.3, 0, Math.PI * 2);
          ctx.fill();
        }

        ctx.strokeStyle = '#0F172A';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(-11, -15, 22, 30, 8);
        ctx.stroke();

        // Shoulder rank trim
        ctx.fillStyle = s.uniform.trim;
        ctx.fillRect(-5, -13, 6, 4);
        ctx.fillRect(-5, 9, 6, 4);

        // Military Helmet with camo spot
        ctx.fillStyle = s.hitFlashTimer > 0 ? '#FCA5A5' : s.uniform.helmet;
        ctx.beginPath();
        ctx.arc(1, 0, 10.5, 0, Math.PI * 2);
        ctx.fill();
        if (s.hitFlashTimer <= 0) {
          ctx.fillStyle = s.uniform.camoSpot;
          ctx.beginPath();
          ctx.arc(-2, -3, 3.6, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.strokeStyle = '#0F172A';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.arc(1, 0, 10.5, 0, Math.PI * 2);
        ctx.stroke();

        ctx.strokeStyle = s.uniform.trim;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(1, 0, 7.2, -1.1, 1.1);
        ctx.stroke();

        ctx.restore();

        // Nameplate above head
        ctx.font = '600 11px "Plus Jakarta Sans", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = 'rgba(15, 23, 42, 0.82)';
        const nameW = Math.max(48, ctx.measureText(s.name).width + 12);
        ctx.beginPath();
        ctx.roundRect(-nameW / 2, -SOLDIER_RADIUS - 32, nameW, 15, 4);
        ctx.fill();

        ctx.fillStyle = s.isPlayer ? '#FDE047' : '#F8FAFC';
        ctx.fillText(s.name, 0, -SOLDIER_RADIUS - 21);

        // 3 Health Hearts directly above soldier head
        const heartSpacing = 12;
        for (let h = 0; h < MAX_HP; h++) {
          const hx = (h - 1) * heartSpacing;
          const hy = -SOLDIER_RADIUS - 10;
          drawMiniHeart(ctx, hx, hy, 9, h < s.hp);
        }

        ctx.restore();
      }

      // 5. Bullet Trails & Bullets
      for (const b of bullets) {
        if (b.trail.length > 1) {
          for (let i = 1; i < b.trail.length; i++) {
            const p0 = b.trail[i - 1];
            const p1 = b.trail[i];
            const alpha = (i / b.trail.length) * 0.65;
            ctx.save();
            ctx.globalAlpha = alpha;
            ctx.strokeStyle = b.color;
            ctx.lineWidth = (i / b.trail.length) * 4.5;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(p0.x, p0.y);
            ctx.lineTo(p1.x, p1.y);
            ctx.stroke();
            ctx.restore();
          }
        }

        ctx.fillStyle = b.color;
        ctx.beginPath();
        ctx.arc(b.x, b.y, BULLET_RADIUS, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 1.3;
        ctx.stroke();
      }

      // 6. Overhead Tree Canopies
      for (const obs of ARENA_OBSTACLES) {
        if (obs.shape === 'circle' && obs.kind === 'tree' && obs.canopyRadius) {
          const soldierUnder = soldiers.some(
            (s) =>
              s.alive &&
              Math.hypot(s.x - obs.x, s.y - obs.y) < obs.canopyRadius! + SOLDIER_RADIUS
          );
          ctx.save();
          ctx.globalAlpha = soldierUnder ? 0.54 : 0.9;
          ctx.fillStyle = theme.canopyOuter;
          ctx.beginPath();
          ctx.arc(obs.x, obs.y, obs.canopyRadius, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = theme.canopyMid;
          ctx.beginPath();
          ctx.arc(obs.x - 5, obs.y - 5, obs.canopyRadius * 0.78, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = theme.canopyInner;
          ctx.beginPath();
          ctx.arc(obs.x - 10, obs.y - 10, obs.canopyRadius * 0.45, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }

      // 7. Impact Particles & Floating +100 Score Popups
      for (const p of particles) {
        ctx.save();
        ctx.globalAlpha = clamp(p.life / p.maxLife, 0, 1);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      for (const pop of popups) {
        ctx.save();
        ctx.globalAlpha = clamp(pop.life / pop.maxLife, 0, 1);
        ctx.font = '700 15px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#0F172A';
        ctx.fillText(pop.text, pop.x + 1.5, pop.y + 1.5);
        ctx.fillStyle = pop.color;
        ctx.fillText(pop.text, pop.x, pop.y);
        ctx.restore();
      }

      // 8. Tactical Crosshair
      if (soldiers[0].alive && activeRef.current) {
        const mx = mouseRef.current.x;
        const my = mouseRef.current.y;
        ctx.save();
        ctx.strokeStyle = 'rgba(253, 224, 71, 0.9)';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(mx, my, 9, 0, Math.PI * 2);
        ctx.moveTo(mx - 14, my);
        ctx.lineTo(mx - 5, my);
        ctx.moveTo(mx + 5, my);
        ctx.lineTo(mx + 14, my);
        ctx.moveTo(mx, my - 14);
        ctx.lineTo(mx, my - 5);
        ctx.moveTo(mx, my + 5);
        ctx.lineTo(mx, my + 14);
        ctx.stroke();
        ctx.restore();
      }

      // 9. Red Damage Vignette on Player Hit
      if (damageOverlayAlpha > 0) {
        ctx.fillStyle = `rgba(220, 38, 38, ${damageOverlayAlpha})`;
        ctx.fillRect(0, 0, ARENA_WIDTH, ARENA_HEIGHT);
      }

      ctx.restore();
    };

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - lastTimestamp) / 1000);
      lastTimestamp = now;
      update(dt);
      draw();
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      keysRef.current.clear();
    };
  }, [matchId, playerName, playerCamo]);

  const toArenaCoords = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: ARENA_WIDTH / 2, y: ARENA_HEIGHT / 2 };
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) * ARENA_WIDTH) / rect.width,
      y: ((e.clientY - rect.top) * ARENA_HEIGHT) / rect.height,
    };
  };

  return (
    <div className="w-full overflow-hidden rounded-2xl border border-slate-700/80 bg-[#1B2D1A] shadow-lg select-none">
      <canvas
        ref={canvasRef}
        onPointerMove={(e) => {
          const pt = toArenaCoords(e);
          mouseRef.current.x = pt.x;
          mouseRef.current.y = pt.y;
        }}
        onPointerDown={(e) => {
          const pt = toArenaCoords(e);
          mouseRef.current.x = pt.x;
          mouseRef.current.y = pt.y;
          mouseRef.current.down = true;
        }}
        onPointerUp={() => {
          mouseRef.current.down = false;
        }}
        onPointerLeave={() => {
          mouseRef.current.down = false;
        }}
        style={{
          width: '100%',
          aspectRatio: `${ARENA_WIDTH} / ${ARENA_HEIGHT}`,
          cursor: active ? 'crosshair' : 'default',
        }}
        className="block touch-none"
        aria-label="Shooters tactical arena. Move with WASD or Arrow keys, aim and click or press Space to shoot."
      />
    </div>
  );
}
