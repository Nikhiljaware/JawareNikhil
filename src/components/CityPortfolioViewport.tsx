import { Suspense, lazy, useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  Car,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Compass,
  Download,
  Eye,
  Footprints,
  Map as MapIcon,
  Moon,
  Navigation,
  ParkingSquare,
  RotateCcw,
  SkipForward,
  SlidersHorizontal,
  Sparkles,
  Sun,
  Sunrise,
  Sunset,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  CharacterPhase,
  DISTRICTS,
  DistrictId,
  DriveMode,
  getDrivableRoadElevation,
  PLAYER_LANE_HALF,
} from '../city/cityTypes';
import { createCityTextures } from '../city/cityTextures';
import { buildCityWorld } from '../city/buildCityWorld';
import { DynamicObstacle } from '../city/cityColliders';
import { buildCharacterGroup, buildSportsCarGroup } from '../city/buildCharacterAndCar';
import { buildSectionArrival3D } from '../city/buildSectionArrival3D';
import { PortfolioData, ProjectCaseStudy } from '../types/portfolio';
import { DistrictPanelModal } from './DistrictPanelModal';
import { ProceduralCityAudio } from '../utils/cityAudio';

const CityMapModal = lazy(() =>
  import('./CityMapModal').then((m) => ({ default: m.CityMapModal }))
);
import {
  DEFAULT_RESUME_FILENAME,
  getResumeDownloadHref,
  handleResumeAnchorClick,
} from '../utils/downloadResume';

// Module-scope reusable math & time-of-day helpers (Zero GC in render loop)
const _camGoalPos = new THREE.Vector3();
const _camGoalLook = new THREE.Vector3();
const _carForward = new THREE.Vector3();
const _rayMouse = new THREE.Vector2();
const _tmpVec = new THREE.Vector3();

const _todBgColor = new THREE.Color();
const _todHemiSky = new THREE.Color();
const _todHemiGnd = new THREE.Color();
const _todSunColor = new THREE.Color();
const _todRimColor = new THREE.Color();
const _todWaterColor = new THREE.Color();
const _todSunDir = new THREE.Vector3();

const _cBg0 = new THREE.Color(0x9ecdfb); // Morning clear sky (0.00 / 1.00)
const _cBg1 = new THREE.Color(0x7cc8f8); // Midday coastal azure (0.28)
const _cBg2 = new THREE.Color(0x522846); // Golden Sunset violet (0.56)
const _cBg3 = new THREE.Color(0x0b1024); // Deep Starry Night (0.76..0.87)
const _cBg4 = new THREE.Color(0x885c72); // Dawn Sunrise rose-indigo (0.94)

const _cHemiSky0 = new THREE.Color(0xe0f2fe);
const _cHemiSky1 = new THREE.Color(0xbae6fd);
const _cHemiSky2 = new THREE.Color(0xf9a8d4);
const _cHemiSky3 = new THREE.Color(0x38bdf8);
const _cHemiSky4 = new THREE.Color(0xfed7aa);

const _cHemiGnd0 = new THREE.Color(0x334155);
const _cHemiGnd1 = new THREE.Color(0x3b4859);
const _cHemiGnd2 = new THREE.Color(0x1e1b4b);
const _cHemiGnd3 = new THREE.Color(0x171436);
const _cHemiGnd4 = new THREE.Color(0x2d243b);

const _cSun0 = new THREE.Color(0xfff4d6);
const _cSun1 = new THREE.Color(0xffffff);
const _cSun2 = new THREE.Color(0xffb36b);
const _cSun3 = new THREE.Color(0x93c5fd); // Crisp silver-blue moonlight
const _cSun4 = new THREE.Color(0xfda4af); // Warm Dawn glow

const _cRim0 = new THREE.Color(0xbae6fd);
const _cRim1 = new THREE.Color(0x7dd3fc);
const _cRim2 = new THREE.Color(0x38bdf8);
const _cRim3 = new THREE.Color(0xf43f5e); // Neon Vice night rim
const _cRim4 = new THREE.Color(0xfb923c);

const _cWater0 = new THREE.Color(0x0ea5e9);
const _cWater1 = new THREE.Color(0x0284c7);
const _cWater2 = new THREE.Color(0x085f7d);
const _cWater3 = new THREE.Color(0x052842);
const _cWater4 = new THREE.Color(0x0e7490);

const _sunPos0 = new THREE.Vector3(78, 38, -28); // Morning East
const _sunPos1 = new THREE.Vector3(28, 92, -18); // High Midday
const _sunPos2 = new THREE.Vector3(-74, 24, -36); // Western Sunset
const _sunPos3 = new THREE.Vector3(-46, 68, 42); // Moonlight Overhead
const _sunPos4 = new THREE.Vector3(72, 18, 12); // Dawn East Horizon

// Periodic 24-hour sampler aligned to skyMat shader:
// 0.00 Morning -> 0.28 Midday -> 0.56 Sunset -> 0.76..0.87 Night -> 0.94 Dawn -> 1.00 Morning
function samplePeriodicColor(
  t: number,
  c0: THREE.Color,
  c1: THREE.Color,
  c2: THREE.Color,
  c3: THREE.Color,
  c4: THREE.Color,
  out: THREE.Color
) {
  const cyc = ((t % 1) + 1) % 1;
  if (cyc < 0.28) {
    out.lerpColors(c0, c1, cyc / 0.28);
  } else if (cyc < 0.56) {
    out.lerpColors(c1, c2, (cyc - 0.28) / 0.28);
  } else if (cyc < 0.76) {
    out.lerpColors(c2, c3, (cyc - 0.56) / 0.2);
  } else if (cyc < 0.87) {
    out.copy(c3);
  } else if (cyc < 0.94) {
    out.lerpColors(c3, c4, (cyc - 0.87) / 0.07);
  } else {
    out.lerpColors(c4, c0, (cyc - 0.94) / 0.06);
  }
}

function samplePeriodicVec3(
  t: number,
  v0: THREE.Vector3,
  v1: THREE.Vector3,
  v2: THREE.Vector3,
  v3: THREE.Vector3,
  v4: THREE.Vector3,
  out: THREE.Vector3
) {
  const cyc = ((t % 1) + 1) % 1;
  if (cyc < 0.28) {
    out.lerpVectors(v0, v1, cyc / 0.28);
  } else if (cyc < 0.56) {
    out.lerpVectors(v1, v2, (cyc - 0.28) / 0.28);
  } else if (cyc < 0.76) {
    out.lerpVectors(v2, v3, (cyc - 0.56) / 0.2);
  } else if (cyc < 0.87) {
    out.copy(v3);
  } else if (cyc < 0.94) {
    out.lerpVectors(v3, v4, (cyc - 0.87) / 0.07);
  } else {
    out.lerpVectors(v4, v0, (cyc - 0.94) / 0.06);
  }
}

function samplePeriodicScalar(
  t: number,
  s0: number,
  s1: number,
  s2: number,
  s3: number,
  s4: number
): number {
  const cyc = ((t % 1) + 1) % 1;
  if (cyc < 0.28) return THREE.MathUtils.lerp(s0, s1, cyc / 0.28);
  if (cyc < 0.56) return THREE.MathUtils.lerp(s1, s2, (cyc - 0.28) / 0.28);
  if (cyc < 0.76) return THREE.MathUtils.lerp(s2, s3, (cyc - 0.56) / 0.2);
  if (cyc < 0.87) return s3;
  if (cyc < 0.94) return THREE.MathUtils.lerp(s3, s4, (cyc - 0.87) / 0.07);
  return THREE.MathUtils.lerp(s4, s0, (cyc - 0.94) / 0.06);
}

function sampleNightIntensity(t: number): number {
  const cyc = ((t % 1) + 1) % 1;
  if (cyc < 0.46) return 0;
  if (cyc < 0.74) return THREE.MathUtils.smoothstep(cyc, 0.46, 0.74);
  if (cyc <= 0.88) return 1;
  return 1 - THREE.MathUtils.smoothstep(cyc, 0.88, 0.99);
}

// Smooth periodic 24-hour route progress anchored at Home (43, 20) -> 0.0 (Morning) -> Contact (0, 43) -> 0.82 (Night) -> Dawn (0.94) -> Home (0.0)
const HOME_ANCHOR_ANGLE = Math.atan2(-20, 43);
function getRouteDayNightProgress(x: number, z: number): number {
  const theta = Math.atan2(-z, x);
  const delta = (((theta - HOME_ANCHOR_ANGLE) % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
  return delta / (Math.PI * 2);
}

function getWalkSurfaceY(x: number, z: number): number {
  const baseY = getDrivableRoadElevation(x, z);
  if (baseY > 0.02) return baseY;
  // Raised concrete downtown quadrants & landmark sidewalks sit at y = 0.16
  if (Math.abs(x) >= 3.8 && Math.abs(x) <= 34.0 && Math.abs(z) >= 3.8 && Math.abs(z) <= 34.0) {
    return 0.16;
  }
  if (x >= 49.1 && x <= 57.3 && z >= 14.6 && z <= 25.4) {
    return 0.16;
  }
  if (
    x >= 45.8 &&
    x <= 54.6 &&
    ((z >= -42.8 && z <= -2.4) || (z >= 25.4 && z <= 64.2))
  ) {
    return 0.16;
  }
  if (
    x >= -58.1 &&
    x <= -46.1 &&
    ((z >= -36.2 && z <= -3.8) || (z >= 3.8 && z <= 36.2)) &&
    !(x >= -49.0 && z >= -21.0 && z <= -11.0)
  ) {
    return 0.16;
  }
  if (
    z >= -58.2 &&
    z <= -46.0 &&
    x >= -58.2 &&
    x <= 36.2 &&
    Math.abs(x) >= 5.0 &&
    !(x >= 11.0 && x <= 21.0 && z >= -49.0)
  ) {
    return 0.16;
  }
  if (
    z >= 46.0 &&
    z <= 61.5 &&
    Math.abs(x) <= 26 &&
    !(Math.abs(x) <= 5.2 && z <= 49.0)
  ) {
    return 0.16;
  }
  return baseY;
}

function detectSoftwareWebGL(): boolean {
  try {
    const c = document.createElement('canvas');
    const gl = c.getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

function normalizeAngle(angle: number): number {
  let a = angle;
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

// Single-Lane C1-Continuous Outer Boulevard Track (PLAYER_LANE_HALF = 43.0)
const LANE_CORNER_R = 2.4;
const LANE_C = PLAYER_LANE_HALF - LANE_CORNER_R; // 40.6
const LANE_SL = LANE_C * 2; // 81.2
const LANE_AL = (Math.PI / 2) * LANE_CORNER_R;
const LANE_SEG = LANE_SL + LANE_AL;
const LANE_TOTAL = LANE_SEG * 4;

const _laneSample = { x: PLAYER_LANE_HALF, z: 20, heading: Math.PI, onCorner: false };
const _laneProj = { s: 0, x: PLAYER_LANE_HALF, z: 20, dist: 0 };

function evaluateSingleLaneTrack(sRaw: number) {
  const s = ((sRaw % LANE_TOTAL) + LANE_TOTAL) % LANE_TOTAL;
  const edge = Math.floor(s / LANE_SEG);
  const local = s - edge * LANE_SEG;

  if (local < LANE_SL) {
    _laneSample.onCorner = false;
    if (edge === 0) {
      _laneSample.x = PLAYER_LANE_HALF;
      _laneSample.z = LANE_C - local;
      _laneSample.heading = Math.PI;
    } else if (edge === 1) {
      _laneSample.x = LANE_C - local;
      _laneSample.z = -PLAYER_LANE_HALF;
      _laneSample.heading = -Math.PI / 2;
    } else if (edge === 2) {
      _laneSample.x = -PLAYER_LANE_HALF;
      _laneSample.z = -LANE_C + local;
      _laneSample.heading = 0;
    } else {
      _laneSample.x = -LANE_C + local;
      _laneSample.z = PLAYER_LANE_HALF;
      _laneSample.heading = Math.PI / 2;
    }
    return _laneSample;
  }

  _laneSample.onCorner = true;
  const a = (local - LANE_SL) / LANE_CORNER_R;
  const cosA = Math.cos(a);
  const sinA = Math.sin(a);
  if (edge === 0) {
    _laneSample.x = LANE_C + LANE_CORNER_R * cosA;
    _laneSample.z = -LANE_C - LANE_CORNER_R * sinA;
    _laneSample.heading = Math.atan2(-sinA, -cosA);
  } else if (edge === 1) {
    _laneSample.x = -LANE_C - LANE_CORNER_R * sinA;
    _laneSample.z = -LANE_C - LANE_CORNER_R * cosA;
    _laneSample.heading = Math.atan2(-cosA, sinA);
  } else if (edge === 2) {
    _laneSample.x = -LANE_C - LANE_CORNER_R * cosA;
    _laneSample.z = LANE_C + LANE_CORNER_R * sinA;
    _laneSample.heading = Math.atan2(sinA, cosA);
  } else {
    _laneSample.x = LANE_C + LANE_CORNER_R * sinA;
    _laneSample.z = LANE_C + LANE_CORNER_R * cosA;
    _laneSample.heading = Math.atan2(cosA, -sinA);
  }
  return _laneSample;
}

function projectOntoSingleLane(px: number, pz: number) {
  let bestDSq = Infinity;
  let bestS = 0;
  let bestX = PLAYER_LANE_HALF;
  let bestZ = 0;

  const check = (cx: number, cz: number, cs: number) => {
    const dx = px - cx;
    const dz = pz - cz;
    const dSq = dx * dx + dz * dz;
    if (dSq < bestDSq) {
      bestDSq = dSq;
      bestS = cs;
      bestX = cx;
      bestZ = cz;
    }
  };

  // 4 Straightaways along PLAYER_LANE_HALF = ±43.0
  const czE = THREE.MathUtils.clamp(pz, -LANE_C, LANE_C);
  check(PLAYER_LANE_HALF, czE, LANE_C - czE);

  const cxN = THREE.MathUtils.clamp(px, -LANE_C, LANE_C);
  check(cxN, -PLAYER_LANE_HALF, LANE_SEG + (LANE_C - cxN));

  const czW = THREE.MathUtils.clamp(pz, -LANE_C, LANE_C);
  check(-PLAYER_LANE_HALF, czW, LANE_SEG * 2 + (LANE_C + czW));

  const cxS = THREE.MathUtils.clamp(px, -LANE_C, LANE_C);
  check(cxS, PLAYER_LANE_HALF, LANE_SEG * 3 + (LANE_C + cxS));

  // 4 Quarter-Circle Corner Fillets
  if (px > LANE_C && pz < -LANE_C) {
    const a = THREE.MathUtils.clamp(Math.atan2(-LANE_C - pz, px - LANE_C), 0, Math.PI / 2);
    check(
      LANE_C + LANE_CORNER_R * Math.cos(a),
      -LANE_C - LANE_CORNER_R * Math.sin(a),
      LANE_SL + a * LANE_CORNER_R
    );
  }
  if (px < -LANE_C && pz < -LANE_C) {
    const a = THREE.MathUtils.clamp(Math.atan2(-LANE_C - px, -LANE_C - pz), 0, Math.PI / 2);
    check(
      -LANE_C - LANE_CORNER_R * Math.sin(a),
      -LANE_C - LANE_CORNER_R * Math.cos(a),
      LANE_SEG + LANE_SL + a * LANE_CORNER_R
    );
  }
  if (px < -LANE_C && pz > LANE_C) {
    const a = THREE.MathUtils.clamp(Math.atan2(pz - LANE_C, -LANE_C - px), 0, Math.PI / 2);
    check(
      -LANE_C - LANE_CORNER_R * Math.cos(a),
      LANE_C + LANE_CORNER_R * Math.sin(a),
      LANE_SEG * 2 + LANE_SL + a * LANE_CORNER_R
    );
  }
  if (px > LANE_C && pz > LANE_C) {
    const a = THREE.MathUtils.clamp(Math.atan2(px - LANE_C, pz - LANE_C), 0, Math.PI / 2);
    check(
      LANE_C + LANE_CORNER_R * Math.sin(a),
      LANE_C + LANE_CORNER_R * Math.cos(a),
      LANE_SEG * 3 + LANE_SL + a * LANE_CORNER_R
    );
  }

  _laneProj.s = bestS;
  _laneProj.x = bestX;
  _laneProj.z = bestZ;
  _laneProj.dist = Math.sqrt(bestDSq);
  return _laneProj;
}

type CarZoneId = DistrictId | 'return_lot';

const ZONE_JUNCTIONS: Record<DistrictId, { entryX: number; entryZ: number }> = {
  home: { entryX: PLAYER_LANE_HALF, entryZ: 25.0 },
  about: { entryX: PLAYER_LANE_HALF, entryZ: 2.0 },
  education: { entryX: 21.5, entryZ: -PLAYER_LANE_HALF },
  experience: { entryX: 0, entryZ: -PLAYER_LANE_HALF },
  projects: { entryX: -PLAYER_LANE_HALF, entryZ: -21.5 },
  skills: { entryX: -PLAYER_LANE_HALF, entryZ: 40.0 },
  contact: { entryX: -5.5, entryZ: PLAYER_LANE_HALF },
};

function detectCarZone(x: number, z: number): CarZoneId | null {
  // Home Penthouse Curb Parking Bay (x = 46.8, z = 20)
  if (x > 44.6 && x < 50.0 && z > 15.0 && z < 25.2) {
    return 'home';
  }
  // Return Parking Lot beside Ocean Drive (x = 45.2..54.5, z = 6.4..14.6)
  if (x > 45.2 && x < 54.5 && z >= 6.4 && z <= 14.6) {
    return 'return_lot';
  }
  // Beach Road & Beach Circle
  if ((x > 46.5 && z >= -10 && z <= 6.2) || (x > 54.5 && z >= -16 && z <= 18)) {
    return 'about';
  }
  // Education Campus Curb Parking Bay (x = 16, z = -47.0)
  if (x > 10.5 && x < 21.5 && z < -44.6 && z > -50.2) {
    return 'education';
  }
  // Sahyadri Mountain Ghat Spine & Summit Waterfall Loop (excludes flat Foothill Ave/Drive)
  if (
    (z < -47 && z >= -108 && Math.abs(x) < 7.5) ||
    (z < -108 && z >= -146 && Math.abs(x) < 34)
  ) {
    return 'experience';
  }
  // Projects Hub Curb Parking Bay (x = -47.0, z = -16)
  if (x < -44.6 && x > -50.2 && z > -21.5 && z < -10.5) {
    return 'projects';
  }
  // West Collector Ave, West Outer Blvd, Side Rd (x = -35.2) & South Football Stadium Concourse
  if (
    (x < -55 && z > 35) ||
    (x < -31 && x >= -108 && z > 107) ||
    (x >= -41 && x <= -30 && z > 46.5 && z <= 119)
  ) {
    return 'skills';
  }
  // Contact Tower Curb Parking Bay (x = 0, z = 47.0)
  if (x > -5.8 && x < 5.8 && z > 44.6 && z < 50.2) {
    return 'contact';
  }
  return null;
}

function getZoneInWaypoints(zone: DistrictId, carX: number, carZ: number): [number, number][] {
  if (zone === 'home') {
    return carX < 45.5 ? [[46.8, 22.8], [46.8, 20.0]] : [[46.8, 20.0]];
  }
  if (zone === 'about') {
    const pts: [number, number][] = [];
    if (carX < 56) pts.push([58, 2]);
    pts.push([73.5, 1.5], [76.5, -0.5]);
    return pts;
  }
  if (zone === 'education') {
    return carZ > -45.5 ? [[19.0, -47.0], [16.0, -47.0]] : [[16.0, -47.0]];
  }
  if (zone === 'experience') {
    const pts: [number, number][] = [];
    if (carX < -15 && carZ < -110) {
      if (carZ > -131) pts.push([-26, -135]);
      pts.push([-18.5, -138.2], [-13.2, -139.2]);
      return pts;
    }
    if (carZ > -62) pts.push([0, -64]);
    if (carZ > -112) pts.push([0, -115]);
    if (carZ > -132) pts.push([0, -135]);
    if (carX > -6.5) pts.push([-7.5, -135.5]);
    if (carX > -10.5 || carZ > -137.5) pts.push([-10.0, -138.8]);
    pts.push([-13.2, -139.2]);
    return pts;
  }
  if (zone === 'projects') {
    return carX > -45.5 ? [[-47.0, -18.8], [-47.0, -16.0]] : [[-47.0, -16.0]];
  }
  if (zone === 'skills') {
    if (carZ > 107) {
      if (carX < -100 && carZ <= 111) {
        return [[-95.2, 109.2]];
      }
      return carX > -100
        ? [[-104.5, 115], [-104.5, 109.2], [-95.2, 109.2]]
        : [[-104.5, 109.2], [-95.2, 109.2]];
    }
    if (carX >= -41 && carX <= -30 && carZ > 46.5) {
      return [[-35.2, 115], [-104.5, 115], [-104.5, 109.2], [-95.2, 109.2]];
    }
    if (carX < -55) {
      return [[-62, 115], [-104.5, 115], [-104.5, 109.2], [-95.2, 109.2]];
    }
    return [[-62, 40], [-62, 115], [-104.5, 115], [-104.5, 109.2], [-95.2, 109.2]];
  }
  // 'contact'
  return carZ < 45.5 ? [[-2.8, 47.0], [0, 47.0]] : [[0, 47.0]];
}

function getZoneOutWaypoints(zone: CarZoneId, carX: number, carZ: number): [number, number][] {
  if (zone === 'home') {
    return [[46.4, 16.6], [43.0, 14.0]];
  }
  if (zone === 'return_lot') {
    return [[46.2, 11.4], [43.0, 9.5]];
  }
  if (zone === 'about') {
    if (carX > 74 && carZ < 1.2) {
      return [[79.2, 0.8], [78.5, 3.8], [74.0, 2.6], [58, 2.0], [43.0, -2.0]];
    }
    if (carX > 68) return [[74.0, 2.0], [58, 2.0], [43.0, -2.0]];
    if (carX > 56) return [[58, 2.0], [43.0, -2.0]];
    return [[43.0, -2.0]];
  }
  if (zone === 'education') {
    return [[12.2, -46.6], [10.0, -43.0]];
  }
  if (zone === 'experience') {
    if (carZ < -126) {
      return carX > -21
        ? [[-18.5, -138.2], [-26, -135], [-26, -115], [0, -115], [0, -64], [0, -48], [-5.5, -43.0], [-11.5, -43.0]]
        : [[-26, -135], [-26, -115], [0, -115], [0, -64], [0, -48], [-5.5, -43.0], [-11.5, -43.0]];
    }
    if (carX < -12) {
      return [[-26, -115], [0, -115], [0, -64], [0, -48], [-5.5, -43.0], [-11.5, -43.0]];
    }
    if (carZ < -66) {
      return [[0, -64], [0, -48], [-5.5, -43.0], [-11.5, -43.0]];
    }
    return [[0, -48], [-5.5, -43.0], [-11.5, -43.0]];
  }
  if (zone === 'projects') {
    return [[-46.6, -12.2], [-43.0, -10.0]];
  }
  if (zone === 'skills') {
    if (carZ > 107) {
      if (carX < -88) {
        return [[-86.0, 113.8], [-62, 115], [-35.2, 115], [-35.2, 46.5], [-29.0, 43.0]];
      }
      if (carX < -64) {
        return [[-62, 115], [-35.2, 115], [-35.2, 46.5], [-29.0, 43.0]];
      }
      return [[-35.2, 115], [-35.2, 46.5], [-29.0, 43.0]];
    }
    if (carZ > 44) {
      if (carX >= -41) {
        return [[-35.2, 46.5], [-29.0, 43.0]];
      }
      return [[-62, 40], [-43, 40], [-40.6, 43]];
    }
    return [[-43, 40], [-40.6, 43]];
  }
  // 'contact'
  return [[3.8, 46.6], [6.5, 43.0]];
}

interface CityPortfolioViewportProps {
  portfolio: PortfolioData;
  externalNavRequest: { id: DistrictId; seq: number } | null;
  onSelectProject: (project: ProjectCaseStudy) => void;
  onOpenCustomize: () => void;
  onOpenResume: () => void;
  onActiveDistrictChange?: (id: DistrictId) => void;
  onCinematicModeChange?: (isFullscreenCinematic: boolean) => void;
}

export function CityPortfolioViewport({
  portfolio,
  externalNavRequest,
  onSelectProject,
  onOpenCustomize,
  onOpenResume,
  onActiveDistrictChange,
  onCinematicModeChange,
}: CityPortfolioViewportProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);

  const [phase, setPhase] = useState<CharacterPhase>('before_city');
  const [driveMode, setDriveMode] = useState<DriveMode>('autopilot');
  const [activeDistrict, setActiveDistrict] = useState<DistrictId | null>(null);
  const [targetDistrict, setTargetDistrict] = useState<DistrictId>('about');
  const [speedKmh, setSpeedKmh] = useState<number>(0);
  const [isDockOpen, setIsDockOpen] = useState<boolean>(true);
  const [voiceActive, setVoiceActive] = useState<boolean>(false);
  const [contextLost, setContextLost] = useState<boolean>(false);
  const [visitedDistricts, setVisitedDistricts] = useState<DistrictId[]>(['home']);
  const [timePhaseLabel, setTimePhaseLabel] = useState<string>('Golden Sunset');
  const [returningToLot, setReturningToLot] = useState<boolean>(false);
  const [parkedAtFinish, setParkedAtFinish] = useState<boolean>(false);
  const [ambientMuted, setAmbientMuted] = useState<boolean>(true);
  const [isMapOpen, setIsMapOpen] = useState<boolean>(false);

  // Mutable simulation refs accessed cleanly inside WebGL tick loop
  const phaseRef = useRef<CharacterPhase>('before_city');
  const driveModeRef = useRef<DriveMode>('autopilot');
  const targetDistrictRef = useRef<DistrictId>('about');
  const activeDistrictRef = useRef<DistrictId | null>(null);
  const keysRef = useRef<Record<string, boolean>>({});
  const boardingProgressRef = useRef<number>(0);
  const cinematicClockRef = useRef<number>(0);
  const enteringProgressRef = useRef<number>(0);
  const afterClockRef = useRef<number>(0);
  const audioRef = useRef<ProceduralCityAudio | null>(null);
  const userChoseMuteRef = useRef<boolean>(false);
  const carStateRef = useRef({
    x: 46.8,
    z: 20,
    heading: Math.PI, // Parked inside Home dedicated parking bay facing North
    speed: 0,
    steer: 0,
  });
  const manStateRef = useRef({
    x: 49.0,
    z: 20.6,
    heading: -Math.PI / 2.4,
    speed: 0,
  });
  const walkStartPosRef = useRef(new THREE.Vector3(49.0, 0.16, 20.6));
  const exitStartPosRef = useRef(new THREE.Vector3());
  const pendingPostBoardActionRef = useRef<'tour' | 'manual'>('tour');
  const lastArrivalDistrictRef = useRef<DistrictId | null>(null);
  const visitedSetRef = useRef<Set<DistrictId>>(new Set(['home']));
  const highestSectionIndexRef = useRef<number>(0);
  const isReturningHomeRef = useRef<boolean>(false);
  const parkedAtFinishRef = useRef<boolean>(false);
  const suppressParkModalRef = useRef<boolean>(false);
  const autoRoutePhaseRef = useRef<'main_loop' | 'entering_branch' | 'exiting_branch'>('main_loop');
  const autoWaypointsRef = useRef<[number, number][]>([]);
  const autoWaypointIdxRef = useRef<number>(0);
  const camYawOffsetRef = useRef<number>(0);
  const camPitchRef = useRef<number>(-0.19);
  const suppressNextClickRef = useRef<boolean>(false);

  const adjustCameraLook = (dYaw: number, dPitch: number) => {
    let nextYaw = camYawOffsetRef.current + dYaw;
    while (nextYaw > Math.PI) nextYaw -= Math.PI * 2;
    while (nextYaw < -Math.PI) nextYaw += Math.PI * 2;
    camYawOffsetRef.current = nextYaw;
    camPitchRef.current = THREE.MathUtils.clamp(camPitchRef.current + dPitch, -0.82, 1.25);
  };

  const resetCameraLook = () => {
    camYawOffsetRef.current = 0;
    camPitchRef.current = -0.19;
  };

  const toggleAmbientAudio = () => {
    const nextMuted = !ambientMuted;
    userChoseMuteRef.current = nextMuted;
    if (!audioRef.current) {
      audioRef.current = new ProceduralCityAudio();
    }
    audioRef.current.setMuted(nextMuted);
    setAmbientMuted(nextMuted);
  };

  const enableAudioOnEntryIfAllowed = () => {
    if (userChoseMuteRef.current) return;
    if (!audioRef.current) {
      audioRef.current = new ProceduralCityAudio();
    }
    audioRef.current.setMuted(false);
    setAmbientMuted(false);
  };

  const enterTheCity = () => {
    enableAudioOnEntryIfAllowed();
    enteringProgressRef.current = 0;
    phaseRef.current = 'entering_city';
    setPhase('entering_city');
  };

  const skipToCityIntro = () => {
    phaseRef.current = 'intro';
    setPhase('intro');
    setActiveDistrict(null);
    activeDistrictRef.current = null;
  };

  const startNightFinale = () => {
    setActiveDistrict(null);
    activeDistrictRef.current = null;
    setParkedAtFinish(false);
    parkedAtFinishRef.current = false;
    setIsMapOpen(false);
    isReturningHomeRef.current = false;
    setReturningToLot(false);
    carStateRef.current.speed = 0;
    afterClockRef.current = 0;
    phaseRef.current = 'after_city';
    setPhase('after_city');
  };

  const exploreAgainFromFinale = () => {
    setActiveDistrict(null);
    activeDistrictRef.current = null;
    setParkedAtFinish(false);
    parkedAtFinishRef.current = false;
    suppressParkModalRef.current = true;
    isReturningHomeRef.current = false;
    setReturningToLot(false);
    carStateRef.current.x = 46.8;
    carStateRef.current.z = 20;
    carStateRef.current.heading = Math.PI;
    carStateRef.current.speed = 0;
    carStateRef.current.steer = 0;
    manStateRef.current.x = 49.0;
    manStateRef.current.z = 20.6;
    manStateRef.current.heading = -Math.PI / 2.4;
    manStateRef.current.speed = 0;
    phaseRef.current = 'intro';
    setPhase('intro');
  };

  const syncAutopilotRouteForTarget = (destId: DistrictId | 'return') => {
    const car = carStateRef.current;
    const curZone = detectCarZone(car.x, car.z);
    if (curZone) {
      if (destId !== 'return' && destId === curZone) {
        autoRoutePhaseRef.current = 'entering_branch';
        autoWaypointsRef.current = getZoneInWaypoints(curZone, car.x, car.z);
        autoWaypointIdxRef.current = 0;
      } else {
        autoRoutePhaseRef.current = 'exiting_branch';
        autoWaypointsRef.current = getZoneOutWaypoints(curZone, car.x, car.z);
        autoWaypointIdxRef.current = 0;
      }
    } else {
      autoRoutePhaseRef.current = 'main_loop';
      autoWaypointsRef.current = [];
      autoWaypointIdxRef.current = 0;
    }
  };

  const markDistrictVisited = (id: DistrictId) => {
    const meta = DISTRICTS.find((d) => d.id === id);
    if (meta) {
      const idx = meta.order - 1;
      if (idx > highestSectionIndexRef.current) {
        highestSectionIndexRef.current = idx;
      }
    }
    if (!visitedSetRef.current.has(id)) {
      visitedSetRef.current.add(id);
      setVisitedDistricts(Array.from(visitedSetRef.current));
    }
  };

  useEffect(() => {
    phaseRef.current = phase;
  }, [phase]);

  useEffect(() => {
    driveModeRef.current = driveMode;
  }, [driveMode]);

  useEffect(() => {
    targetDistrictRef.current = targetDistrict;
  }, [targetDistrict]);

  // Keyboard bindings (WASD / Arrows + H to toggle HUD)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement
      ) {
        return;
      }
      keysRef.current[e.code] = true;
      if (e.code === 'PageUp' || e.code === 'PageDown') {
        e.preventDefault();
      }
      if (e.key.toLowerCase() === 'h') {
        setIsDockOpen((prev) => !prev);
      }
      if (e.code === 'KeyR' && !e.repeat) {
        resetCameraLook();
      }
      if (e.code === 'KeyF' && !e.repeat) {
        if (phaseRef.current === 'driving') {
          exitCarToFoot();
          return;
        }
        if (phaseRef.current === 'on_foot') {
          startBoardingSequence('manual');
          return;
        }
      }
      if (
        phaseRef.current === 'driving' &&
        (e.code === 'KeyW' ||
          e.code === 'KeyS' ||
          e.code === 'KeyA' ||
          e.code === 'KeyD' ||
          e.code === 'ArrowUp' ||
          e.code === 'ArrowDown' ||
          e.code === 'ArrowLeft' ||
          e.code === 'ArrowRight')
      ) {
        if (driveModeRef.current !== 'manual') {
          driveModeRef.current = 'manual';
          setDriveMode('manual');
        }
        if (isReturningHomeRef.current) {
          isReturningHomeRef.current = false;
          setReturningToLot(false);
        }
        if (parkedAtFinishRef.current) {
          parkedAtFinishRef.current = false;
          setParkedAtFinish(false);
        }
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      keysRef.current[e.code] = false;
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, []);

  const speakIntroduction = () => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    if (voiceActive) {
      setVoiceActive(false);
      return;
    }
    const utterance = new SpeechSynthesisUtterance(
      `Hey! I'm ${portfolio.name}, a Computer Science Engineering graduate, passionate Software Developer, Full Stack Java Developer, and DevOps Enthusiast. Buckle up and explore every district of my digital world!`
    );
    const voices = window.speechSynthesis.getVoices();
    const enVoice = voices.find((v) => v.lang.startsWith('en'));
    if (enVoice) utterance.voice = enVoice;
    utterance.rate = 1.0;
    utterance.pitch = 0.98;
    utterance.onend = () => setVoiceActive(false);
    utterance.onerror = () => setVoiceActive(false);
    setVoiceActive(true);
    window.speechSynthesis.speak(utterance);
    window.speechSynthesis.resume();
  };

  const playIgnitionSound = () => {
    enableAudioOnEntryIfAllowed();
    audioRef.current?.playIgnition();
  };

  const exitCarToFoot = () => {
    if (phaseRef.current !== 'driving') return;
    const car = carStateRef.current;
    car.speed = 0;
    car.steer = 0;
    isReturningHomeRef.current = false;
    setReturningToLot(false);

    // Step out cleanly beside the driver's side door of the parked car
    const doorX = car.x + Math.cos(car.heading) * 1.65;
    const doorZ = car.z - Math.sin(car.heading) * 1.65;
    exitStartPosRef.current.set(
      car.x + Math.cos(car.heading) * 0.4,
      getDrivableRoadElevation(car.x, car.z) + 0.16,
      car.z - Math.sin(car.heading) * 0.4
    );
    manStateRef.current.x = THREE.MathUtils.clamp(doorX, -106, 85);
    manStateRef.current.z = THREE.MathUtils.clamp(doorZ, -136, 116);
    manStateRef.current.heading = car.heading + Math.PI / 2;
    manStateRef.current.speed = 0;

    boardingProgressRef.current = 0;
    phaseRef.current = 'exiting_car';
    setPhase('exiting_car');
    setSpeedKmh(0);
  };

  const startBoardingSequence = (mode: 'tour' | 'manual', destinationId?: DistrictId) => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      setVoiceActive(false);
    }
    playIgnitionSound();
    pendingPostBoardActionRef.current = mode;
    if (destinationId) {
      setTargetDistrict(destinationId);
      targetDistrictRef.current = destinationId;
    }
    if (
      phaseRef.current === 'before_city' ||
      phaseRef.current === 'entering_city' ||
      phaseRef.current === 'after_city' ||
      phaseRef.current === 'intro' ||
      phaseRef.current === 'on_foot'
    ) {
      enableAudioOnEntryIfAllowed();
      if (phaseRef.current === 'on_foot') {
        walkStartPosRef.current.set(
          manStateRef.current.x,
          getWalkSurfaceY(manStateRef.current.x, manStateRef.current.z),
          manStateRef.current.z
        );
      } else {
        walkStartPosRef.current.set(49.0, 0.16, 20.6);
      }
      boardingProgressRef.current = 0;
      phaseRef.current = 'walking_to_car';
      setPhase('walking_to_car');
    } else if (phaseRef.current === 'driving') {
      setDriveMode(mode === 'manual' ? 'manual' : 'autopilot');
      driveModeRef.current = mode === 'manual' ? 'manual' : 'autopilot';
    }
  };

  const driveToDistrict = (id: DistrictId) => {
    enableAudioOnEntryIfAllowed();
    isReturningHomeRef.current = false;
    setReturningToLot(false);
    parkedAtFinishRef.current = false;
    setParkedAtFinish(false);
    setActiveDistrict(null);
    activeDistrictRef.current = null;
    lastArrivalDistrictRef.current = null;
    setTargetDistrict(id);
    targetDistrictRef.current = id;
    setDriveMode('autopilot');
    driveModeRef.current = 'autopilot';
    syncAutopilotRouteForTarget(id);

    if (
      phaseRef.current === 'before_city' ||
      phaseRef.current === 'entering_city' ||
      phaseRef.current === 'after_city' ||
      phaseRef.current === 'intro' ||
      phaseRef.current === 'on_foot'
    ) {
      startBoardingSequence('tour', id);
    }
  };

  const driveToReturnParking = () => {
    setActiveDistrict(null);
    activeDistrictRef.current = null;
    lastArrivalDistrictRef.current = null;
    suppressParkModalRef.current = false;
    parkedAtFinishRef.current = false;
    setParkedAtFinish(false);
    isReturningHomeRef.current = true;
    setReturningToLot(true);
    setDriveMode('autopilot');
    driveModeRef.current = 'autopilot';
    syncAutopilotRouteForTarget('return');

    if (phaseRef.current === 'intro' || phaseRef.current === 'on_foot') {
      startBoardingSequence('tour', 'home');
    }
  };

  const handleDriveNext = () => {
    const currentId = activeDistrict ?? targetDistrict;
    if (currentId === 'contact') {
      driveToReturnParking();
      return;
    }
    const currentIdx = DISTRICTS.findIndex((d) => d.id === currentId);
    const nextDistrict = DISTRICTS[(currentIdx + 1) % DISTRICTS.length];
    driveToDistrict(nextDistrict.id);
  };

  useEffect(() => {
    if (!externalNavRequest) return;
    driveToDistrict(externalNavRequest.id);
  }, [externalNavRequest]);

  useEffect(() => {
    if (!onCinematicModeChange) return;
    onCinematicModeChange(
      phase === 'before_city' || phase === 'entering_city' || phase === 'after_city'
    );
  }, [phase, onCinematicModeChange]);

  useEffect(() => {
    if (!onActiveDistrictChange) return;
    if (
      phase === 'before_city' ||
      phase === 'entering_city' ||
      phase === 'intro' ||
      returningToLot ||
      parkedAtFinish
    ) {
      onActiveDistrictChange('home');
      return;
    }
    if (activeDistrict) {
      onActiveDistrictChange(activeDistrict);
      return;
    }
    if (phase === 'driving' && driveMode === 'autopilot') {
      onActiveDistrictChange(targetDistrict);
    }
  }, [
    activeDistrict,
    driveMode,
    onActiveDistrictChange,
    parkedAtFinish,
    phase,
    returningToLot,
    targetDistrict,
  ]);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;

    const isSoftwareGl = detectSoftwareWebGL();
    const width = mount.clientWidth || window.innerWidth;
    const height = mount.clientHeight || window.innerHeight;

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.style.touchAction = 'none';
    renderer.domElement.style.cursor = 'grab';
    mount.appendChild(renderer.domElement);

    const onLost = (e: Event) => {
      e.preventDefault();
      setContextLost(true);
    };
    const onRestored = () => setContextLost(false);
    renderer.domElement.addEventListener('webglcontextlost', onLost);
    renderer.domElement.addEventListener('webglcontextrestored', onRestored);

    const scene = new THREE.Scene();
    // Begins in Crisp Coastal Morning (transitions smoothly to Midday -> Golden Sunset -> Neon Night by last section)
    scene.background = new THREE.Color(0x9ecdfb);
    scene.fog = new THREE.FogExp2(0x9ecdfb, 0.0028);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmrem.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    roomEnv.dispose();
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(50, width / height, 0.1, 720);
    camera.position.set(106, 40, 74);
    const camCurrentLook = new THREE.Vector3(6, 5, -4);

    // Dynamic Morning Key + Hemisphere + Rim Light (interpolates across timeOfDay in tick)
    const hemi = new THREE.HemisphereLight(0xe0f2fe, 0x334155, 1.25);
    scene.add(hemi);

    const sunLight = new THREE.DirectionalLight(0xfff4d6, 2.75);
    sunLight.position.set(78, 38, -28);
    sunLight.castShadow = !isSoftwareGl;
    sunLight.shadow.mapSize.width = 2048;
    sunLight.shadow.mapSize.height = 2048;
    sunLight.shadow.camera.near = 5;
    sunLight.shadow.camera.far = 230;
    sunLight.shadow.camera.left = -68;
    sunLight.shadow.camera.right = 68;
    sunLight.shadow.camera.top = 68;
    sunLight.shadow.camera.bottom = -68;
    sunLight.shadow.bias = -0.0004;
    sunLight.shadow.normalBias = 0.02;
    scene.add(sunLight);
    scene.add(sunLight.target);

    const rimLight = new THREE.DirectionalLight(0xbae6fd, 0.55);
    rimLight.position.set(-56, 26, 40);
    scene.add(rimLight);

    const textures = createCityTextures(renderer.capabilities.getMaxAnisotropy());
    const cityWorld = buildCityWorld(textures);
    scene.add(cityWorld.group);

    // Pre-allocated dynamic obstacle slots (2 bumper circles per traffic car + 1 per 2-wheeler; Zero GC in tick)
    const dynamicObstacles: DynamicObstacle[] = Array.from(
      { length: cityWorld.trafficCars.length * 2 + cityWorld.twoWheelers.length },
      () => ({ x: 0, z: 0, r: 1.05 })
    );

    // 3D Animated Section Name Monument (rises & spins in 3D whenever arriving at a district)
    const arrival3D = buildSectionArrival3D(renderer.capabilities.getMaxAnisotropy());
    scene.add(arrival3D.group);
    arrival3D.trigger('home');
    lastArrivalDistrictRef.current = 'home';

    // Sports Car parked cleanly inside Home Penthouse Parking Bay
    const carRig = buildSportsCarGroup(textures);
    carRig.group.position.set(carStateRef.current.x, 0, carStateRef.current.z);
    carRig.group.rotation.y = carStateRef.current.heading;
    scene.add(carRig.group);

    // Protagonist Man standing on Home Penthouse apron beside his parked car
    const manRig = buildCharacterGroup(textures);
    const standPos = new THREE.Vector3(49.0, 0.16, 20.6);
    const carDoorWorldPos = new THREE.Vector3(45.2, 0.04, 20.0);
    manRig.group.position.copy(standPos);
    manRig.group.rotation.y = -Math.PI / 2.4;
    scene.add(manRig.group);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Pointer drag camera look (vertical sky/ground pitch + horizontal 360 orbit)
    let isDraggingLook = false;
    let dragPointerId = -1;
    let dragStartX = 0;
    let dragStartY = 0;
    let dragLastX = 0;
    let dragLastY = 0;

    const onPointerDown = (e: PointerEvent) => {
      if (e.button !== 0 && e.pointerType === 'mouse') return;
      isDraggingLook = true;
      dragPointerId = e.pointerId;
      dragStartX = e.clientX;
      dragStartY = e.clientY;
      dragLastX = e.clientX;
      dragLastY = e.clientY;
      suppressNextClickRef.current = false;
      renderer.domElement.style.cursor = 'grabbing';
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!isDraggingLook || e.pointerId !== dragPointerId) return;
      const dx = e.clientX - dragLastX;
      const dy = e.clientY - dragLastY;
      dragLastX = e.clientX;
      dragLastY = e.clientY;
      if (Math.hypot(e.clientX - dragStartX, e.clientY - dragStartY) > 6) {
        suppressNextClickRef.current = true;
      }
      // Dragging up/down tilts smoothly from ground (-0.82 rad) high into the sky (+1.25 rad)
      adjustCameraLook(-dx * 0.0058, -dy * 0.0052);
    };

    const onPointerUp = (e: PointerEvent) => {
      if (e.pointerId !== dragPointerId) return;
      isDraggingLook = false;
      dragPointerId = -1;
      renderer.domElement.style.cursor = 'grab';
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerUp);

    // Raycast click on 3D buildings to drive directly to that district
    const raycaster = new THREE.Raycaster();
    raycaster.layers.set(1);
    const onCanvasClick = (e: MouseEvent) => {
      if (suppressNextClickRef.current) {
        suppressNextClickRef.current = false;
        return;
      }
      const rect = renderer.domElement.getBoundingClientRect();
      _rayMouse.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      _rayMouse.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(_rayMouse, camera);
      const hits = raycaster.intersectObjects(cityWorld.districtHitBoxes, false);
      if (hits.length > 0) {
        const dId = hits[0].object.userData.districtId as DistrictId | undefined;
        if (dId) {
          driveToDistrict(dId);
        }
      }
    };
    renderer.domElement.addEventListener('click', onCanvasClick);

    const onResize = () => {
      if (!mount) return;
      const w = mount.clientWidth || window.innerWidth;
      const h = mount.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    const clock = new THREE.Clock();
    let frameId = 0;
    let disposed = false;
    let hudSpeedTimer = 0;
    let currentTimeOfDay = 0.56;
    let lastTimeLabel = 'Golden Sunset';

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    function tick() {
      if (disposed) return;
      const dt = Math.min(clock.getDelta(), 0.08);
      const elapsed = clock.getElapsedTime();

      // Periodic 24-hour Day-Night Loop:
      // before_city = 0.56 Golden Sunset | entering_city = 0.56 -> 1.00 Morning | after_city = 0.80 Vice Night
      const actorX =
        phaseRef.current === 'on_foot' ? manStateRef.current.x : carStateRef.current.x;
      const actorZ =
        phaseRef.current === 'on_foot' ? manStateRef.current.z : carStateRef.current.z;
      const targetTimeOfDay =
        phaseRef.current === 'before_city'
          ? 0.56
          : phaseRef.current === 'entering_city'
          ? (0.56 + THREE.MathUtils.smoothstep(enteringProgressRef.current, 0.15, 0.95) * 0.44) % 1
          : phaseRef.current === 'after_city'
          ? 0.8
          : phaseRef.current === 'intro'
          ? 0
          : getRouteDayNightProgress(actorX, actorZ);
      let phaseDiff = targetTimeOfDay - currentTimeOfDay;
      if (phaseDiff > 0.5) phaseDiff -= 1;
      if (phaseDiff < -0.5) phaseDiff += 1;
      const todAlpha = 1 - Math.exp(-1.6 * dt);
      currentTimeOfDay = (currentTimeOfDay + phaseDiff * todAlpha + 1) % 1;

      // Update Sky Dome, Sun/Moon Position, Fog, 3-Point Lighting, Ocean & Night Emissives (Zero GC)
      samplePeriodicColor(currentTimeOfDay, _cBg0, _cBg1, _cBg2, _cBg3, _cBg4, _todBgColor);
      (scene.background as THREE.Color).copy(_todBgColor);
      if (scene.fog instanceof THREE.FogExp2) {
        scene.fog.color.copy(_todBgColor);
        scene.fog.density = samplePeriodicScalar(
          currentTimeOfDay,
          0.0028,
          0.0024,
          0.0042,
          0.0048,
          0.0034
        );
      }
      samplePeriodicColor(
        currentTimeOfDay,
        _cHemiSky0,
        _cHemiSky1,
        _cHemiSky2,
        _cHemiSky3,
        _cHemiSky4,
        _todHemiSky
      );
      samplePeriodicColor(
        currentTimeOfDay,
        _cHemiGnd0,
        _cHemiGnd1,
        _cHemiGnd2,
        _cHemiGnd3,
        _cHemiGnd4,
        _todHemiGnd
      );
      hemi.color.copy(_todHemiSky);
      hemi.groundColor.copy(_todHemiGnd);
      hemi.intensity = samplePeriodicScalar(currentTimeOfDay, 1.25, 1.35, 0.9, 0.64, 1.0);

      samplePeriodicVec3(currentTimeOfDay, _sunPos0, _sunPos1, _sunPos2, _sunPos3, _sunPos4, _todSunDir);
      const snapX = Math.round(actorX * 2) * 0.5;
      const snapZ = Math.round(actorZ * 2) * 0.5;
      sunLight.target.position.set(snapX, 0, snapZ);
      sunLight.target.updateMatrixWorld();
      sunLight.position.set(snapX + _todSunDir.x, _todSunDir.y, snapZ + _todSunDir.z);
      samplePeriodicColor(currentTimeOfDay, _cSun0, _cSun1, _cSun2, _cSun3, _cSun4, _todSunColor);
      sunLight.color.copy(_todSunColor);
      sunLight.intensity = samplePeriodicScalar(currentTimeOfDay, 2.75, 2.95, 2.25, 1.05, 1.9);

      samplePeriodicColor(currentTimeOfDay, _cRim0, _cRim1, _cRim2, _cRim3, _cRim4, _todRimColor);
      rimLight.color.copy(_todRimColor);
      rimLight.intensity = samplePeriodicScalar(currentTimeOfDay, 0.58, 0.52, 1.12, 1.38, 0.92);

      renderer.toneMappingExposure = samplePeriodicScalar(
        currentTimeOfDay,
        1.05,
        1.02,
        1.14,
        1.24,
        1.08
      );

      cityWorld.skyMat.uniforms.uTimeOfDay.value = currentTimeOfDay;
      cityWorld.skyMat.uniforms.uSunDir.value.copy(_todSunDir).normalize();
      if (cityWorld.skyMat.uniforms.uElapsed) {
        cityWorld.skyMat.uniforms.uElapsed.value = elapsed;
      }

      samplePeriodicColor(
        currentTimeOfDay,
        _cWater0,
        _cWater1,
        _cWater2,
        _cWater3,
        _cWater4,
        _todWaterColor
      );
      cityWorld.waterMat.color.copy(_todWaterColor);

      const nightLampFactor = sampleNightIntensity(currentTimeOfDay);
      cityWorld.streetBulbMat.emissiveIntensity = 0.15 + nightLampFactor * 2.5;
      cityWorld.bollardLampMat.emissiveIntensity = 0.15 + nightLampFactor * 2.1;
      for (let m = 0; m < cityWorld.skyscraperWindowMats.length; m += 1) {
        cityWorld.skyscraperWindowMats[m].emissiveIntensity = 0.14 + nightLampFactor * 1.25;
      }

      // Car Headlights turn on smoothly from Sunset -> Night and dim back at Dawn
      const headlightFade = nightLampFactor;
      carRig.headlightMat.emissiveIntensity = 0.6 + headlightFade * 2.4;
      carRig.headlightBeamMat.opacity = headlightFade * 0.14;
      carRig.frontSpotLight.intensity = headlightFade * 16.0;

      // Return Parking Lot Beacon (unlocks vividly once Contact Me or all 7 sections are reached)
      const parkingUnlockedNow =
        visitedSetRef.current.size >= DISTRICTS.length ||
        visitedSetRef.current.has('contact') ||
        isReturningHomeRef.current;
      cityWorld.returnParkingBeacon.visible = parkingUnlockedNow;
      if (parkingUnlockedNow) {
        cityWorld.returnParkingBeacon.position.y = 3.1 + Math.sin(elapsed * 2.8) * 0.25;
        cityWorld.returnParkingBeacon.rotation.y = elapsed * 1.6;
        (cityWorld.returnParkingRing.material as THREE.MeshBasicMaterial).opacity =
          0.72 + Math.sin(elapsed * 4.2) * 0.22;
        cityWorld.returnParkingSignMat.emissiveIntensity = 1.45;
      } else {
        (cityWorld.returnParkingRing.material as THREE.MeshBasicMaterial).opacity = 0.24;
        cityWorld.returnParkingSignMat.emissiveIntensity = 0.18;
      }

      // Realistic ocean ripple normal map drift + beach shoreline surf + mountain waterfall cascade
      textures.waterNormal.offset.x = (elapsed * 0.015) % 1;
      textures.waterNormal.offset.y = (elapsed * 0.025) % 1;
      textures.waterfallTex.offset.y = (elapsed * 0.9) % 1;
      cityWorld.foamMesh.position.x = 87.2 + Math.sin(elapsed * 1.1) * 0.55;

      cityWorld.updateWaterfalls(elapsed, nightLampFactor);

      // Animate sailboats gently bobbing offshore
      for (let b = 0; b < cityWorld.boats.length; b += 1) {
        const boat = cityWorld.boats[b];
        boat.group.position.z =
          boat.baseZ + Math.sin(elapsed * boat.driftSpeed + boat.phase) * boat.driftAmp;
        boat.group.rotation.z = Math.sin(elapsed * 1.4 + boat.phase) * 0.04;
        boat.group.rotation.x = Math.cos(elapsed * 1.1 + boat.phase) * 0.025;
      }

      // Animate pedestrians walking along sidewalks, beach, pier, and street market
      for (let pIdx = 0; pIdx < cityWorld.pedestrians.length; pIdx += 1) {
        const ped = cityWorld.pedestrians[pIdx];
        if (!ped.isWalking) {
          ped.rightArm.rotation.x = Math.sin(elapsed * 1.8 + ped.phaseOffset) * 0.12;
          continue;
        }
        ped.progress = (ped.progress + ped.speed * dt) % 2;
        const forward = ped.progress <= 1;
        const u = forward ? ped.progress : 2 - ped.progress;
        const px = ped.startX + (ped.endX - ped.startX) * u;
        const pz = ped.startZ + (ped.endZ - ped.startZ) * u;
        ped.group.position.set(px, ped.yBase, pz);

        const dx = forward ? ped.endX - ped.startX : ped.startX - ped.endX;
        const dz = forward ? ped.endZ - ped.startZ : ped.startZ - ped.endZ;
        ped.group.rotation.y = Math.atan2(dx, dz);

        const stride = Math.sin(elapsed * 6.5 + ped.phaseOffset) * 0.45;
        ped.leftLeg.rotation.x = stride;
        ped.rightLeg.rotation.x = -stride;
        ped.leftArm.rotation.x = -stride * 0.7;
        ped.rightArm.rotation.x = stride * 0.7;
      }

      // Animate 3v3 basketball, 11-player cricket match, 6v6 football match, 11-player baseball match, & city landmarks
      cityWorld.updateBasketball(elapsed);
      cityWorld.updateCricket(elapsed);
      cityWorld.updateFootball(elapsed);
      cityWorld.updateBaseball(elapsed);
      cityWorld.updateFillers(elapsed, nightLampFactor);
      cityWorld.updateGardenAndBins(elapsed, nightLampFactor);
      cityWorld.updateMegaTower(elapsed, nightLampFactor);
      cityWorld.updatePortAndWaterPark(elapsed, nightLampFactor);

      // Diverse 4-Lane Boulevard Traffic Cars (same-dir CW fast lane + opposing CCW lanes; yield to vehicles ahead & player)
      const trafficCount = cityWorld.trafficCars.length;
      const pCar = carStateRef.current;
      const playerPresent = phaseRef.current !== 'intro';
      for (let i = 0; i < trafficCount; i += 1) {
        const tc = cityWorld.trafficCars[i];
        const laneHalf = tc.laneHalf;
        const laneSpan = laneHalf * 2;
        const lanePerimeter = laneSpan * 4;

        // Yield cleanly if player car sits ahead on this traffic vehicle's path
        let blocked = false;
        let followSpeedFactor = 1.0;
        if (playerPresent && elapsed > 0.2) {
          const cx = tc.group.position.x;
          const cz = tc.group.position.z;
          const ch = tc.group.rotation.y;
          const dxP = pCar.x - cx;
          const dzP = pCar.z - cz;
          const fX = Math.sin(ch);
          const fZ = Math.cos(ch);
          const along = dxP * fX + dzP * fZ;
          const lateral = Math.abs(dxP * fZ - dzP * fX);
          if (along > 0.2 && along < 9.0 && lateral < 2.8) {
            blocked = true;
          }
        }

        // Maintain safe bumper-to-bumper headway behind all other traffic cars & looping 2-wheelers in the same lane
        if (!blocked) {
          for (let k = 0; k < trafficCount; k += 1) {
            if (k === i) continue;
            const other = cityWorld.trafficCars[k];
            if (other.direction === tc.direction && Math.abs(other.laneHalf - laneHalf) < 0.8) {
              const gapMeters =
                (((other.loopProgress - tc.loopProgress) % 1 + 1) % 1) * lanePerimeter;
              if (gapMeters > 0.01 && gapMeters < 8.8) {
                blocked = true;
                break;
              }
              if (gapMeters >= 8.8 && gapMeters < 13.0) {
                followSpeedFactor = Math.min(followSpeedFactor, other.speed / tc.speed);
              }
            }
          }
        }
        if (!blocked) {
          for (let wIdx = 0; wIdx < cityWorld.twoWheelers.length; wIdx += 1) {
            const twOther = cityWorld.twoWheelers[wIdx];
            if (
              twOther.mode === 'loop' &&
              twOther.direction === tc.direction &&
              twOther.laneHalf !== undefined &&
              Math.abs(twOther.laneHalf - laneHalf) < 0.8
            ) {
              const gapMeters =
                (((twOther.loopProgress - tc.loopProgress) % 1 + 1) % 1) * lanePerimeter;
              if (gapMeters > 0.01 && gapMeters < 7.2) {
                blocked = true;
                break;
              }
              if (gapMeters >= 7.2 && gapMeters < 10.5) {
                followSpeedFactor = Math.min(followSpeedFactor, twOther.speed / tc.speed);
              }
            }
          }
        }

        if (!blocked) {
          tc.loopProgress = (tc.loopProgress + tc.speed * followSpeedFactor * dt) % 1;
        }
        const p = tc.loopProgress * 4;
        const edge = Math.floor(p);
        const f = p - edge;
        let tx = 0;
        let tz = 0;
        let th = 0;
        if (tc.direction === 1) {
          // Outer right-hand traffic loop (East Northbound -> North Westbound -> West Southbound -> South Eastbound)
          if (edge === 0) {
            tx = laneHalf;
            tz = laneHalf - f * laneSpan;
            th = Math.PI;
          } else if (edge === 1) {
            tx = laneHalf - f * laneSpan;
            tz = -laneHalf;
            th = -Math.PI / 2;
          } else if (edge === 2) {
            tx = -laneHalf;
            tz = -laneHalf + f * laneSpan;
            th = 0;
          } else {
            tx = -laneHalf + f * laneSpan;
            tz = laneHalf;
            th = Math.PI / 2;
          }
        } else {
          // Inner opposing lanes (East Southbound -> South Westbound -> West Northbound -> North Eastbound)
          if (edge === 0) {
            tx = laneHalf;
            tz = -laneHalf + f * laneSpan;
            th = 0;
          } else if (edge === 1) {
            tx = laneHalf - f * laneSpan;
            tz = laneHalf;
            th = -Math.PI / 2;
          } else if (edge === 2) {
            tx = -laneHalf;
            tz = laneHalf - f * laneSpan;
            th = Math.PI;
          } else {
            tx = -laneHalf + f * laneSpan;
            tz = -laneHalf;
            th = Math.PI / 2;
          }
        }
        tc.group.position.set(tx, 0.02, tz);
        tc.group.rotation.y = th;
        const wheelSpin = blocked ? 0 : tc.speed * followSpeedFactor * laneSpan * 4 * dt * 2.6;
        for (let w = 0; w < tc.wheels.length; w += 1) {
          tc.wheels[w].rotation.x += wheelSpin;
        }
        const tcSin = Math.sin(th);
        const tcCos = Math.cos(th);
        const frontObs = dynamicObstacles[i * 2];
        frontObs.x = tx + tcSin * 1.15;
        frontObs.z = tz + tcCos * 1.15;
        frontObs.r = 1.05;
        const rearObs = dynamicObstacles[i * 2 + 1];
        rearObs.x = tx - tcSin * 1.15;
        rearObs.z = tz - tcCos * 1.15;
        rearObs.r = 1.05;
      }

      // Animate Bicycles, Sportbikes, & Coastal Scooters (looping lanes + patrolling paths; yield to vehicles & player)
      for (let j = 0; j < cityWorld.twoWheelers.length; j += 1) {
        const tw = cityWorld.twoWheelers[j];
        let bx = 0;
        let bz = 0;
        let bh = 0;
        let wheelSpin = 0;

        let blockedByPlayer = false;
        let twSpeedFactor = 1.0;
        if (playerPresent && elapsed > 0.2) {
          const cx = tw.group.position.x;
          const cz = tw.group.position.z;
          const ch = tw.group.rotation.y;
          const dxP = pCar.x - cx;
          const dzP = pCar.z - cz;
          const fX = Math.sin(ch);
          const fZ = Math.cos(ch);
          const along = dxP * fX + dzP * fZ;
          const lateral = Math.abs(dxP * fZ - dzP * fX);
          if (along > 0.25 && along < 6.8 && lateral < 2.4) {
            blockedByPlayer = true;
          }
        }

        if (tw.mode === 'loop' && tw.laneHalf !== undefined && tw.direction !== undefined) {
          const laneHalf = tw.laneHalf;
          const laneSpan = laneHalf * 2;
          const lanePerimeter = laneSpan * 4;
          if (!blockedByPlayer) {
            for (let k = 0; k < trafficCount; k += 1) {
              const other = cityWorld.trafficCars[k];
              if (other.direction === tw.direction && Math.abs(other.laneHalf - laneHalf) < 0.8) {
                const gapMeters =
                  (((other.loopProgress - tw.loopProgress) % 1 + 1) % 1) * lanePerimeter;
                if (gapMeters > 0.01 && gapMeters < 7.2) {
                  blockedByPlayer = true;
                  break;
                }
                if (gapMeters >= 7.2 && gapMeters < 10.5) {
                  twSpeedFactor = Math.min(twSpeedFactor, other.speed / tw.speed);
                }
              }
            }
          }
          if (!blockedByPlayer) {
            for (let m = 0; m < cityWorld.twoWheelers.length; m += 1) {
              if (m === j) continue;
              const twOther = cityWorld.twoWheelers[m];
              if (
                twOther.mode === 'loop' &&
                twOther.direction === tw.direction &&
                twOther.laneHalf !== undefined &&
                Math.abs(twOther.laneHalf - laneHalf) < 0.8
              ) {
                const gapMeters =
                  (((twOther.loopProgress - tw.loopProgress) % 1 + 1) % 1) * lanePerimeter;
                if (gapMeters > 0.01 && gapMeters < 5.4) {
                  blockedByPlayer = true;
                  break;
                }
              }
            }
          }
          if (!blockedByPlayer) {
            tw.loopProgress = (tw.loopProgress + tw.speed * twSpeedFactor * dt) % 1;
          }
          const p = tw.loopProgress * 4;
          const edge = Math.floor(p);
          const f = p - edge;
          if (tw.direction === 1) {
            if (edge === 0) {
              bx = laneHalf;
              bz = laneHalf - f * laneSpan;
              bh = Math.PI;
            } else if (edge === 1) {
              bx = laneHalf - f * laneSpan;
              bz = -laneHalf;
              bh = -Math.PI / 2;
            } else if (edge === 2) {
              bx = -laneHalf;
              bz = -laneHalf + f * laneSpan;
              bh = 0;
            } else {
              bx = -laneHalf + f * laneSpan;
              bz = laneHalf;
              bh = Math.PI / 2;
            }
          } else if (edge === 0) {
            bx = laneHalf;
            bz = -laneHalf + f * laneSpan;
            bh = 0;
          } else if (edge === 1) {
            bx = laneHalf - f * laneSpan;
            bz = laneHalf;
            bh = -Math.PI / 2;
          } else if (edge === 2) {
            bx = -laneHalf;
            bz = laneHalf - f * laneSpan;
            bh = Math.PI;
          } else {
            bx = -laneHalf + f * laneSpan;
            bz = -laneHalf;
            bh = Math.PI / 2;
          }
          wheelSpin = blockedByPlayer ? 0 : tw.speed * laneSpan * 4 * dt * 3.4;
        } else {
          const sx = tw.startX ?? 0;
          const sz = tw.startZ ?? 0;
          const ex = tw.endX ?? 0;
          const ez = tw.endZ ?? 0;
          if (!blockedByPlayer) {
            tw.loopProgress = (tw.loopProgress + tw.speed * dt) % 2;
          }
          const forward = tw.loopProgress <= 1;
          const u = forward ? tw.loopProgress : 2 - tw.loopProgress;
          bx = sx + (ex - sx) * u;
          bz = sz + (ez - sz) * u;
          const dx = forward ? ex - sx : sx - ex;
          const dz = forward ? ez - sz : sz - ez;
          bh = Math.atan2(dx, dz);
          wheelSpin = blockedByPlayer ? 0 : Math.hypot(ex - sx, ez - sz) * tw.speed * dt * 3.2;
        }

        tw.group.position.set(bx, tw.yBase, bz);
        tw.group.rotation.y = bh;
        for (let w = 0; w < tw.wheels.length; w += 1) {
          tw.wheels[w].rotation.x += wheelSpin;
        }
        if (tw.leftLeg && tw.rightLeg) {
          const pedal = blockedByPlayer ? 0 : Math.sin(elapsed * 8.5 + j * 1.4) * 0.42;
          tw.leftLeg.rotation.x = -0.35 + pedal;
          tw.rightLeg.rotation.x = -0.35 - pedal;
        }

        const obs = dynamicObstacles[trafficCount * 2 + j];
        obs.x = bx;
        obs.z = bz;
        obs.r = tw.kind === 'bicycle' ? 0.65 : 0.85;
      }

      // Pulse parking rings gently, animate active 3D Landmark Building Box, & update 3D Section Name
      cityWorld.parkingPads.forEach((pad, id) => {
        const isTarget = targetDistrictRef.current === id;
        const s = isTarget ? 1.08 + Math.sin(elapsed * 4) * 0.08 : 1.0;
        pad.scale.set(s, s, 1);
      });

      const arrivedId = lastArrivalDistrictRef.current;
      const arrT = arrival3D.getArrivalElapsed();
      cityWorld.landmarkGroups.forEach((bGroup, id) => {
        const accentMat = cityWorld.landmarkAccentMats.get(id);
        const baseMeta = DISTRICTS.find((d) => d.id === id);
        const baseRotY = baseMeta ? baseMeta.buildingRotY : 0;

        if (id === arrivedId && arrival3D.isActive()) {
          const popT = Math.min(1, arrT / 0.85);
          const wave = Math.sin(popT * Math.PI);
          if (id === 'home') {
            // 01. Home: Penthouse upward architectural stretch & float
            bGroup.scale.set(1 + wave * 0.05, 1 + wave * 0.18 + Math.sin(elapsed * 2.2) * 0.015, 1 + wave * 0.05);
            bGroup.rotation.set(0, baseRotY, 0);
          } else if (id === 'about') {
            // 02. About Me: Studio sway twist around base
            bGroup.scale.set(1 + wave * 0.07, 1 + wave * 0.07, 1 + wave * 0.07);
            bGroup.rotation.set(0, baseRotY + Math.sin(popT * Math.PI * 2) * 0.08, 0);
          } else if (id === 'education') {
            // 03. Education: Campus spire vertical rise
            bGroup.scale.set(1 - wave * 0.04, 1 + wave * 0.22, 1 - wave * 0.04);
            bGroup.rotation.set(0, baseRotY, 0);
          } else if (id === 'experience') {
            // 04. Experience: Kinetic lean forward & snap back
            bGroup.scale.set(1 + wave * 0.08, 1 + wave * 0.1, 1 + wave * 0.08);
            bGroup.rotation.set(wave * 0.06, baseRotY, 0);
          } else if (id === 'projects') {
            // 05. Projects: Wide blueprint expand pop
            bGroup.scale.set(1 + wave * 0.14, 1 + wave * 0.08, 1 + wave * 0.14);
            bGroup.rotation.set(0, baseRotY + Math.sin(elapsed * 1.5) * 0.03, 0);
          } else if (id === 'skills') {
            // 06. Skills: Double cybernetic pulse expansion
            const dbl = Math.abs(Math.sin(popT * Math.PI * 2)) * 0.12;
            bGroup.scale.set(1 + dbl, 1 + dbl * 1.3, 1 + dbl);
            bGroup.rotation.set(0, baseRotY, 0);
          } else {
            // 07. Contact: Coastal beacon rhythmic lift
            bGroup.scale.set(1 + wave * 0.06, 1 + wave * 0.16 + Math.sin(elapsed * 3) * 0.02, 1 + wave * 0.06);
            bGroup.rotation.set(0, baseRotY + Math.sin(elapsed * 1.8) * 0.025, 0);
          }
          if (accentMat) {
            accentMat.emissiveIntensity = 1.45 + Math.sin(elapsed * 4) * 0.45 + wave * 4;
          }
        } else {
          bGroup.scale.set(1, 1, 1);
          bGroup.rotation.set(0, baseRotY, 0);
          if (accentMat) {
            accentMat.emissiveIntensity = 0.85;
          }
        }
      });

      arrival3D.update(dt, elapsed);

      const currentPhase = phaseRef.current;

      // Update speed-reactive procedural ambient soundscape
      if (audioRef.current) {
        const isDrv = currentPhase === 'driving';
        const curSpdKmh = isDrv ? Math.round(Math.abs(carStateRef.current.speed) * 6.4) : 0;
        audioRef.current.updateTelemetry(curSpdKmh, nightLampFactor, isDrv);
      }

      // Continuous Keyboard Look Controls (I / PageUp = Sky Up, K / PageDown = Ground Down, J / L = Orbit)
      const lookKeys = keysRef.current;
      const keyPitch =
        (lookKeys['KeyI'] || lookKeys['PageUp'] ? 1 : 0) -
        (lookKeys['KeyK'] || lookKeys['PageDown'] ? 1 : 0);
      const keyYaw = (lookKeys['KeyJ'] ? 1 : 0) - (lookKeys['KeyL'] ? 1 : 0);
      if (keyPitch !== 0 || keyYaw !== 0) {
        adjustCameraLook(keyYaw * 1.9 * dt, keyPitch * 1.35 * dt);
      }

      const computeFreeLookGoals = (
        pivotX: number,
        pivotY: number,
        pivotZ: number,
        groundY: number,
        baseAzimuth: number,
        baseDist: number,
        defaultRayLen: number
      ) => {
        const az = baseAzimuth + camYawOffsetRef.current;
        const elev = camPitchRef.current;
        const cosE = Math.cos(elev);
        const sinE = Math.sin(elev);
        const dirX = Math.sin(az) * cosE;
        const dirY = sinE;
        const dirZ = Math.cos(az) * cosE;
        const skyPull = elev > 0 ? 1 - Math.min(0.45, elev * 0.36) : 1;
        const effDist = baseDist * skyPull;
        const camY = Math.max(groundY + 0.65, pivotY - sinE * effDist);
        _camGoalPos.set(pivotX - dirX * effDist, camY, pivotZ - dirZ * effDist);
        const rayDist = elev > 0 ? defaultRayLen + elev * 24.0 : defaultRayLen;
        _camGoalLook.set(
          pivotX + dirX * rayDist,
          Math.max(groundY - 6.0, pivotY + dirY * rayDist),
          pivotZ + dirZ * rayDist
        );
      };

      if (currentPhase === 'before_city') {
        cinematicClockRef.current += dt;
        const approachT = Math.min(1, cinematicClockRef.current / 32);
        const drift = Math.sin(cinematicClockRef.current * 0.22) * 3.5;
        _camGoalPos.set(
          THREE.MathUtils.lerp(106, 72, approachT) + drift * 0.4,
          THREE.MathUtils.lerp(40, 22, approachT) + Math.sin(cinematicClockRef.current * 0.3) * 0.9,
          THREE.MathUtils.lerp(74, 38, approachT) - drift * 0.35
        );
        _camGoalLook.set(
          THREE.MathUtils.lerp(6, 18, approachT),
          THREE.MathUtils.lerp(5, 4.5, approachT),
          THREE.MathUtils.lerp(-4, 2, approachT)
        );
      } else if (currentPhase === 'entering_city') {
        enteringProgressRef.current += dt * 0.42;
        const rawT = Math.min(1, enteringProgressRef.current);
        const s = rawT < 0.5 ? 4 * rawT * rawT * rawT : 1 - Math.pow(-2 * rawT + 2, 3) / 2;
        // Two-stage curved descent through Ocean Drive City Gateway down to Ocean Drive Penthouse
        const midX = 56;
        const midY = 8.5;
        const midZ = 33;
        const inv = 1 - s;
        _camGoalPos.set(
          inv * inv * 72 + 2 * inv * s * midX + s * s * 39.4,
          inv * inv * 22 + 2 * inv * s * midY + s * s * 2.85,
          inv * inv * 38 + 2 * inv * s * midZ + s * s * 25.8
        );
        _camGoalLook.set(
          THREE.MathUtils.lerp(18, 47.4, s),
          THREE.MathUtils.lerp(4.5, 1.35, s),
          THREE.MathUtils.lerp(2, 20.2, s)
        );
        if (rawT >= 1) {
          phaseRef.current = 'intro';
          setPhase('intro');
          setTimePhaseLabel('Morning');
        }
      } else if (currentPhase === 'after_city') {
        afterClockRef.current += dt;
        const zoomOutT = Math.min(1, afterClockRef.current / 24);
        const orbitAngle = 0.62 + afterClockRef.current * 0.055;
        const radius = THREE.MathUtils.lerp(56, 134, zoomOutT);
        const height = THREE.MathUtils.lerp(24, 72, zoomOutT);
        _camGoalPos.set(
          Math.cos(orbitAngle) * radius,
          height,
          Math.sin(orbitAngle) * radius
        );
        _camGoalLook.set(0, 4, -8);
      } else if (currentPhase === 'intro') {
        manRig.rightArm.rotation.x = -0.35 + Math.sin(elapsed * 3.2) * 0.18;
        manRig.rightArm.rotation.z = -0.25 - Math.sin(elapsed * 3.2) * 0.12;
        manRig.leftArm.rotation.x = Math.sin(elapsed * 1.6) * 0.05;
        manRig.head.rotation.y = Math.sin(elapsed * 1.2) * 0.15;

        computeFreeLookGoals(47.4, 1.65, 20.2, 0.16, 2.18, 9.7, 3.0);
      } else if (currentPhase === 'walking_to_car') {
        const car = carStateRef.current;
        const doorX = car.x + Math.cos(car.heading) * 1.55;
        const doorZ = car.z - Math.sin(car.heading) * 1.55;
        carDoorWorldPos.set(doorX, getDrivableRoadElevation(car.x, car.z) + 0.04, doorZ);

        const walkDist = Math.hypot(
          carDoorWorldPos.x - walkStartPosRef.current.x,
          carDoorWorldPos.z - walkStartPosRef.current.z
        );
        const walkRate = Math.max(0.55, Math.min(1.6, 5.2 / Math.max(2.0, walkDist)));
        boardingProgressRef.current += dt * walkRate;
        const t = Math.min(1, boardingProgressRef.current);

        if (manRig.group.parent !== scene) {
          scene.add(manRig.group);
        }
        manRig.group.position.lerpVectors(walkStartPosRef.current, carDoorWorldPos, t);
        manRig.group.position.y = getWalkSurfaceY(manRig.group.position.x, manRig.group.position.z);
        manRig.group.lookAt(carDoorWorldPos.x, manRig.group.position.y, carDoorWorldPos.z);

        const stride = Math.sin(elapsed * 12) * 0.55;
        manRig.leftLeg.rotation.x = stride;
        manRig.rightLeg.rotation.x = -stride;
        manRig.leftArm.rotation.x = -stride * 0.8;
        manRig.rightArm.rotation.x = stride * 0.8;
        manRig.rightArm.rotation.z = 0;

        _carForward.set(Math.sin(car.heading), 0, Math.cos(car.heading));
        _camGoalPos.set(
          manRig.group.position.x - _carForward.x * 5.2 + Math.cos(car.heading) * 4.0,
          manRig.group.position.y + 3.1,
          manRig.group.position.z - _carForward.z * 5.2 - Math.sin(car.heading) * 4.0
        );
        _camGoalLook.set(manRig.group.position.x, manRig.group.position.y + 1.1, manRig.group.position.z);

        if (t >= 1) {
          boardingProgressRef.current = 0;
          phaseRef.current = 'entering_car';
          setPhase('entering_car');
        }
      } else if (currentPhase === 'exiting_car') {
        boardingProgressRef.current += dt * 1.9;
        const t = Math.min(1, boardingProgressRef.current);
        const man = manStateRef.current;
        const car = carStateRef.current;

        if (manRig.group.parent !== scene) {
          scene.add(manRig.group);
        }
        const footY = getWalkSurfaceY(man.x, man.z);
        _tmpVec.set(man.x, footY, man.z);
        manRig.group.position.lerpVectors(exitStartPosRef.current, _tmpVec, t);
        manRig.group.rotation.set(0, man.heading, 0);

        manRig.leftLeg.rotation.x = THREE.MathUtils.lerp(-1.25, 0, t);
        manRig.rightLeg.rotation.x = THREE.MathUtils.lerp(-1.25, 0, t);
        manRig.leftArm.rotation.x = THREE.MathUtils.lerp(-0.85, 0, t);
        manRig.rightArm.rotation.x = THREE.MathUtils.lerp(-0.85, 0, t);
        manRig.rightArm.rotation.z = 0;
        manRig.head.rotation.y = 0;

        _camGoalPos.set(
          man.x - Math.sin(man.heading) * 5.4,
          footY + 2.8,
          man.z - Math.cos(man.heading) * 5.4
        );
        _camGoalLook.set(
          (man.x + car.x) * 0.5,
          footY + 1.15,
          (man.z + car.z) * 0.5
        );

        if (t >= 1) {
          boardingProgressRef.current = 0;
          phaseRef.current = 'on_foot';
          setPhase('on_foot');
        }
      } else if (currentPhase === 'on_foot') {
        const man = manStateRef.current;
        const car = carStateRef.current;
        const keys = keysRef.current;

        const moveInput =
          (keys['KeyW'] || keys['ArrowUp'] ? 1 : 0) -
          (keys['KeyS'] || keys['ArrowDown'] ? 1 : 0);
        const turnInput =
          (keys['KeyA'] || keys['ArrowLeft'] ? 1 : 0) -
          (keys['KeyD'] || keys['ArrowRight'] ? 1 : 0);
        const isSprint = Boolean(keys['ShiftLeft'] || keys['ShiftRight']);

        if (turnInput !== 0) {
          man.heading += turnInput * 2.9 * dt;
        }
        const maxWalkSpd = isSprint ? 11.4 : 6.4;
        const targetSpd = moveInput > 0 ? maxWalkSpd : moveInput < 0 ? -maxWalkSpd * 0.58 : 0;
        man.speed = THREE.MathUtils.damp(man.speed, targetSpd, 10, dt);

        man.x += Math.sin(man.heading) * man.speed * dt;
        man.z += Math.cos(man.heading) * man.speed * dt;
        cityWorld.colliders.resolvePedestrian(man, 0.45, car);

        const manGroundY = getWalkSurfaceY(man.x, man.z);
        manRig.group.position.set(man.x, manGroundY, man.z);
        manRig.group.rotation.set(0, man.heading, 0);

        if (Math.abs(man.speed) > 0.35) {
          const swingAmp = isSprint ? 0.68 : 0.48;
          const stepRate = isSprint ? 13.5 : 8.5;
          const stride = Math.sin(elapsed * stepRate) * swingAmp;
          manRig.leftLeg.rotation.x = stride;
          manRig.rightLeg.rotation.x = -stride;
          manRig.leftArm.rotation.x = -stride * 0.78;
          manRig.rightArm.rotation.x = stride * 0.78;
        } else {
          manRig.leftLeg.rotation.x = THREE.MathUtils.damp(manRig.leftLeg.rotation.x, 0, 10, dt);
          manRig.rightLeg.rotation.x = THREE.MathUtils.damp(manRig.rightLeg.rotation.x, 0, 10, dt);
          manRig.leftArm.rotation.x = THREE.MathUtils.damp(manRig.leftArm.rotation.x, 0, 10, dt);
          manRig.rightArm.rotation.x = THREE.MathUtils.damp(manRig.rightArm.rotation.x, 0, 10, dt);
        }

        // District discovery & door proximity checks while exploring on foot
        let zoneDistrict: DistrictId | null = null;
        let nearDistrict: DistrictId | null = null;
        for (const d of DISTRICTS) {
          const stopDistSq = (man.x - d.stopPos[0]) ** 2 + (man.z - d.stopPos[1]) ** 2;
          const bldDistSq = (man.x - d.buildingPos[0]) ** 2 + (man.z - d.buildingPos[1]) ** 2;
          if (stopDistSq < 49 || bldDistSq < 64) {
            zoneDistrict = d.id;
            if ((stopDistSq < 18 || bldDistSq < 42) && Math.abs(man.speed) < 3.0) {
              nearDistrict = d.id;
            }
            break;
          }
        }
        if (zoneDistrict) {
          if (lastArrivalDistrictRef.current !== zoneDistrict) {
            lastArrivalDistrictRef.current = zoneDistrict;
            arrival3D.trigger(zoneDistrict);
            markDistrictVisited(zoneDistrict);
          }
        } else if (lastArrivalDistrictRef.current) {
          const lastMeta = DISTRICTS.find((d) => d.id === lastArrivalDistrictRef.current);
          if (lastMeta) {
            const leaveSq =
              (man.x - lastMeta.stopPos[0]) ** 2 + (man.z - lastMeta.stopPos[1]) ** 2;
            if (leaveSq > 160) {
              lastArrivalDistrictRef.current = null;
            }
          }
        }
        if (nearDistrict && nearDistrict !== activeDistrictRef.current) {
          activeDistrictRef.current = nearDistrict;
          setActiveDistrict(nearDistrict);
          setTargetDistrict(nearDistrict);
          markDistrictVisited(nearDistrict);
        } else if (activeDistrictRef.current) {
          const activeMeta = DISTRICTS.find((d) => d.id === activeDistrictRef.current);
          if (activeMeta) {
            const passStopSq =
              (man.x - activeMeta.stopPos[0]) ** 2 + (man.z - activeMeta.stopPos[1]) ** 2;
            const passBldSq =
              (man.x - activeMeta.buildingPos[0]) ** 2 +
              (man.z - activeMeta.buildingPos[1]) ** 2;
            if (passStopSq > 56 && passBldSq > 81) {
              activeDistrictRef.current = null;
              setActiveDistrict(null);
            }
          }
        }

        // Smooth 3rd-person over-shoulder walking camera with full sky-to-ground free-look
        computeFreeLookGoals(man.x, manGroundY + 1.56, man.z, manGroundY, man.heading, 5.4, 3.2);

        hudSpeedTimer += dt;
        if (hudSpeedTimer > 0.12) {
          hudSpeedTimer = 0;
          setSpeedKmh(Math.round(Math.abs(man.speed) * 3.2));
          const nextLabel =
            currentTimeOfDay < 0.2 || currentTimeOfDay >= 0.96
              ? 'Morning'
              : currentTimeOfDay < 0.48
              ? 'Midday'
              : currentTimeOfDay < 0.7
              ? 'Golden Sunset'
              : currentTimeOfDay < 0.89
              ? 'Vice Night'
              : 'Dawn Sunrise';
          if (nextLabel !== lastTimeLabel) {
            lastTimeLabel = nextLabel;
            setTimePhaseLabel(nextLabel);
          }
        }
      } else if (currentPhase === 'entering_car') {
        boardingProgressRef.current += dt * 1.35;
        const t = Math.min(1, boardingProgressRef.current);

        if (manRig.group.parent !== carRig.driverSeatAnchor) {
          carRig.driverSeatAnchor.add(manRig.group);
          manRig.group.position.set(0, 0, 0);
          manRig.group.rotation.set(0, 0, 0);
        }

        manRig.group.position.y = THREE.MathUtils.lerp(0.2, -0.32, t);
        manRig.leftLeg.rotation.x = THREE.MathUtils.lerp(0, -1.25, t);
        manRig.rightLeg.rotation.x = THREE.MathUtils.lerp(0, -1.25, t);
        manRig.leftArm.rotation.x = THREE.MathUtils.lerp(0, -0.85, t);
        manRig.rightArm.rotation.x = THREE.MathUtils.lerp(0, -0.85, t);
        manRig.head.rotation.y = 0;

        const car = carStateRef.current;
        const carGroundY = getDrivableRoadElevation(car.x, car.z);
        _camGoalPos.set(
          car.x - Math.sin(car.heading) * 6.8 + Math.cos(car.heading) * 3.8,
          carGroundY + 3.4,
          car.z - Math.cos(car.heading) * 6.8 - Math.sin(car.heading) * 3.8
        );
        _camGoalLook.set(car.x, carGroundY + 1.0, car.z);

        if (t >= 1) {
          phaseRef.current = 'driving';
          setPhase('driving');
          const mode = pendingPostBoardActionRef.current === 'manual' ? 'manual' : 'autopilot';
          driveModeRef.current = mode;
          setDriveMode(mode);
          if (mode === 'autopilot') {
            syncAutopilotRouteForTarget(
              isReturningHomeRef.current ? 'return' : targetDistrictRef.current
            );
          }
        }
      } else if (currentPhase === 'driving') {
        const car = carStateRef.current;

        if (driveModeRef.current === 'manual') {
          const keys = keysRef.current;
          const forwardInput =
            (keys['KeyW'] || keys['ArrowUp'] ? 1 : 0) -
            (keys['KeyS'] || keys['ArrowDown'] ? 1 : 0);
          const steerInput =
            (keys['KeyA'] || keys['ArrowLeft'] ? 1 : 0) -
            (keys['KeyD'] || keys['ArrowRight'] ? 1 : 0);
          const isBoost = Boolean(keys['ShiftLeft'] || keys['ShiftRight']);
          const isBrake = Boolean(keys['Space']);

          const maxSpd = isBoost ? 34 : 22;
          if (isBrake) {
            car.speed = THREE.MathUtils.damp(car.speed, 0, 9, dt);
          } else if (forwardInput !== 0) {
            car.speed = THREE.MathUtils.damp(car.speed, forwardInput * maxSpd, 3.5, dt);
          } else {
            car.speed = THREE.MathUtils.damp(car.speed, 0, 2.2, dt);
          }

          car.steer = THREE.MathUtils.damp(car.steer, steerInput * 0.55, 8, dt);
          if (Math.abs(car.speed) > 0.3) {
            const dirSign = car.speed >= 0 ? 1 : -1;
            car.heading += car.steer * (Math.abs(car.speed) / 16) * 2.2 * dt * dirSign;
          }

          car.x += Math.sin(car.heading) * car.speed * dt;
          car.z += Math.cos(car.heading) * car.speed * dt;

          // Shield car from dynamic traffic pushes while parked inside any bay or reading district info
          let inParkingBay = Math.hypot(car.x - 50.1, car.z - 10.3) < 3.8;
          if (!inParkingBay) {
            for (let dIdx = 0; dIdx < DISTRICTS.length; dIdx += 1) {
              const ds = DISTRICTS[dIdx].stopPos;
              if ((car.x - ds[0]) ** 2 + (car.z - ds[1]) ** 2 < 12.96) {
                inParkingBay = true;
                break;
              }
            }
          }
          const shieldParkedCar =
            inParkingBay || (activeDistrictRef.current !== null && Math.abs(car.speed) < 0.8);
          cityWorld.colliders.resolveVehicle(car, dynamicObstacles, shieldParkedCar);

          // Dynamic FOV widening during nitro boost
          const targetFov = isBoost && Math.abs(car.speed) > 14 ? 60 : 50;
          if (Math.abs(camera.fov - targetFov) > 0.1) {
            camera.fov = THREE.MathUtils.damp(camera.fov, targetFov, 6, dt);
            camera.updateProjectionMatrix();
          }

          // Proximity detection: trigger 3D Section Name Animation as soon as car enters zone,
          // and open Dossier Panel when slowed/parked
          let zoneDistrict: DistrictId | null = null;
          let nearDistrict: DistrictId | null = null;
          for (const d of DISTRICTS) {
            const distSq = (car.x - d.stopPos[0]) ** 2 + (car.z - d.stopPos[1]) ** 2;
            if (distSq < 49) {
              zoneDistrict = d.id;
              if (distSq < 20 && Math.abs(car.speed) < 5) {
                nearDistrict = d.id;
              }
              break;
            }
          }
          if (zoneDistrict) {
            if (lastArrivalDistrictRef.current !== zoneDistrict) {
              lastArrivalDistrictRef.current = zoneDistrict;
              arrival3D.trigger(zoneDistrict);
              markDistrictVisited(zoneDistrict);
            }
          } else if (lastArrivalDistrictRef.current) {
            const lastMeta = DISTRICTS.find((d) => d.id === lastArrivalDistrictRef.current);
            if (lastMeta) {
              const leaveSq =
                (car.x - lastMeta.stopPos[0]) ** 2 + (car.z - lastMeta.stopPos[1]) ** 2;
              if (leaveSq > 144) {
                lastArrivalDistrictRef.current = null;
              }
            }
          }
          if (nearDistrict && nearDistrict !== activeDistrictRef.current) {
            activeDistrictRef.current = nearDistrict;
            setActiveDistrict(nearDistrict);
            setTargetDistrict(nearDistrict);
            markDistrictVisited(nearDistrict);
          } else if (activeDistrictRef.current) {
            const activeMeta = DISTRICTS.find((d) => d.id === activeDistrictRef.current);
            if (activeMeta) {
              const passDistSq =
                (car.x - activeMeta.stopPos[0]) ** 2 + (car.z - activeMeta.stopPos[1]) ** 2;
              if (passDistSq > 56) {
                activeDistrictRef.current = null;
                setActiveDistrict(null);
              }
            }
          }

          // Clear parking suppression once the car exits the Return Parking bay
          const distToReturnBay = Math.hypot(car.x - 50.3, car.z - 10.3);
          if (distToReturnBay > 3.6 && suppressParkModalRef.current) {
            suppressParkModalRef.current = false;
          }

          // Detect parking inside the Home Return Parking Lot after visiting Contact Me or all sections
          if (
            !suppressParkModalRef.current &&
            (visitedSetRef.current.size >= DISTRICTS.length ||
              visitedSetRef.current.has('contact')) &&
            distToReturnBay < 2.2 &&
            Math.abs(car.speed) < 3.5 &&
            !parkedAtFinishRef.current
          ) {
            parkedAtFinishRef.current = true;
            setParkedAtFinish(true);
          }
        } else {
          // If car is in automatic mode and has already visited Contact Me (0, 47.0) and passed it along Harbor Blvd,
          // automatically switch to Return Parking instead of looping around the entire city again
          if (
            !isReturningHomeRef.current &&
            targetDistrictRef.current === 'contact' &&
            visitedSetRef.current.has('contact') &&
            lastArrivalDistrictRef.current === 'contact' &&
            autoRoutePhaseRef.current === 'main_loop' &&
            car.x > 6 &&
            car.z > 38
          ) {
            activeDistrictRef.current = null;
            setActiveDistrict(null);
            isReturningHomeRef.current = true;
            setReturningToLot(true);
          }

          const getAutopilotClearanceSpeed = (
            cx: number,
            cz: number,
            heading: number,
            desiredSpeed: number
          ): number => {
            const fX = Math.sin(heading);
            const fZ = Math.cos(heading);
            let maxSpd = desiredSpeed;
            for (let i = 0; i < dynamicObstacles.length; i += 1) {
              const obs = dynamicObstacles[i];
              const dx = obs.x - cx;
              const dz = obs.z - cz;
              const along = dx * fX + dz * fZ;
              if (along > 0.2 && along < 11.5) {
                const lateral = Math.abs(dx * fZ - dz * fX);
                if (lateral < obs.r + 1.15) {
                  const clearDist = along - (obs.r + 1.95);
                  if (clearDist <= 0.5) return 0;
                  const cap = clearDist * 3.4;
                  if (cap < maxSpd) maxSpd = cap;
                }
              }
            }
            return maxSpd;
          };

          const followBranchWaypoints = (slowForStop: boolean): boolean => {
            const wps = autoWaypointsRef.current;
            if (wps.length === 0) return true;
            let idx = Math.min(autoWaypointIdxRef.current, wps.length - 1);
            let wp = wps[idx];
            let dWp = Math.hypot(wp[0] - car.x, wp[1] - car.z);

            while (idx < wps.length - 1) {
              const nextWp = wps[idx + 1];
              const segDx = nextWp[0] - wp[0];
              const segDz = nextWp[1] - wp[1];
              const passedWp =
                segDx * (car.x - wp[0]) + segDz * (car.z - wp[1]) > 0 && dWp < 5.5;
              if (dWp < 3.2 || passedWp) {
                idx += 1;
                autoWaypointIdxRef.current = idx;
                wp = wps[idx];
                dWp = Math.hypot(wp[0] - car.x, wp[1] - car.z);
              } else {
                break;
              }
            }

            let passedFinal = false;
            if (!slowForStop && idx === wps.length - 1 && wps.length >= 2) {
              const prevWp = wps[wps.length - 2];
              const fDx = wp[0] - prevWp[0];
              const fDz = wp[1] - prevWp[1];
              if (fDx * (car.x - wp[0]) + fDz * (car.z - wp[1]) > 0 && dWp < 3.6) {
                passedFinal = true;
              }
            }

            if (idx === wps.length - 1 && (dWp < (slowForStop ? 1.15 : 2.1) || passedFinal)) {
              return true;
            }

            let aimX = wp[0];
            let aimZ = wp[1];
            if (idx < wps.length - 1 && dWp < 5.6) {
              const blend = (5.6 - dWp) / 2.6;
              const nextWp = wps[idx + 1];
              aimX = THREE.MathUtils.lerp(wp[0], nextWp[0], Math.min(0.65, blend * 0.65));
              aimZ = THREE.MathUtils.lerp(wp[1], nextWp[1], Math.min(0.65, blend * 0.65));
            }

            const desiredHeading = Math.atan2(aimX - car.x, aimZ - car.z);
            const angleDiff = normalizeAngle(desiredHeading - car.heading);
            car.steer = THREE.MathUtils.clamp(angleDiff * 1.4, -0.55, 0.55);
            car.heading += angleDiff * Math.min(1, dt * 9.0);

            let remDist = dWp;
            for (let k = idx; k < wps.length - 1; k += 1) {
              remDist += Math.hypot(wps[k + 1][0] - wps[k][0], wps[k + 1][1] - wps[k][1]);
            }

            const turnCap =
              Math.abs(angleDiff) > 0.8 ? 7.5 : Math.abs(angleDiff) > 0.42 ? 13.5 : 24.0;
            const rawSpd = slowForStop
              ? remDist < 14
                ? Math.max(4.5, Math.min(turnCap, remDist * 1.7))
                : turnCap
              : Math.min(turnCap, remDist < 8 ? Math.max(9.5, remDist * 2.0) : 24.0);
            const targetSpd = getAutopilotClearanceSpeed(car.x, car.z, car.heading, rawSpd);

            car.speed = THREE.MathUtils.damp(car.speed, targetSpd, 6.0, dt);
            car.x += Math.sin(car.heading) * car.speed * dt;
            car.z += Math.cos(car.heading) * car.speed * dt;
            cityWorld.colliders.resolveVehicle(
              car,
              dynamicObstacles,
              slowForStop && remDist < 3.0
            );
            return false;
          };

          if (autoRoutePhaseRef.current === 'exiting_branch') {
            const finishedExit = followBranchWaypoints(false);
            if (finishedExit) {
              autoRoutePhaseRef.current = 'main_loop';
              autoWaypointsRef.current = [];
              autoWaypointIdxRef.current = 0;
            }
          } else if (isReturningHomeRef.current) {
            // AUTOPILOT RETURN PARKING: Drive strictly in single outer lane to (43, 10.3), then pull East into VIP Bay (50.1, 10.3)
            const entryX = PLAYER_LANE_HALF;
            const entryZ = 10.3;
            const bayX = 50.1;
            const bayZ = 10.3;
            const alignedAtEntrance =
              car.x > 41.4 && (car.x > 44.5 || (car.z >= 9.1 && car.z <= 12.1));
            const distToBay = Math.hypot(bayX - car.x, bayZ - car.z);

            if (alignedAtEntrance && distToBay < 1.0) {
              car.speed = THREE.MathUtils.damp(car.speed, 0, 10, dt);
              car.steer = THREE.MathUtils.damp(car.steer, 0, 9, dt);
              const headingDiff = normalizeAngle(Math.PI / 2 - car.heading);
              car.heading += headingDiff * Math.min(1, dt * 7);
              if (!parkedAtFinishRef.current && Math.abs(car.speed) < 0.8) {
                parkedAtFinishRef.current = true;
                setParkedAtFinish(true);
              }
            } else if (alignedAtEntrance) {
              const desiredHeading = Math.atan2(bayX - car.x, bayZ - car.z);
              const angleDiff = normalizeAngle(desiredHeading - car.heading);
              car.steer = THREE.MathUtils.clamp(angleDiff * 1.4, -0.55, 0.55);
              car.heading += angleDiff * Math.min(1, dt * 8.5);
              const safeBaySpd = getAutopilotClearanceSpeed(car.x, car.z, car.heading, 8.2);
              car.speed = THREE.MathUtils.damp(car.speed, safeBaySpd, 6.0, dt);
              car.x += Math.sin(car.heading) * car.speed * dt;
              car.z += Math.cos(car.heading) * car.speed * dt;
              cityWorld.colliders.resolveVehicle(car, dynamicObstacles, distToBay < 2.2);
            } else {
              const entryS = projectOntoSingleLane(entryX, entryZ).s;
              const proj = projectOntoSingleLane(car.x, car.z);
              if (proj.dist > 0.85) {
                const desiredHeading = Math.atan2(proj.x - car.x, proj.z - car.z);
                const angleDiff = normalizeAngle(desiredHeading - car.heading);
                car.steer = THREE.MathUtils.clamp(angleDiff * 1.3, -0.5, 0.5);
                car.heading += angleDiff * Math.min(1, dt * 6.5);
                const safeMergeSpd = getAutopilotClearanceSpeed(car.x, car.z, car.heading, 22.0);
                car.speed = THREE.MathUtils.damp(car.speed, safeMergeSpd, 5.2, dt);
                car.x += Math.sin(car.heading) * car.speed * dt;
                car.z += Math.cos(car.heading) * car.speed * dt;
                cityWorld.colliders.resolveVehicle(car, dynamicObstacles);
              } else {
                const rem = ((entryS - proj.s) % LANE_TOTAL + LANE_TOTAL) % LANE_TOTAL;
                const edgeLocal = proj.s % LANE_SEG;
                const nearCorner = edgeLocal > LANE_SL - 7.5 || edgeLocal < 2.0;
                const rawCruise = rem < 15 ? Math.max(6.2, rem * 2.0) : nearCorner ? 18.5 : 34.0;
                const cruiseSpeed = getAutopilotClearanceSpeed(car.x, car.z, car.heading, rawCruise);
                car.speed = THREE.MathUtils.damp(car.speed, cruiseSpeed, 5.5, dt);
                const step = Math.min(rem, car.speed * dt);
                const sample = evaluateSingleLaneTrack(proj.s + step);
                car.x = THREE.MathUtils.damp(car.x, sample.x, 22, dt);
                car.z = THREE.MathUtils.damp(car.z, sample.z, 22, dt);
                const hDiff = normalizeAngle(sample.heading - car.heading);
                car.heading += hDiff * Math.min(1, dt * 16);
                car.steer = THREE.MathUtils.damp(car.steer, sample.onCorner ? -0.42 : 0, 12, dt);
                cityWorld.colliders.resolveVehicle(car, dynamicObstacles);
              }
            }
          } else {
            const destMeta =
              DISTRICTS.find((d) => d.id === targetDistrictRef.current) ?? DISTRICTS[1];
            const destX = destMeta.stopPos[0];
            const destZ = destMeta.stopPos[1];
            const distToDest = Math.hypot(destX - car.x, destZ - car.z);

            // Trigger 3D Section Name Animation as soon as the car enters the destination block
            if (distToDest < 10.0 && lastArrivalDistrictRef.current !== destMeta.id) {
              lastArrivalDistrictRef.current = destMeta.id;
              arrival3D.trigger(destMeta.id);
              markDistrictVisited(destMeta.id);
            }

            if (distToDest < 1.15) {
              // Arrived at target district parking bay! Park cleanly off traffic & open district panel
              car.speed = THREE.MathUtils.damp(car.speed, 0, 10, dt);
              car.steer = THREE.MathUtils.damp(car.steer, 0, 9, dt);
              car.x = THREE.MathUtils.damp(car.x, destX, 10, dt);
              car.z = THREE.MathUtils.damp(car.z, destZ, 10, dt);
              const headingDiff = normalizeAngle(destMeta.stopHeading - car.heading);
              car.heading += headingDiff * Math.min(1, dt * 7);

              if (activeDistrictRef.current !== destMeta.id && Math.abs(car.speed) < 0.8) {
                activeDistrictRef.current = destMeta.id;
                setActiveDistrict(destMeta.id);
                markDistrictVisited(destMeta.id);
              }
            } else if (autoRoutePhaseRef.current === 'entering_branch') {
              followBranchWaypoints(true);
            } else {
              // AUTOPILOT: Cruise single outer right-hand lane (PLAYER_LANE_HALF = ±43.0) to the district's bay turnoff
              const loopTarget = ZONE_JUNCTIONS[destMeta.id];
              const destS = projectOntoSingleLane(loopTarget.entryX, loopTarget.entryZ).s;
              const proj = projectOntoSingleLane(car.x, car.z);

              if (proj.dist > 0.85) {
                // Merge smoothly back onto the single outer lane if coming from off-lane manual driving
                const desiredHeading = Math.atan2(proj.x - car.x, proj.z - car.z);
                const angleDiff = normalizeAngle(desiredHeading - car.heading);
                car.steer = THREE.MathUtils.clamp(angleDiff * 1.3, -0.5, 0.5);
                car.heading += angleDiff * Math.min(1, dt * 6.5);
                const safeMergeSpd = getAutopilotClearanceSpeed(car.x, car.z, car.heading, 22.0);
                car.speed = THREE.MathUtils.damp(car.speed, safeMergeSpd, 5.2, dt);
                car.x += Math.sin(car.heading) * car.speed * dt;
                car.z += Math.cos(car.heading) * car.speed * dt;
                cityWorld.colliders.resolveVehicle(car, dynamicObstacles);
              } else {
                const rem = ((destS - proj.s) % LANE_TOTAL + LANE_TOTAL) % LANE_TOTAL;
                const distToJunction = Math.hypot(
                  loopTarget.entryX - car.x,
                  loopTarget.entryZ - car.z
                );
                const nearJunctionPass = rem > LANE_TOTAL - 6.0 && distToJunction < 8.5;
                if (rem < 2.4 || nearJunctionPass || (rem > LANE_TOTAL - 7 && distToDest < 15)) {
                  autoRoutePhaseRef.current = 'entering_branch';
                  autoWaypointsRef.current = getZoneInWaypoints(destMeta.id, car.x, car.z);
                  autoWaypointIdxRef.current = 0;
                } else {
                  const edgeLocal = proj.s % LANE_SEG;
                  const nearCorner = edgeLocal > LANE_SL - 7.5 || edgeLocal < 2.0;
                  const rawCruise =
                    rem < 16 ? Math.max(9.5, rem * 2.1) : nearCorner ? 18.5 : 36.0;
                  const cruiseSpeed = getAutopilotClearanceSpeed(
                    car.x,
                    car.z,
                    car.heading,
                    rawCruise
                  );
                  car.speed = THREE.MathUtils.damp(car.speed, cruiseSpeed, 5.5, dt);

                  const step = Math.min(rem, car.speed * dt);
                  const sample = evaluateSingleLaneTrack(proj.s + step);

                  car.x = THREE.MathUtils.damp(car.x, sample.x, 22, dt);
                  car.z = THREE.MathUtils.damp(car.z, sample.z, 22, dt);
                  const hDiff = normalizeAngle(sample.heading - car.heading);
                  car.heading += hDiff * Math.min(1, dt * 16);
                  car.steer = THREE.MathUtils.damp(car.steer, sample.onCorner ? -0.42 : 0, 12, dt);
                  cityWorld.colliders.resolveVehicle(car, dynamicObstacles);
                }
              }
            }
          }
        }

        // Dynamic FOV widening at high speed in both Automatic & Manual driving
        if (driveModeRef.current === 'autopilot') {
          const autoTargetFov = Math.abs(car.speed) > 24 ? 57 : 50;
          if (Math.abs(camera.fov - autoTargetFov) > 0.1) {
            camera.fov = THREE.MathUtils.damp(camera.fov, autoTargetFov, 5, dt);
            camera.updateProjectionMatrix();
          }
        }

        // Apply Car World Transform (including Sahyadri Ghat climb elevation) + Wheel Spin/Steer
        const carGroundY = getDrivableRoadElevation(car.x, car.z);
        carRig.group.position.set(car.x, carGroundY, car.z);
        carRig.group.rotation.y = car.heading;
        carRig.wheels.forEach((w) => {
          w.rotation.x += car.speed * dt * 2.6;
        });
        carRig.frontWheelPivots.forEach((p) => {
          p.rotation.y = car.steer * 0.65;
        });

        // GTA Third-Person Chase Camera with full sky-to-ground free-look
        const distToArrival = Math.hypot(
          arrival3D.anchorPos.x - car.x,
          arrival3D.anchorPos.z - car.z
        );
        const showcaseBlend =
          arrival3D.isActive() &&
          distToArrival < 18 &&
          (activeDistrictRef.current !== null || arrival3D.getArrivalElapsed() < 2.2)
            ? 1
            : 0;

        const camBackDist = showcaseBlend ? 9.8 : 9.1;
        computeFreeLookGoals(car.x, carGroundY + 1.86, car.z, carGroundY, car.heading, camBackDist, 4.0);
        if (showcaseBlend && Math.abs(camYawOffsetRef.current) < 0.25 && camPitchRef.current < 0.15) {
          _camGoalLook.lerp(arrival3D.anchorPos, 0.48);
        }

        hudSpeedTimer += dt;
        if (hudSpeedTimer > 0.12) {
          hudSpeedTimer = 0;
          setSpeedKmh(Math.round(Math.abs(car.speed) * 6.4));
          const nextLabel =
            currentTimeOfDay < 0.2 || currentTimeOfDay >= 0.96
              ? 'Morning'
              : currentTimeOfDay < 0.48
              ? 'Midday'
              : currentTimeOfDay < 0.7
              ? 'Golden Sunset'
              : currentTimeOfDay < 0.89
              ? 'Vice Night'
              : 'Dawn Sunrise';
          if (nextLabel !== lastTimeLabel) {
            lastTimeLabel = nextLabel;
            setTimePhaseLabel(nextLabel);
          }
        }
      }

      // Smooth Camera Damping
      const camAlpha = 1 - Math.exp(-5.5 * dt);
      camera.position.lerp(_camGoalPos, camAlpha);
      camCurrentLook.lerp(_camGoalLook, camAlpha);
      camera.lookAt(camCurrentLook);

      renderer.render(scene, camera);

      if (isSoftwareGl) afterDraw(tick);
      else frameId = requestAnimationFrame(tick);
    }

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('resize', onResize);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerUp);
      renderer.domElement.removeEventListener('click', onCanvasClick);
      renderer.domElement.removeEventListener('webglcontextlost', onLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onRestored);
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
      if (audioRef.current) {
        audioRef.current.dispose();
        audioRef.current = null;
      }
      textures.dispose();
      arrival3D.dispose();
      envTarget.dispose();
      scene.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          obj.geometry.dispose();
          if (Array.isArray(obj.material)) {
            obj.material.forEach((m) => m.dispose());
          } else {
            obj.material.dispose();
          }
        }
      });
      renderer.dispose();
      if (renderer.domElement.parentNode === mount) {
        mount.removeChild(renderer.domElement);
      }
    };
  }, []);

  const isFullscreenCinematic =
    phase === 'before_city' || phase === 'entering_city' || phase === 'after_city';

  return (
    <div
      className={`relative w-full overflow-hidden bg-[#1D1229] ${
        isFullscreenCinematic ? 'h-screen min-h-[600px]' : 'h-[calc(100vh-4.25rem)] min-h-[580px]'
      }`}
    >
      {/* Isolated WebGL City Canvas */}
      <div ref={mountRef} className="w-full h-full" />

      {contextLost && (
        <div className="absolute inset-0 z-40 flex flex-col items-center justify-center bg-zinc-950 text-white p-6 text-center">
          <h2 className="text-xl font-bold">3D City Context Suspended</h2>
          <p className="text-sm text-zinc-400 mt-2">
            Please reload the page to restore WebGL rendering.
          </p>
        </div>
      )}

      {/* PHASE 0: BEFORE ENTERING THE CITY – CINEMATIC AERIAL SUNSET INTRO */}
      {phase === 'before_city' && (
        <div className="absolute inset-0 z-30 flex flex-col justify-between p-6 md:p-10 bg-gradient-to-t from-[#080B13]/92 via-[#080B13]/25 to-[#080B13]/55">
          {/* Top Bar: Ambient City Audio & Skip Intro */}
          <div className="flex items-center justify-between gap-4">
            <div className="text-[11px] font-mono tracking-[0.22em] uppercase text-amber-300">
              Vice Coastal Metropolis · Interactive Portfolio
            </div>
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={toggleAmbientAudio}
                aria-label={ambientMuted ? 'Play coastal city music' : 'Mute coastal city music'}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-mono rounded-lg border border-zinc-600/80 bg-[#0B0F18]/90 text-zinc-200 hover:border-sky-400 hover:text-white transition-colors"
              >
                {ambientMuted ? (
                  <VolumeX className="w-3.5 h-3.5 text-zinc-400" />
                ) : (
                  <Volume2 className="w-3.5 h-3.5 text-sky-400" />
                )}
                <span>{ambientMuted ? 'Music Off' : 'City Music On'}</span>
              </button>
              <button
                type="button"
                onClick={skipToCityIntro}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg border border-zinc-600/80 bg-[#0B0F18]/90 text-zinc-200 hover:border-amber-400 hover:text-white transition-colors"
              >
                <SkipForward className="w-3.5 h-3.5 text-amber-400" />
                <span>Skip Intro</span>
              </button>
            </div>
          </div>

          {/* Lower Editorial Title Lockup keeping center 3D Sunset City unobstructed */}
          <div className="max-w-2xl space-y-4">
            <div className="h-[2px] w-24 bg-gradient-to-r from-[#FF5E7E] via-[#F59E0B] to-[#38BDF8]" />
            <div className="space-y-1.5">
              <h1 className="text-4xl sm:text-5xl md:text-6xl font-extrabold tracking-tight text-white font-[family-name:var(--font-display)]">
                NIKHIL JAWARE
                <span className="sr-only"> — Full Stack Java Developer | Software Engineer</span>
              </h1>
              <p className="text-sm sm:text-base font-medium text-sky-300 tracking-wide">
                Full Stack Java Developer | Software Engineer | DevOps Enthusiast
              </p>
            </div>

            <p className="text-base sm:text-lg text-zinc-100 leading-relaxed max-w-xl">
              &ldquo;Every great journey begins with a vision. Welcome to my world.&rdquo;
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={enterTheCity}
                className="inline-flex items-center gap-2.5 px-6 py-3.5 text-sm font-bold tracking-wider uppercase text-white bg-gradient-to-r from-rose-600 via-rose-500 to-amber-500 hover:from-rose-500 hover:to-amber-400 rounded-xl shadow-[0_0_28px_rgba(244,63,94,0.45)] transition-all whitespace-nowrap shrink-0"
              >
                <Car className="w-4 h-4" />
                <span>ENTER THE CITY</span>
              </button>

              <button
                type="button"
                onClick={() => setIsMapOpen(true)}
                className="inline-flex items-center gap-2 px-4 py-3.5 text-xs font-semibold tracking-wide text-zinc-100 bg-[#0B0F18]/92 border border-zinc-600/80 hover:border-sky-400 rounded-xl transition-colors whitespace-nowrap shrink-0"
              >
                <MapIcon className="w-4 h-4 text-sky-400" />
                <span>City Map</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* PHASE 0B: CINEMATIC FLY-IN THROUGH OCEAN DRIVE ENTRANCE */}
      {phase === 'entering_city' && (
        <div className="absolute inset-x-0 top-0 z-30 p-6 flex items-center justify-between">
          <div className="px-3.5 py-2 rounded-lg bg-[#0B0F18]/90 border border-zinc-700 text-xs font-mono text-amber-300">
            APPROACHING OCEAN DRIVE PENTHOUSE · DISTRICT 01
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={toggleAmbientAudio}
              aria-label={ambientMuted ? 'Play coastal city music' : 'Mute coastal city music'}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-mono rounded-lg border border-zinc-700 bg-[#0B0F18]/90 text-zinc-200 hover:text-white"
            >
              {ambientMuted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5 text-sky-400" />}
            </button>
            <button
              type="button"
              onClick={skipToCityIntro}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg border border-zinc-700 bg-[#0B0F18]/90 text-zinc-200 hover:text-white"
            >
              <SkipForward className="w-3.5 h-3.5 text-amber-400" />
              <span>Skip</span>
            </button>
          </div>
        </div>
      )}

      {/* PHASE 3: AFTER EXPLORING THE CITY – NIGHT AERIAL FINALE */}
      {phase === 'after_city' && (
        <div className="absolute inset-0 z-30 flex flex-col justify-between p-6 md:p-10 bg-gradient-to-t from-[#060811]/95 via-[#060811]/35 to-[#060811]/65">
          <div className="flex items-center justify-between gap-4">
            <div className="text-[11px] font-mono tracking-[0.2em] uppercase text-sky-300">
              Vice Coastal Metropolis · Night Aerial Finale
            </div>
            <button
              type="button"
              onClick={toggleAmbientAudio}
              aria-label={ambientMuted ? 'Play coastal city music' : 'Mute coastal city music'}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-mono rounded-lg border border-zinc-600/80 bg-[#0B0F18]/90 text-zinc-200 hover:border-sky-400 hover:text-white transition-colors"
            >
              {ambientMuted ? (
                <VolumeX className="w-3.5 h-3.5 text-zinc-400" />
              ) : (
                <Volume2 className="w-3.5 h-3.5 text-sky-400" />
              )}
              <span>{ambientMuted ? 'Music Off' : 'City Music On'}</span>
            </button>
          </div>

          <div className="max-w-3xl mx-auto text-center space-y-5 my-auto py-6">
            <div className="h-[2px] w-28 mx-auto bg-gradient-to-r from-[#FF5E7E] via-[#F59E0B] to-[#38BDF8]" />
            <h2 className="text-2xl sm:text-4xl md:text-5xl font-extrabold tracking-tight text-white leading-tight font-[family-name:var(--font-display)]">
              &ldquo;YOU DIDN&apos;T JUST VISIT A CITY. YOU EXPLORED A MIND THAT BUILDS THE FUTURE.&rdquo;
            </h2>
            <p className="text-sm sm:text-base md:text-lg text-zinc-200 leading-relaxed max-w-2xl mx-auto">
              Thanks for exploring my world. Every project tells a story, every line of code
              creates an opportunity, and this journey is just getting started.
            </p>
            <div className="pt-1 space-y-1">
              <div className="text-xl sm:text-2xl font-bold tracking-wide text-white font-[family-name:var(--font-display)]">
                NIKHIL JAWARE
              </div>
              <div className="text-sm italic text-amber-300">
                Let&apos;s Build Something Extraordinary Together.
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-3 pt-3">
              <button
                type="button"
                onClick={exploreAgainFromFinale}
                className="inline-flex items-center gap-2 px-6 py-3 text-sm font-bold text-white bg-gradient-to-r from-rose-600 to-amber-500 hover:from-rose-500 hover:to-amber-400 rounded-xl shadow-[0_0_24px_rgba(244,63,94,0.4)] transition-all whitespace-nowrap shrink-0"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Explore Again</span>
              </button>
              <button
                type="button"
                onClick={() => setIsMapOpen(true)}
                className="inline-flex items-center gap-2 px-5 py-3 text-xs font-semibold text-zinc-100 bg-[#0B0F18]/92 border border-zinc-600 hover:border-sky-400 rounded-xl transition-colors whitespace-nowrap shrink-0"
              >
                <MapIcon className="w-4 h-4 text-sky-400" />
                <span>Return to City Map</span>
              </button>
              <a
                href={getResumeDownloadHref(portfolio.resumePdfUrl)}
                download={DEFAULT_RESUME_FILENAME}
                onClick={(e) => handleResumeAnchorClick(e, portfolio.resumePdfUrl)}
                className="inline-flex items-center gap-2 px-5 py-3 text-xs font-semibold text-zinc-100 bg-[#0B0F18]/92 border border-zinc-600 hover:border-rose-400 rounded-xl transition-colors whitespace-nowrap shrink-0"
              >
                <Download className="w-4 h-4 text-rose-400" />
                <span>Download Resume PDF</span>
              </a>
            </div>
          </div>

          <div className="text-center text-[11px] font-mono text-zinc-400">
            {visitedDistricts.length} of {DISTRICTS.length} Districts Explored · Vice Coastal City
          </div>
        </div>
      )}

      {/* ACT 1 STREET-LEVEL INTRO DIALOGUE (Man tells who he is before getting in the car) */}
      {phase === 'intro' && (
        <>
          <div className="absolute top-5 left-5 z-20 bg-[#0C0F17]/95 border border-zinc-700/80 text-white rounded-xl px-3.5 py-2 flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setIsMapOpen(true)}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-zinc-200 hover:text-white border border-zinc-700 rounded-lg hover:border-sky-400 transition-colors"
            >
              <MapIcon className="w-3.5 h-3.5 text-sky-400" />
              <span>City Map</span>
            </button>
            <button
              type="button"
              onClick={toggleAmbientAudio}
              aria-label={ambientMuted ? 'Play coastal city music' : 'Mute coastal city music'}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-mono text-zinc-200 hover:text-white border border-zinc-700 rounded-lg transition-colors"
            >
              {ambientMuted ? (
                <VolumeX className="w-3.5 h-3.5 text-zinc-400" />
              ) : (
                <Volume2 className="w-3.5 h-3.5 text-sky-400" />
              )}
              <span>{ambientMuted ? 'Music Off' : 'Music On'}</span>
            </button>
          </div>

          <div className="absolute bottom-24 left-5 md:left-8 z-20 max-w-lg max-h-[calc(100vh-12.5rem)] overflow-y-auto bg-[#0C0F17]/95 border border-zinc-700/80 text-white rounded-2xl p-5 shadow-2xl space-y-3">
            <div className="flex items-center justify-between gap-3">
              <div>
                <div className="text-[11px] font-mono text-rose-400">
                  01. HOME · OCEAN DRIVE PENTHOUSE
                </div>
                <h1 className="text-xl font-bold tracking-tight mt-0.5">{portfolio.name}</h1>
              </div>
              <button
                type="button"
                onClick={speakIntroduction}
                aria-label={voiceActive ? 'Mute voice intro' : 'Listen to voice intro'}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-mono rounded-lg border border-zinc-700 text-zinc-200 hover:bg-zinc-800 transition-colors shrink-0"
              >
                {voiceActive ? (
                  <VolumeX className="w-3.5 h-3.5 text-rose-400" />
                ) : (
                  <Volume2 className="w-3.5 h-3.5" />
                )}
                <span>{voiceActive ? 'Stop Voice' : 'Voice'}</span>
              </button>
            </div>

            <div className="space-y-2.5 text-xs md:text-[13px] text-zinc-200 leading-relaxed">
              <p>
                Hey! I&apos;m <strong className="text-white">{portfolio.name}</strong>, a Computer
                Science Engineering graduate (2022–2026), passionate{' '}
                <strong className="text-white">
                  Software Developer, Full Stack Java Developer, and DevOps Enthusiast
                </strong>
                .
              </p>
              <p className="text-zinc-300">
                I specialize in building scalable web applications, developing robust backend
                systems, designing REST APIs, writing clean and reusable code, and exploring cloud
                technologies, DevOps practices, and automation.
              </p>
              <p className="text-zinc-300">
                From creating seamless user experiences and developing modular applications to
                optimizing code, integrating APIs, and deploying cloud-ready solutions, I enjoy
                turning innovative ideas into real-world products.
              </p>
              <p className="font-semibold text-white">
                Buckle up! Hop into my world and take a Drive through my skills, projects,
                development journey, and achievements. Let&apos;s explore every district of my
                digital world!
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => startBoardingSequence('tour', 'about')}
                className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-rose-600 hover:bg-rose-500 rounded-lg transition-colors whitespace-nowrap shrink-0"
              >
                <Car className="w-4 h-4" />
                <span>Get In Car &amp; Start City Tour</span>
              </button>
              <button
                type="button"
                onClick={() => startBoardingSequence('manual')}
                className="inline-flex items-center gap-1.5 px-3.5 py-2.5 text-xs font-medium text-zinc-200 bg-zinc-900 border border-zinc-700 hover:border-zinc-500 rounded-lg transition-colors whitespace-nowrap shrink-0"
              >
                <Compass className="w-3.5 h-3.5" />
                <span>Drive Myself (WASD)</span>
              </button>
              <a
                href={getResumeDownloadHref(portfolio.resumePdfUrl)}
                download={DEFAULT_RESUME_FILENAME}
                onClick={(e) => handleResumeAnchorClick(e, portfolio.resumePdfUrl)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2.5 text-xs font-medium text-zinc-100 bg-zinc-900 border border-zinc-700 hover:border-zinc-500 rounded-lg transition-colors whitespace-nowrap shrink-0"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download Resume</span>
              </a>
            </div>
          </div>
        </>
      )}

      {/* Top-Left Minimal Speedometer, Time-of-Day, Exit/Enter Car, Map & Sound Controls */}
      {phase !== 'intro' && !isFullscreenCinematic && (
        <div className="absolute top-5 left-5 z-20 bg-[#0C0F17]/95 border border-zinc-700/80 text-white rounded-xl px-4 py-3 flex flex-wrap items-center gap-3.5">
          <div>
            <div className="text-[10px] font-mono text-zinc-400">
              {phase === 'driving'
                ? driveMode === 'autopilot'
                  ? returningToLot
                    ? 'AUTOPILOT -> RETURN PARKING'
                    : `AUTOPILOT -> ${
                        DISTRICTS.find((d) => d.id === targetDistrict)?.label.toUpperCase() ?? ''
                      }`
                  : 'FREE ROAM · WASD + SHIFT'
                : phase === 'on_foot'
                ? 'ON FOOT · WASD + SHIFT SPRINT'
                : phase === 'exiting_car'
                ? 'EXITING VEHICLE'
                : 'BOARDING VEHICLE'}
            </div>
            <div className="text-lg font-bold font-mono tabular-nums text-white">
              {speedKmh} <span className="text-xs font-normal text-zinc-400">KM/H</span>
            </div>
          </div>

          <div className="w-px h-7 bg-zinc-800" />

          <div className="flex items-center gap-2 text-xs font-mono text-zinc-200">
            {timePhaseLabel === 'Vice Night' ? (
              <Moon className="w-3.5 h-3.5 text-sky-400" />
            ) : timePhaseLabel === 'Golden Sunset' ? (
              <Sunset className="w-3.5 h-3.5 text-amber-400" />
            ) : timePhaseLabel === 'Dawn Sunrise' ? (
              <Sunrise className="w-3.5 h-3.5 text-rose-400" />
            ) : (
              <Sun className="w-3.5 h-3.5 text-amber-300" />
            )}
            <span className="whitespace-nowrap">
              {timePhaseLabel} · {visitedDistricts.length}/{DISTRICTS.length}
            </span>
          </div>

          <div className="w-px h-7 bg-zinc-800" />

          {phase === 'driving' && (
            <button
              type="button"
              onClick={exitCarToFoot}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-sky-600 hover:bg-sky-500 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              <Footprints className="w-3.5 h-3.5" />
              <span>Get Out (F)</span>
            </button>
          )}

          {phase === 'on_foot' && (
            <button
              type="button"
              onClick={() => startBoardingSequence('manual')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-rose-600 hover:bg-rose-500 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              <Car className="w-3.5 h-3.5" />
              <span>Get In Car (F)</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setIsMapOpen(true)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-zinc-200 border border-zinc-700 rounded-lg hover:border-sky-400 hover:text-white transition-colors whitespace-nowrap shrink-0"
          >
            <MapIcon className="w-3.5 h-3.5 text-sky-400" />
            <span>City Map</span>
          </button>

          <button
            type="button"
            onClick={toggleAmbientAudio}
            aria-label={ambientMuted ? 'Play coastal city music' : 'Mute coastal city music'}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-mono text-zinc-200 border border-zinc-700 rounded-lg hover:bg-zinc-800 transition-colors whitespace-nowrap shrink-0"
          >
            {ambientMuted ? (
              <VolumeX className="w-3.5 h-3.5 text-zinc-400" />
            ) : (
              <Volume2 className="w-3.5 h-3.5 text-sky-400" />
            )}
            <span className="hidden sm:inline">{ambientMuted ? 'Muted' : 'Music'}</span>
          </button>

          <button
            type="button"
            onClick={onOpenCustomize}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-zinc-200 border border-zinc-700 rounded-lg hover:bg-zinc-800 transition-colors whitespace-nowrap shrink-0"
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span>Customize</span>
          </button>
        </div>
      )}

      {/* Celebratory Return Parking Completion Card (appears once parked in the VIP Return Bay beside start) */}
      {parkedAtFinish && !isFullscreenCinematic && (
        <div className="absolute top-24 left-5 z-30 max-w-sm bg-[#0C0F17]/95 border border-emerald-500/60 text-white rounded-xl p-4 shadow-2xl space-y-2.5">
          <div className="flex items-center gap-2 text-emerald-400 text-xs font-mono font-semibold">
            <CheckCircle2 className="w-4 h-4" />
            <span>
              {visitedDistricts.length >= DISTRICTS.length
                ? 'ALL 7 DISTRICTS VISITED · PARKED AT HOME LOT'
                : 'TOUR COMPLETE · PARKED AT HOME LOT'}
            </span>
          </div>
          <p className="text-xs text-zinc-200 leading-relaxed">
            You completed the coastal loop past Contact Me and parked beside Ocean Drive Penthouse.
            Launch the Night Finale, step out with F, or keep driving freely.
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={startNightFinale}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-gradient-to-r from-rose-600 to-amber-500 hover:from-rose-500 hover:to-amber-400 text-white transition-all"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Night Finale</span>
            </button>
            <button
              type="button"
              onClick={() => {
                suppressParkModalRef.current = true;
                parkedAtFinishRef.current = false;
                setParkedAtFinish(false);
                isReturningHomeRef.current = false;
                setReturningToLot(false);
                driveModeRef.current = 'manual';
                setDriveMode('manual');
                carStateRef.current.x = PLAYER_LANE_HALF;
                carStateRef.current.z = 10.3;
                carStateRef.current.heading = Math.PI;
                carStateRef.current.speed = 0;
                carStateRef.current.steer = 0;
              }}
              className="px-3 py-1.5 text-xs font-semibold rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white transition-colors"
            >
              Keep Free Roaming
            </button>
            {phase === 'driving' && (
              <button
                type="button"
                onClick={() => {
                  suppressParkModalRef.current = true;
                  parkedAtFinishRef.current = false;
                  setParkedAtFinish(false);
                  exitCarToFoot();
                }}
                className="px-3 py-1.5 text-xs font-semibold rounded-lg bg-sky-600 hover:bg-sky-500 text-white transition-colors"
              >
                Step Out (F)
              </button>
            )}
          </div>
        </div>
      )}

      {/* On-Screen Touch / Mouse Movement + Sky/Ground Camera Look Pad */}
      {((phase === 'driving' && driveMode === 'manual') || phase === 'on_foot' || (phase === 'driving' && driveMode === 'autopilot')) && (
        <div className="absolute bottom-24 left-5 z-20 bg-[#0C0F17]/92 border border-zinc-700/80 rounded-xl p-3 text-white space-y-2 select-none">
          {((phase === 'driving' && driveMode === 'manual') || phase === 'on_foot') && (
            <>
              <div className="text-[10px] font-mono text-zinc-400 text-center">
                {phase === 'on_foot'
                  ? 'WASD WALK · SHIFT SPRINT · F BOARD'
                  : 'WASD / ARROWS · SHIFT NITRO · F EXIT'}
              </div>
              <div className="grid grid-cols-3 gap-1.5 w-32 mx-auto">
                <div />
                <button
                  type="button"
                  onPointerDown={() => (keysRef.current['KeyW'] = true)}
                  onPointerUp={() => (keysRef.current['KeyW'] = false)}
                  onPointerLeave={() => (keysRef.current['KeyW'] = false)}
                  className="h-9 rounded-md bg-zinc-800 hover:bg-zinc-700 active:bg-rose-600 text-xs font-mono"
                >
                  W
                </button>
                <div />
                <button
                  type="button"
                  onPointerDown={() => (keysRef.current['KeyA'] = true)}
                  onPointerUp={() => (keysRef.current['KeyA'] = false)}
                  onPointerLeave={() => (keysRef.current['KeyA'] = false)}
                  className="h-9 rounded-md bg-zinc-800 hover:bg-zinc-700 active:bg-rose-600 text-xs font-mono"
                >
                  A
                </button>
                <button
                  type="button"
                  onPointerDown={() => (keysRef.current['KeyS'] = true)}
                  onPointerUp={() => (keysRef.current['KeyS'] = false)}
                  onPointerLeave={() => (keysRef.current['KeyS'] = false)}
                  className="h-9 rounded-md bg-zinc-800 hover:bg-zinc-700 active:bg-rose-600 text-xs font-mono"
                >
                  S
                </button>
                <button
                  type="button"
                  onPointerDown={() => (keysRef.current['KeyD'] = true)}
                  onPointerUp={() => (keysRef.current['KeyD'] = false)}
                  onPointerLeave={() => (keysRef.current['KeyD'] = false)}
                  className="h-9 rounded-md bg-zinc-800 hover:bg-zinc-700 active:bg-rose-600 text-xs font-mono"
                >
                  D
                </button>
              </div>
            </>
          )}

          <div className="border-t border-zinc-800 pt-2 space-y-1.5">
            <div className="flex items-center justify-center gap-1 text-[10px] font-mono text-sky-300">
              <Eye className="w-3 h-3" />
              <span>DRAG / I·K LOOK SKY &amp; DOWN</span>
            </div>
            <div className="flex items-center justify-center gap-1.5">
              <button
                type="button"
                onPointerDown={() => (keysRef.current['KeyI'] = true)}
                onPointerUp={() => (keysRef.current['KeyI'] = false)}
                onPointerLeave={() => (keysRef.current['KeyI'] = false)}
                className="px-2.5 py-1 rounded-md bg-zinc-800 hover:bg-sky-600/80 text-[11px] font-mono transition-colors"
              >
                Sky ↑
              </button>
              <button
                type="button"
                onClick={resetCameraLook}
                className="px-2 py-1 rounded-md bg-zinc-800 hover:bg-zinc-700 text-[11px] font-mono text-zinc-300 transition-colors"
              >
                Reset (R)
              </button>
              <button
                type="button"
                onPointerDown={() => (keysRef.current['KeyK'] = true)}
                onPointerUp={() => (keysRef.current['KeyK'] = false)}
                onPointerLeave={() => (keysRef.current['KeyK'] = false)}
                className="px-2.5 py-1 rounded-md bg-zinc-800 hover:bg-sky-600/80 text-[11px] font-mono transition-colors"
              >
                Down ↓
              </button>
            </div>
          </div>
        </div>
      )}

      {/* District Interactive Dossier Panel */}
      <DistrictPanelModal
        districtId={activeDistrict}
        portfolio={portfolio}
        onClose={() => {
          activeDistrictRef.current = null;
          setActiveDistrict(null);
        }}
        onDriveNext={handleDriveNext}
        onSelectProject={onSelectProject}
        onOpenResume={onOpenResume}
      />

      {/* Interactive City Radar Map Modal (lazy-loaded) */}
      <Suspense fallback={null}>
        {isMapOpen && (
          <CityMapModal
            isOpen={isMapOpen}
            onClose={() => setIsMapOpen(false)}
            visitedDistricts={visitedDistricts}
            activeDistrict={activeDistrict}
            playerPos={{
              x: phase === 'on_foot' ? manStateRef.current.x : carStateRef.current.x,
              z: phase === 'on_foot' ? manStateRef.current.z : carStateRef.current.z,
            }}
            onSelectDistrict={driveToDistrict}
            onStartNightFinale={startNightFinale}
            onReturnParking={driveToReturnParking}
          />
        )}
      </Suspense>

      {/* Unified Collapsible Bottom GTA Navigation Dock (Zero backdrop-blur over WebGL) */}
      {!isFullscreenCinematic && (
        <div
          className={`absolute bottom-4 left-1/2 -translate-x-1/2 z-30 flex flex-col items-center transition-transform duration-200 ${
            isDockOpen ? 'translate-y-0' : 'translate-y-[calc(100%-30px)]'
          }`}
          style={{ maxWidth: 'min(1140px, 95vw)' }}
        >
          <button
            type="button"
            onClick={() => setIsDockOpen((prev) => !prev)}
            className="inline-flex items-center gap-1.5 px-3 py-1 text-[11px] font-mono rounded-t-lg border border-b-0 bg-[#0C0F17] border-zinc-700 text-zinc-300 hover:text-white transition-colors whitespace-nowrap shrink-0"
          >
            {isDockOpen ? <ChevronDown className="w-3 h-3" /> : <ChevronUp className="w-3 h-3" />}
            <span>{isDockOpen ? 'Hide City Dock (H)' : 'Show City Dock (H)'}</span>
          </button>

          <div className="w-full rounded-xl border border-zinc-700/90 bg-[#0C0F17]/95 text-white px-3 py-2 shadow-2xl flex flex-wrap lg:flex-nowrap items-center justify-between gap-2.5">
            <div className="flex items-center gap-1 overflow-x-auto max-w-full">
              {DISTRICTS.map((d) => {
                const isCurrent =
                  activeDistrict === d.id ||
                  (phase === 'driving' && driveMode === 'autopilot' && targetDistrict === d.id);
                return (
                  <button
                    key={d.id}
                    type="button"
                    onClick={() => driveToDistrict(d.id)}
                    className={`px-2.5 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                      isCurrent
                        ? 'text-white'
                        : 'text-zinc-300 hover:bg-zinc-800 hover:text-white'
                    }`}
                    style={isCurrent ? { backgroundColor: d.accentCss } : undefined}
                  >
                    0{d.order}. {d.label}
                  </button>
                );
              })}
            </div>

            <div className="hidden lg:block w-px h-6 bg-zinc-800 shrink-0" />

            <div className="flex items-center gap-1.5 shrink-0">
              {(visitedDistricts.length >= DISTRICTS.length ||
                visitedDistricts.includes('contact')) && (
                <button
                  type="button"
                  onClick={driveToReturnParking}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                    returningToLot
                      ? 'bg-emerald-500 text-zinc-950'
                      : 'bg-emerald-600/90 hover:bg-emerald-500 text-white'
                  }`}
                >
                  <ParkingSquare className="w-3.5 h-3.5" />
                  <span>Park at Start Lot</span>
                </button>
              )}

              {(visitedDistricts.length >= 2 || visitedDistricts.includes('contact')) && (
                <button
                  type="button"
                  onClick={startNightFinale}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold rounded-lg bg-gradient-to-r from-rose-600 to-amber-500 hover:from-rose-500 hover:to-amber-400 text-white transition-all whitespace-nowrap shrink-0"
                >
                  <Sparkles className="w-3 h-3" />
                  <span>Finale</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => {
                  if (phase === 'intro' || phase === 'on_foot') {
                    startBoardingSequence('tour', 'about');
                  } else {
                    const car = carStateRef.current;
                    const currentId = activeDistrictRef.current ?? targetDistrictRef.current;
                    const passedContact =
                      currentId === 'contact' ||
                      (car.x > 4 && car.z > 38 && visitedSetRef.current.has('contact'));
                    if (passedContact) {
                      driveToReturnParking();
                      return;
                    }
                    const curMeta = DISTRICTS.find((d) => d.id === targetDistrictRef.current);
                    const alreadyStoppedHere =
                      curMeta &&
                      Math.hypot(curMeta.stopPos[0] - car.x, curMeta.stopPos[1] - car.z) < 2.2;
                    if (alreadyStoppedHere && !isReturningHomeRef.current) {
                      handleDriveNext();
                      return;
                    }
                    isReturningHomeRef.current = false;
                    setReturningToLot(false);
                    syncAutopilotRouteForTarget(targetDistrictRef.current);
                    setDriveMode('autopilot');
                    driveModeRef.current = 'autopilot';
                  }
                }}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                  phase === 'driving' && driveMode === 'autopilot' && !returningToLot
                    ? 'bg-zinc-100 text-zinc-950'
                    : 'text-zinc-300 hover:bg-zinc-800'
                }`}
              >
                <Navigation className="w-3 h-3" />
                <span>Autopilot</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  if (phase === 'intro' || phase === 'on_foot') {
                    startBoardingSequence('manual');
                  } else {
                    isReturningHomeRef.current = false;
                    setReturningToLot(false);
                    setActiveDistrict(null);
                    activeDistrictRef.current = null;
                    setDriveMode('manual');
                    driveModeRef.current = 'manual';
                  }
                }}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                  phase === 'driving' && driveMode === 'manual'
                    ? 'bg-rose-600 text-white'
                    : 'text-zinc-300 hover:bg-zinc-800'
                }`}
              >
                <Car className="w-3 h-3" />
                <span>Free Drive</span>
              </button>

              {phase !== 'intro' && (
                <button
                  type="button"
                  onClick={() => {
                    if (phase === 'driving') exitCarToFoot();
                    else if (phase === 'on_foot') startBoardingSequence('manual');
                  }}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                    phase === 'on_foot'
                      ? 'bg-sky-600 text-white'
                      : 'text-zinc-300 hover:bg-zinc-800'
                  }`}
                >
                  <Footprints className="w-3 h-3" />
                  <span>{phase === 'on_foot' ? 'Walk Active' : 'Walk (F)'}</span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
