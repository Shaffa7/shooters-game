export const ARENA_WIDTH = 920;
export const ARENA_HEIGHT = 540;
export const SOLDIER_RADIUS = 17;
export const BULLET_RADIUS = 4.5;
export const BULLET_SPEED = 570;
export const PLAYER_SPEED = 210;
export const BOT_SPEED = 148;
export const MAX_HP = 3;
export const POINTS_PER_HIT = 100;
export const SURVIVAL_BONUS = 300;

export type CamoId = 'forest' | 'desert' | 'urban' | 'midnight';
export type MapThemeId = 'jungle' | 'desert' | 'night';

export interface CamoOption {
  id: CamoId;
  label: string;
  jacket: string;
  camoSpot: string;
  helmet: string;
  trim: string;
}

export interface MapThemeOption {
  id: MapThemeId;
  label: string;
  subtitle: string;
  ground: string;
  pathColor: string;
  patchColor: string;
  borderColor: string;
  treeTrunk: string;
  treeTrunkBorder: string;
  canopyOuter: string;
  canopyMid: string;
  canopyInner: string;
  boulderFill: string;
  boulderHighlight: string;
  boulderBorder: string;
  crateFill: string;
  crateBorder: string;
  sandbagFill: string;
  sandbagBorder: string;
}

export const CAMO_OPTIONS: readonly CamoOption[] = [
  {
    id: 'forest',
    label: 'Forest Green',
    jacket: '#3F6212',
    camoSpot: '#1A2E05',
    helmet: '#365314',
    trim: '#A3E635',
  },
  {
    id: 'desert',
    label: 'Desert Tan',
    jacket: '#B45309',
    camoSpot: '#78350F',
    helmet: '#92400E',
    trim: '#FBBF24',
  },
  {
    id: 'urban',
    label: 'Urban Grey',
    jacket: '#475569',
    camoSpot: '#1E293B',
    helmet: '#334155',
    trim: '#E2E8F0',
  },
  {
    id: 'midnight',
    label: 'Midnight Blue',
    jacket: '#1D4ED8',
    camoSpot: '#172554',
    helmet: '#1E3A8A',
    trim: '#60A5FA',
  },
] as const;

export const MAP_THEMES: readonly MapThemeOption[] = [
  {
    id: 'jungle',
    label: 'Jungle Outpost',
    subtitle: 'Dense canopy trees & timber crates',
    ground: '#2B4429',
    pathColor: '#4B4435',
    patchColor: '#335230',
    borderColor: '#1B2D1A',
    treeTrunk: '#5C3D24',
    treeTrunkBorder: '#3B2514',
    canopyOuter: '#1E4620',
    canopyMid: '#2E6930',
    canopyInner: '#3F8642',
    boulderFill: '#64748B',
    boulderHighlight: '#94A3B8',
    boulderBorder: '#334155',
    crateFill: '#8B5E34',
    crateBorder: '#4A2F18',
    sandbagFill: '#B8A474',
    sandbagBorder: '#6E5F3D',
  },
  {
    id: 'desert',
    label: 'Desert Ruins',
    subtitle: 'Sunlit sandstone, palms & dunes',
    ground: '#B38B59',
    pathColor: '#967042',
    patchColor: '#C49A67',
    borderColor: '#694C2B',
    treeTrunk: '#78502B',
    treeTrunkBorder: '#4D3219',
    canopyOuter: '#4D6B2A',
    canopyMid: '#638537',
    canopyInner: '#7AA346',
    boulderFill: '#9C8265',
    boulderHighlight: '#BDA284',
    boulderBorder: '#5E4B37',
    crateFill: '#A06D3E',
    crateBorder: '#5C3A1B',
    sandbagFill: '#D6BE8E',
    sandbagBorder: '#8A754E',
  },
  {
    id: 'night',
    label: 'Night Ops',
    subtitle: 'Moonlit compound & steel cover',
    ground: '#131B26',
    pathColor: '#1E293B',
    patchColor: '#172230',
    borderColor: '#090D14',
    treeTrunk: '#332924',
    treeTrunkBorder: '#1C1613',
    canopyOuter: '#112E28',
    canopyMid: '#184239',
    canopyInner: '#21574B',
    boulderFill: '#475569',
    boulderHighlight: '#64748B',
    boulderBorder: '#1E293B',
    crateFill: '#3B495E',
    crateBorder: '#1E293B',
    sandbagFill: '#4B5563',
    sandbagBorder: '#1F2937',
  },
] as const;

export type ObstacleKind = 'tree' | 'crate' | 'boulder' | 'sandbag';

export interface CircleObstacle {
  id: string;
  shape: 'circle';
  kind: 'tree' | 'boulder';
  x: number;
  y: number;
  radius: number;
  canopyRadius?: number;
}

export interface RectObstacle {
  id: string;
  shape: 'rect';
  kind: 'crate' | 'sandbag';
  x: number;
  y: number;
  w: number;
  h: number;
}

export type ArenaObstacle = CircleObstacle | RectObstacle;

export interface Soldier {
  id: number;
  name: string;
  isPlayer: boolean;
  x: number;
  y: number;
  angle: number;
  hp: number;
  alive: boolean;
  hitScore: number;
  survivalBonus: number;
  score: number;
  hitsLanded: number;
  uniform: CamoOption;
  fireCooldown: number;
  muzzleFlashTimer: number;
  hitFlashTimer: number;
  aiStrafeDir: number;
  aiDecisionTimer: number;
  aiDesiredAngle: number;
}

export interface Bullet {
  id: number;
  ownerId: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: string;
  trail: Array<{ x: number; y: number }>;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  radius: number;
  color: string;
}

export interface FloatingPopup {
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
}

export const ARENA_OBSTACLES: readonly ArenaObstacle[] = [
  // Corner tactical cover near spawns
  { id: 'c1', shape: 'rect', kind: 'sandbag', x: 170, y: 390, w: 68, h: 24 },
  { id: 'c2', shape: 'rect', kind: 'sandbag', x: 682, y: 126, w: 68, h: 24 },
  { id: 'c3', shape: 'rect', kind: 'crate', x: 185, y: 120, w: 46, h: 46 },
  { id: 'c4', shape: 'rect', kind: 'crate', x: 690, y: 374, w: 46, h: 46 },

  // Trees scattered for woodland/outpost cover
  { id: 't1', shape: 'circle', kind: 'tree', x: 315, y: 135, radius: 24, canopyRadius: 46 },
  { id: 't2', shape: 'circle', kind: 'tree', x: 605, y: 405, radius: 24, canopyRadius: 46 },
  { id: 't3', shape: 'circle', kind: 'tree', x: 145, y: 270, radius: 26, canopyRadius: 48 },
  { id: 't4', shape: 'circle', kind: 'tree', x: 775, y: 270, radius: 26, canopyRadius: 48 },
  { id: 't5', shape: 'circle', kind: 'tree', x: 340, y: 405, radius: 22, canopyRadius: 42 },
  { id: 't6', shape: 'circle', kind: 'tree', x: 580, y: 135, radius: 22, canopyRadius: 42 },

  // Center boulders, crates & sandbags
  { id: 'b1', shape: 'circle', kind: 'boulder', x: 460, y: 270, radius: 28 },
  { id: 'm1', shape: 'rect', kind: 'crate', x: 365, y: 248, w: 42, h: 42 },
  { id: 'm2', shape: 'rect', kind: 'crate', x: 513, y: 248, w: 42, h: 42 },
  { id: 's1', shape: 'rect', kind: 'sandbag', x: 425, y: 162, w: 70, h: 22 },
  { id: 's2', shape: 'rect', kind: 'sandbag', x: 425, y: 356, w: 70, h: 22 },
] as const;

const BOT_NAMES = ['Sgt. Bravo', 'Cpl. Viper', 'Pvt. Falcon'] as const;

export function createInitialSoldiers(playerName: string, playerCamoId: CamoId): Soldier[] {
  const cleanName = playerName.trim() || 'Player 1';
  const playerUniform =
    CAMO_OPTIONS.find((c) => c.id === playerCamoId) ?? CAMO_OPTIONS[0];
  const botUniforms = CAMO_OPTIONS.filter((c) => c.id !== playerUniform.id);

  const spawns = [
    { x: 92, y: ARENA_HEIGHT - 86, angle: -Math.PI / 4 },
    { x: ARENA_WIDTH - 92, y: 86, angle: (3 * Math.PI) / 4 },
    { x: 92, y: 86, angle: Math.PI / 4 },
    { x: ARENA_WIDTH - 92, y: ARENA_HEIGHT - 86, angle: (-3 * Math.PI) / 4 },
  ];

  const playerSoldier: Soldier = {
    id: 0,
    name: cleanName,
    isPlayer: true,
    x: spawns[0].x,
    y: spawns[0].y,
    angle: spawns[0].angle,
    hp: MAX_HP,
    alive: true,
    hitScore: 0,
    survivalBonus: 0,
    score: 0,
    hitsLanded: 0,
    uniform: playerUniform,
    fireCooldown: 0,
    muzzleFlashTimer: 0,
    hitFlashTimer: 0,
    aiStrafeDir: 1,
    aiDecisionTimer: 0,
    aiDesiredAngle: 0,
  };

  const botSoldiers: Soldier[] = botUniforms.map((uniform, idx) => ({
    id: idx + 1,
    name: BOT_NAMES[idx],
    isPlayer: false,
    x: spawns[idx + 1].x,
    y: spawns[idx + 1].y,
    angle: spawns[idx + 1].angle,
    hp: MAX_HP,
    alive: true,
    hitScore: 0,
    survivalBonus: 0,
    score: 0,
    hitsLanded: 0,
    uniform,
    fireCooldown: 0.85 + idx * 0.25,
    muzzleFlashTimer: 0,
    hitFlashTimer: 0,
    aiStrafeDir: idx % 2 === 0 ? 1 : -1,
    aiDecisionTimer: 0.35 + idx * 0.2,
    aiDesiredAngle: spawns[idx + 1].angle,
  }));

  return [playerSoldier, ...botSoldiers];
}

export function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

export function pointHitsObstacle(
  px: number,
  py: number,
  radius: number,
  obstacles: readonly ArenaObstacle[]
): ArenaObstacle | null {
  for (const obs of obstacles) {
    if (obs.shape === 'circle') {
      const dx = px - obs.x;
      const dy = py - obs.y;
      const hitDist = obs.radius + radius;
      if (dx * dx + dy * dy <= hitDist * hitDist) {
        return obs;
      }
    } else {
      const closestX = clamp(px, obs.x, obs.x + obs.w);
      const closestY = clamp(py, obs.y, obs.y + obs.h);
      const dx = px - closestX;
      const dy = py - closestY;
      if (dx * dx + dy * dy <= radius * radius) {
        return obs;
      }
    }
  }
  return null;
}

export function resolveSoldierPosition(
  x: number,
  y: number,
  radius: number,
  obstacles: readonly ArenaObstacle[]
): { x: number; y: number } {
  let rx = clamp(x, radius + 8, ARENA_WIDTH - radius - 8);
  let ry = clamp(y, radius + 8, ARENA_HEIGHT - radius - 8);

  for (const obs of obstacles) {
    if (obs.shape === 'circle') {
      const dx = rx - obs.x;
      const dy = ry - obs.y;
      const distSq = dx * dx + dy * dy;
      const minDist = obs.radius + radius;
      if (distSq < minDist * minDist) {
        const dist = Math.sqrt(distSq) || 0.001;
        const push = minDist - dist;
        rx += (dx / dist) * push;
        ry += (dy / dist) * push;
      }
    } else {
      const closestX = clamp(rx, obs.x, obs.x + obs.w);
      const closestY = clamp(ry, obs.y, obs.y + obs.h);
      const dx = rx - closestX;
      const dy = ry - closestY;
      const distSq = dx * dx + dy * dy;

      if (distSq < radius * radius) {
        if (distSq > 0.0001) {
          const dist = Math.sqrt(distSq);
          const push = radius - dist;
          rx += (dx / dist) * push;
          ry += (dy / dist) * push;
        } else {
          const leftPen = rx - obs.x;
          const rightPen = obs.x + obs.w - rx;
          const topPen = ry - obs.y;
          const bottomPen = obs.y + obs.h - ry;
          const minPen = Math.min(leftPen, rightPen, topPen, bottomPen);
          if (minPen === leftPen) rx = obs.x - radius;
          else if (minPen === rightPen) rx = obs.x + obs.w + radius;
          else if (minPen === topPen) ry = obs.y - radius;
          else ry = obs.y + obs.h + radius;
        }
      }
    }
  }

  return {
    x: clamp(rx, radius + 8, ARENA_WIDTH - radius - 8),
    y: clamp(ry, radius + 8, ARENA_HEIGHT - radius - 8),
  };
}

export function hasLineOfSight(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  obstacles: readonly ArenaObstacle[]
): boolean {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const dist = Math.hypot(dx, dy);
  const steps = Math.max(2, Math.ceil(dist / 14));
  for (let i = 1; i < steps; i++) {
    const t = i / steps;
    const px = x1 + dx * t;
    const py = y1 + dy * t;
    if (pointHitsObstacle(px, py, 2, obstacles) !== null) {
      return false;
    }
  }
  return true;
}
