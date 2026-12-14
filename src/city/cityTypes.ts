export type DistrictId =
  | 'home'
  | 'about'
  | 'education'
  | 'experience'
  | 'projects'
  | 'skills'
  | 'contact';

export type CharacterPhase =
  | 'before_city'
  | 'entering_city'
  | 'intro'
  | 'walking_to_car'
  | 'entering_car'
  | 'driving'
  | 'exiting_car'
  | 'on_foot'
  | 'after_city';

export type DriveMode = 'autopilot' | 'manual';

export interface DistrictMeta {
  id: DistrictId;
  order: number;
  label: string;
  landmarkName: string;
  accentHex: number;
  accentCss: string;
  /** Road stop coordinate where the car parks cleanly along the right curb lane */
  stopPos: [number, number];
  /** Heading angle (radians, 0 = +Z) when parked at stop */
  stopHeading: number;
  /** Building center position */
  buildingPos: [number, number];
  /** Building facing rotation Y */
  buildingRotY: number;
}

/**
 * Large GTA 6 coastal city boulevard loop centered at x = ±40, z = ±40 (width = 12.0m).
 * Right-hand clockwise driving lane sits at ±43.0; inner fast lane at ±41.2;
 * opposing inner lanes at ±36.2 and ±38.0; plus internal downtown cross-streets at x=0, z=0.
 */
export const ROAD_HALF = 40;
export const ROAD_WIDTH = 12.0;
export const PLAYER_LANE_HALF = 43.0;

export const DISTRICTS: DistrictMeta[] = [
  {
    id: 'home',
    order: 1,
    label: 'Home',
    landmarkName: 'Ocean Drive Penthouse',
    accentHex: 0xff5e7e,
    accentCss: '#FF5E7E',
    stopPos: [46.8, 20],
    stopHeading: Math.PI, // Curbside parking bay facing North (-Z) along Ocean Drive
    buildingPos: [53.0, 20],
    buildingRotY: -Math.PI / 2,
  },
  {
    id: 'about',
    order: 2,
    label: 'About Me',
    landmarkName: 'Vice Creator Studio',
    accentHex: 0x38bdf8,
    accentCss: '#38BDF8',
    stopPos: [76.5, -0.5],
    stopHeading: Math.PI * 0.68, // Beach Circle turnaround framing Studio & Ocean (no bay)
    buildingPos: [79.5, -10.2],
    buildingRotY: 0,
  },
  {
    id: 'education',
    order: 3,
    label: 'Education',
    landmarkName: 'Mountain View Campus',
    accentHex: 0xf59e0b,
    accentCss: '#F59E0B',
    stopPos: [16, -47.0],
    stopHeading: -Math.PI / 2, // Curbside parking bay facing West (-X) along Mountain Blvd
    buildingPos: [16, -53.2],
    buildingRotY: 0,
  },
  {
    id: 'experience',
    order: 4,
    label: 'Experience',
    landmarkName: 'Horizon Tech Plaza',
    accentHex: 0x06b6d4,
    accentCss: '#06B6D4',
    stopPos: [-13.2, -139.2],
    stopHeading: -Math.PI / 2, // Mountain Waterfall Overlook bay facing West (-X) for clean forward exit
    buildingPos: [-13.2, -146.2],
    buildingRotY: 0,
  },
  {
    id: 'projects',
    order: 5,
    label: 'Projects',
    landmarkName: 'Midtown Innovation Hub',
    accentHex: 0x6366f1,
    accentCss: '#6366F1',
    stopPos: [-47.0, -16],
    stopHeading: 0, // Curbside parking bay facing South (+Z) along West Midtown Ave
    buildingPos: [-53.2, -16],
    buildingRotY: Math.PI / 2,
  },
  {
    id: 'skills',
    order: 6,
    label: 'Skills',
    landmarkName: 'Cybernetics Stack Lab',
    accentHex: 0x10b981,
    accentCss: '#10B981',
    stopPos: [-95.2, 109.2],
    stopHeading: Math.PI / 2, // Stadium Concourse bay facing East (+X) for clean forward exit onto Stadium South Rd
    buildingPos: [-95.2, 102.5],
    buildingRotY: 0,
  },
  {
    id: 'contact',
    order: 7,
    label: 'Contact Me',
    landmarkName: 'South Beach Tower',
    accentHex: 0xf43f5e,
    accentCss: '#F43F5E',
    stopPos: [0, 47.0],
    stopHeading: Math.PI / 2, // Curbside parking bay facing East (+X) along Harbor Blvd
    buildingPos: [0, 52.8],
    buildingRotY: Math.PI,
  },
];

/** Closed clockwise waypoints guiding autopilot smoothly around the large 4-lane boulevard */
export const ROAD_LOOP_WAYPOINTS: [number, number][] = [
  [PLAYER_LANE_HALF, 20], // Home Bay Turnoff
  [PLAYER_LANE_HALF, 2], // Beach Road Turnoff (About)
  [PLAYER_LANE_HALF, -PLAYER_LANE_HALF], // NE Corner
  [16, -PLAYER_LANE_HALF], // Education Bay Turnoff
  [0, -PLAYER_LANE_HALF], // Sahyadri Ghat Turnoff (Experience)
  [-PLAYER_LANE_HALF, -PLAYER_LANE_HALF], // NW Corner
  [-PLAYER_LANE_HALF, -16], // Projects Bay Turnoff
  [-PLAYER_LANE_HALF, 40], // Football Stadium Turnoff (Skills)
  [-PLAYER_LANE_HALF, PLAYER_LANE_HALF], // SW Corner
  [0, PLAYER_LANE_HALF], // Contact Bay Turnoff
  [PLAYER_LANE_HALF, PLAYER_LANE_HALF], // SE Corner
];

/**
 * Smooth ground elevation for the Sahyadri Mountain Ghat Highway & Summit Loop:
 * - Strictly scoped to the mountain highway corridor (|x| <= 10.5 on climb, |x| <= 36 on summit)
 *   so surrounding Foothill roads and city blocks remain level at y = 0.
 * - z = -64 -> -115: climbs smoothly from y = 0 to y = 4.2
 * - z = -115 -> -133+: climbs further across the Mountain Summit Loop to flat y = 6.0
 */
export function getDrivableRoadElevation(x: number, z: number): number {
  // Smooth curb-cut ramp onto the Return Parking Lot beside the starting point (x=45.0..54.0, z=6.4..14.2)
  if (x >= 45.0 && x <= 54.0 && z >= 6.4 && z <= 14.2) {
    const ramp = Math.min(1, Math.max(0, (x - 45.0) / 1.2));
    return ramp * 0.17;
  }
  // Smooth ramp up Port Boulevard Gate (z=110.8 -> 104.0) onto Vice Coastal Port Quay (y=0.54) & Finger Piers
  if (x >= 70.0 && x <= 79.4 && z >= 104.0 && z <= 110.8) {
    const t = Math.min(1, Math.max(0, (110.8 - z) / 6.8));
    return t * t * (3 - 2 * t) * 0.54;
  }
  if (x >= 70.0 && x <= 89.0 && z >= 73.5 && z <= 104.5) {
    return 0.54;
  }
  if (
    x > 89.0 &&
    x <= 120.5 &&
    ((z >= 74.8 && z <= 79.6) || (z >= 98.4 && z <= 103.2))
  ) {
    return 0.56;
  }
  if (z >= -64) return 0;
  if (z > -108 && Math.abs(x) > 10.5) return 0;
  if (z <= -108 && Math.abs(x) > 36) return 0;
  if (z >= -115) {
    const t = Math.min(1, (-64 - z) / 51);
    return t * t * (3 - 2 * t) * 4.2;
  }
  const tUpper = Math.min(1, (-115 - z) / 18);
  return 4.2 + tUpper * tUpper * (3 - 2 * tUpper) * 1.8;
}
