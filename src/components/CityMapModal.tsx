import { useMemo, useState } from 'react';
import {
  Anchor,
  Building2,
  Compass,
  Landmark,
  MapPin,
  Navigation,
  Shield,
  Sparkles,
  Trees,
  X,
} from 'lucide-react';
import { DISTRICTS, DistrictId } from '../city/cityTypes';

interface CityMapModalProps {
  isOpen: boolean;
  onClose: () => void;
  visitedDistricts: DistrictId[];
  activeDistrict: DistrictId | null;
  playerPos: { x: number; z: number };
  onSelectDistrict: (id: DistrictId) => void;
  onStartNightFinale: () => void;
  onReturnParking: () => void;
}

type LandmarkCategory = 'civic' | 'parks_sports' | 'port_coast' | 'commerce';

interface CityLandmark {
  id: string;
  name: string;
  shortLabel?: string;
  category: LandmarkCategory;
  x: number;
  z: number;
  zone: string;
  nearestDistrict: DistrictId;
  labelDx?: number;
  labelDy?: number;
  labelAnchor?: 'start' | 'middle' | 'end';
}

const CATEGORY_META: Record<
  LandmarkCategory,
  { label: string; color: string; badgeBg: string; border: string }
> = {
  civic: {
    label: 'Civic & Emergency',
    color: '#60A5FA',
    badgeBg: 'bg-blue-500/15 text-blue-300',
    border: 'border-blue-500/35',
  },
  parks_sports: {
    label: 'Stadiums & Parks',
    color: '#10B981',
    badgeBg: 'bg-emerald-500/15 text-emerald-300',
    border: 'border-emerald-500/35',
  },
  port_coast: {
    label: 'Port & Coast',
    color: '#22D3EE',
    badgeBg: 'bg-cyan-500/15 text-cyan-300',
    border: 'border-cyan-500/35',
  },
  commerce: {
    label: 'Towers & Shops',
    color: '#F59E0B',
    badgeBg: 'bg-amber-500/15 text-amber-300',
    border: 'border-amber-500/35',
  },
};

const CITY_LANDMARKS: CityLandmark[] = [
  // Civic & Emergency
  {
    id: 'police',
    name: 'VCPD Police Precinct',
    shortLabel: 'POLICE',
    category: 'civic',
    x: -34,
    z: -52.1,
    zone: 'Mountain Blvd North',
    nearestDistrict: 'education',
    labelDx: 0,
    labelDy: -8,
  },
  {
    id: 'motor-pool',
    name: 'VCPD Motor Pool & K9',
    category: 'civic',
    x: -43.6,
    z: -52.4,
    zone: 'Mountain Blvd NW',
    nearestDistrict: 'projects',
  },
  {
    id: 'fire-station',
    name: 'Fire & Rescue Station 07',
    shortLabel: 'FIRE STN',
    category: 'civic',
    x: 31.2,
    z: -54.8,
    zone: 'Mountain Blvd NE',
    nearestDistrict: 'education',
    labelDx: 3,
    labelDy: -8,
  },
  {
    id: 'hospital',
    name: 'City General Hospital',
    shortLabel: 'HOSPITAL',
    category: 'civic',
    x: -47,
    z: 56,
    zone: 'Harbor Blvd West',
    nearestDistrict: 'contact',
    labelDx: -2,
    labelDy: 12,
  },
  {
    id: 'pharmacy',
    name: '24/7 Medical Store & Pharmacy',
    shortLabel: 'MEDICAL',
    category: 'civic',
    x: -17,
    z: 51.5,
    zone: 'Harbor Blvd',
    nearestDistrict: 'contact',
    labelDx: 0,
    labelDy: 12,
  },
  {
    id: 'bank',
    name: 'Apex National Bank & ATM',
    shortLabel: 'BANK',
    category: 'civic',
    x: 17,
    z: 51.5,
    zone: 'Harbor Blvd',
    nearestDistrict: 'contact',
    labelDx: 0,
    labelDy: 12,
  },
  {
    id: 'helipad',
    name: 'Vice Rescue Helipad',
    shortLabel: 'HELIPAD',
    category: 'civic',
    x: 50.5,
    z: -51.5,
    zone: 'Ocean Drive North',
    nearestDistrict: 'education',
    labelDx: 8,
    labelDy: 3,
    labelAnchor: 'start',
  },

  // Stadiums, Gardens & Parks
  {
    id: 'cricket-stadium',
    name: 'Vice International Cricket Stadium',
    shortLabel: 'CRICKET STADIUM',
    category: 'parks_sports',
    x: 0,
    z: 84,
    zone: 'South Sports Complex',
    nearestDistrict: 'contact',
    labelDx: 0,
    labelDy: 24,
  },
  {
    id: 'football-stadium',
    name: 'Vice City Football Stadium',
    shortLabel: 'FOOTBALL',
    category: 'parks_sports',
    x: -84,
    z: 76,
    zone: 'West Stadium Quarter',
    nearestDistrict: 'skills',
    labelDx: 0,
    labelDy: -21,
  },
  {
    id: 'baseball-stadium',
    name: 'Vice Diamond Baseball Stadium',
    shortLabel: 'BASEBALL',
    category: 'parks_sports',
    x: 56.5,
    z: 88,
    zone: 'South Coast',
    nearestDistrict: 'contact',
    labelDx: -4,
    labelDy: 22,
  },
  {
    id: 'botanical-garden',
    name: 'Grand Botanical Garden',
    shortLabel: 'GARDEN',
    category: 'parks_sports',
    x: -48.5,
    z: 88,
    zone: 'Stadium South Loop',
    nearestDistrict: 'skills',
    labelDx: 0,
    labelDy: 18,
  },
  {
    id: 'ocean-garden',
    name: 'Oceanfront Terrace Garden',
    category: 'parks_sports',
    x: 50.6,
    z: 46.8,
    zone: 'Ocean Drive South',
    nearestDistrict: 'home',
  },
  {
    id: 'rose-garden',
    name: 'Downtown Rose Courtyard Garden',
    category: 'parks_sports',
    x: 19,
    z: -19,
    zone: 'NE Midtown',
    nearestDistrict: 'home',
  },
  {
    id: 'civic-park',
    name: 'Civic Park & Basketball Court',
    shortLabel: 'PARK',
    category: 'parks_sports',
    x: -19,
    z: 20,
    zone: 'SW Downtown',
    nearestDistrict: 'projects',
    labelDx: -10,
    labelDy: 10,
  },
  {
    id: 'fountain-skate',
    name: 'Civic Fountain & Skatepark',
    shortLabel: 'FOUNTAIN',
    category: 'parks_sports',
    x: -9.2,
    z: 14,
    zone: 'Downtown Central',
    nearestDistrict: 'contact',
    labelDx: 0,
    labelDy: -7,
  },
  {
    id: 'waterfalls',
    name: 'Sahyadri Mountain Waterfalls',
    shortLabel: 'SAHYADRI WATERFALLS',
    category: 'parks_sports',
    x: 0,
    z: -146,
    zone: 'Mountain Summit',
    nearestDistrict: 'experience',
    labelDx: 0,
    labelDy: -9,
  },

  // Port & Coastal Attractions
  {
    id: 'vice-port',
    name: 'Vice Cargo Port, Cranes & M.V. Horizon Ship',
    shortLabel: 'VICE PORT',
    category: 'port_coast',
    x: 84,
    z: 89,
    zone: 'Port Access Boulevard',
    nearestDistrict: 'contact',
    labelDx: 2,
    labelDy: -21,
  },
  {
    id: 'water-park',
    name: 'Imagicaa Aqua Water Park',
    shortLabel: 'WATER PARK',
    category: 'port_coast',
    x: 73.3,
    z: 58.8,
    zone: 'East Coast Shore',
    nearestDistrict: 'home',
    labelDx: 8,
    labelDy: -17,
    labelAnchor: 'start',
  },
  {
    id: 'ferris-wheel',
    name: 'Vice Eye Ferris Wheel',
    shortLabel: 'FERRIS WHEEL',
    category: 'port_coast',
    x: 52.5,
    z: 61.5,
    zone: 'Harbor Boardwalk',
    nearestDistrict: 'home',
    labelDx: -2,
    labelDy: -10,
  },
  {
    id: 'ocean-pier',
    name: 'Ocean Sunset Pier & Gazebo',
    shortLabel: 'PIER',
    category: 'port_coast',
    x: 99.5,
    z: 20,
    zone: 'East Oceanfront',
    nearestDistrict: 'about',
    labelDx: 0,
    labelDy: -8,
  },
  {
    id: 'tiki-bar',
    name: 'Sunset Beach Tiki Bar',
    category: 'port_coast',
    x: 77.5,
    z: -28,
    zone: 'North Beach',
    nearestDistrict: 'about',
  },

  // Towers, Commerce & Transit
  {
    id: 'mega-tower',
    name: 'Vice Apex Mega Tower',
    shortLabel: 'APEX TOWER',
    category: 'commerce',
    x: -19,
    z: -19,
    zone: 'NW Downtown',
    nearestDistrict: 'projects',
    labelDx: 0,
    labelDy: -12,
  },
  {
    id: 'pvr-cinema',
    name: 'PVR Cinemas IMAX & 4DX',
    shortLabel: 'PVR IMAX',
    category: 'commerce',
    x: -77.5,
    z: 103.2,
    zone: 'SW Entertainment Strip',
    nearestDistrict: 'skills',
    labelDx: 8,
    labelDy: 3,
    labelAnchor: 'start',
  },
  {
    id: 'smart-bazaar',
    name: 'Smart Bazaar Supermarket',
    shortLabel: 'SMART BAZAAR',
    category: 'commerce',
    x: -14.6,
    z: -52.4,
    zone: 'Mountain Blvd North',
    nearestDistrict: 'education',
    labelDx: 0,
    labelDy: 12,
  },
  {
    id: 'metro-hub',
    name: 'Metro Transit Hub & Express Bus',
    shortLabel: 'METRO',
    category: 'commerce',
    x: 29.5,
    z: 52,
    zone: 'Harbor Blvd East',
    nearestDistrict: 'contact',
    labelDx: 6,
    labelDy: 12,
    labelAnchor: 'start',
  },
  {
    id: 'fuel-wash',
    name: 'Sunset Fuel Station & Turbo Car Wash',
    shortLabel: 'FUEL',
    category: 'commerce',
    x: 50.2,
    z: -31,
    zone: 'Ocean Drive North',
    nearestDistrict: 'home',
    labelDx: 8,
    labelDy: 3,
    labelAnchor: 'start',
  },
  {
    id: 'street-market',
    name: 'Downtown Street Market & Food Trucks',
    shortLabel: 'MARKET',
    category: 'commerce',
    x: 19,
    z: 19.5,
    zone: 'SE Downtown',
    nearestDistrict: 'home',
    labelDx: 0,
    labelDy: -11,
  },
  {
    id: 'donut-diner',
    name: 'Donut & Java Diner',
    category: 'commerce',
    x: -52.4,
    z: -53.2,
    zone: 'NW Boulevard Corner',
    nearestDistrict: 'projects',
  },
  {
    id: 'boardwalk-cafe',
    name: 'Boardwalk Espresso Cafe',
    category: 'commerce',
    x: 50,
    z: 34,
    zone: 'Ocean Drive South',
    nearestDistrict: 'home',
  },
  {
    id: 'north-bazaar',
    name: 'North Bazaar Coastal Mart',
    shortLabel: 'NORTH BAZAAR',
    category: 'commerce',
    x: 49.8,
    z: -73,
    zone: 'Ocean Drive North',
    nearestDistrict: 'education',
    labelDx: 8,
    labelDy: 3,
    labelAnchor: 'start',
  },
  {
    id: 'neon-plaza',
    name: 'Neon Sculpture Art Plaza',
    category: 'commerce',
    x: -27.2,
    z: 52,
    zone: 'Harbor Blvd',
    nearestDistrict: 'contact',
  },
  {
    id: 'byte-vertex',
    name: 'Byte Cafe & Vertex Co-Work',
    category: 'commerce',
    x: -52,
    z: 13.5,
    zone: 'West Midtown Strip',
    nearestDistrict: 'projects',
  },
];

// Convert 3D city world coords (x: -118..132, z: -166..144) into SVG viewBox (400 x 340)
function worldToMap(x: number, z: number): { cx: number; cy: number } {
  const cx = ((x + 118) / 250) * 400;
  const cy = ((z + 166) / 310) * 340;
  return {
    cx: Math.max(10, Math.min(390, cx)),
    cy: Math.max(10, Math.min(330, cy)),
  };
}

function getCategoryIcon(cat: LandmarkCategory) {
  switch (cat) {
    case 'civic':
      return Shield;
    case 'parks_sports':
      return Trees;
    case 'port_coast':
      return Anchor;
    case 'commerce':
      return Building2;
  }
}

export function CityMapModal({
  isOpen,
  onClose,
  visitedDistricts,
  activeDistrict,
  playerPos,
  onSelectDistrict,
  onStartNightFinale,
  onReturnParking,
}: CityMapModalProps) {
  const [rightTab, setRightTab] = useState<'districts' | 'landmarks'>('landmarks');
  const [categoryFilter, setCategoryFilter] = useState<LandmarkCategory | 'all'>('all');
  const [focusedLandmarkId, setFocusedLandmarkId] = useState<string | null>(null);

  const visibleLandmarks = useMemo(() => {
    if (categoryFilter === 'all') return CITY_LANDMARKS;
    return CITY_LANDMARKS.filter((lm) => lm.category === categoryFilter);
  }, [categoryFilter]);

  if (!isOpen) return null;

  const playerPt = worldToMap(playerPos.x, playerPos.z);
  const focusedLandmark =
    CITY_LANDMARKS.find((lm) => lm.id === focusedLandmarkId) ?? null;

  // Map geometric anchors derived from real 3D coordinates
  const beachStart = worldToMap(60, -166);
  const oceanStart = worldToMap(87, -166);
  const blvdTL = worldToMap(-40, -40);
  const blvdBR = worldToMap(40, 40);
  const westOuterTop = worldToMap(-105, -89.5);
  const westOuterBot = worldToMap(-105, 115);
  const westColTop = worldToMap(-62, -89.5);
  const westColBot = worldToMap(-62, 115);
  const foothillWStart = worldToMap(-105, -62);
  const foothillWEnd = worldToMap(40, -62);
  const foothillDLeft = worldToMap(-105, -89.5);
  const foothillDL2 = worldToMap(-12, -89.5);
  const foothillDR1 = worldToMap(12, -89.5);
  const foothillDR2 = worldToMap(40, -89.5);
  const ghatBot = worldToMap(0, -40);
  const ghatTop = worldToMap(0, -135);
  const summitTL = worldToMap(-26, -135);
  const summitBR = worldToMap(26, -115);
  const oceanNorthTop = worldToMap(40, -89.5);
  const stadiumLTop = worldToMap(-35.2, 40);
  const stadiumLBot = worldToMap(-35.2, 115);
  const stadiumRBot = worldToMap(40, 115);
  const portRdEnd = worldToMap(74.8, 115);
  const portGateTop = worldToMap(74.8, 104);
  const beachRdEnd = worldToMap(76, 2);
  const beachRdStart = worldToMap(40, 2);

  // Major zone polygons / ovals
  const footballPt = worldToMap(-84, 76);
  const cricketPt = worldToMap(0, 84);
  const baseballPt = worldToMap(56.5, 88);
  const gardenTL = worldToMap(-55, 71.5);
  const gardenBR = worldToMap(-42, 104.5);
  const waterParkTL = worldToMap(61.5, 45.5);
  const waterParkBR = worldToMap(85.5, 72.5);
  const portQuayTL = worldToMap(70, 73.5);
  const portQuayBR = worldToMap(89, 104.5);
  const pier1End = worldToMap(120, 77.2);
  const pier2End = worldToMap(120, 100.8);
  const cargoShipPt = worldToMap(102, 89);
  const tugPt = worldToMap(112, 106);
  const oceanPierStart = worldToMap(84, 20);
  const oceanPierEnd = worldToMap(102, 20);
  const apexTowerPt = worldToMap(-19, -19);
  const civicParkTL = worldToMap(-27, 13);
  const civicParkBR = worldToMap(-11, 27);
  const marketTL = worldToMap(11, 13);
  const marketBR = worldToMap(27, 26);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Interactive City Map"
        className="w-full max-w-5xl rounded-2xl border border-zinc-700 bg-[#0B0F18] text-white shadow-2xl overflow-hidden flex flex-col max-h-[92vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-4 border-b border-zinc-800 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-[#151B2B] border border-sky-500/40 flex items-center justify-center text-sky-400">
              <Compass className="w-4 h-4" />
            </div>
            <div>
              <div className="text-[11px] font-mono uppercase tracking-wider text-amber-400">
                Vice Coastal Metropolis · Full City Radar
              </div>
              <h2 className="text-lg font-bold font-[family-name:var(--font-display)]">
                City Map & Landmarks ({visitedDistricts.length}/{DISTRICTS.length} Districts ·{' '}
                {CITY_LANDMARKS.length} Locations)
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close city map"
            className="w-9 h-9 rounded-lg border border-zinc-700 bg-zinc-900 text-zinc-300 hover:text-white hover:border-zinc-500 inline-flex items-center justify-center transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 grid grid-cols-1 lg:grid-cols-12 gap-5 overflow-y-auto">
          {/* Left: Interactive Radar SVG */}
          <div className="lg:col-span-7 rounded-xl border border-zinc-800 bg-[#070A11] p-3 flex flex-col justify-between">
            <div>
              <svg viewBox="0 0 400 340" className="w-full h-auto block rounded-lg bg-[#080C15]">
                {/* Ocean & Sandy Coastline */}
                <rect
                  x={oceanStart.cx}
                  y="0"
                  width={400 - oceanStart.cx}
                  height="340"
                  fill="#06223C"
                />
                <rect
                  x={beachStart.cx}
                  y="0"
                  width={oceanStart.cx - beachStart.cx}
                  height="340"
                  fill="#9C784E"
                  opacity="0.38"
                />
                {/* Subtle ocean wave lines */}
                <path
                  d={`M ${oceanStart.cx + 12} 40 Q ${oceanStart.cx + 22} 55 ${oceanStart.cx + 12} 70 M ${oceanStart.cx + 28} 150 Q ${oceanStart.cx + 38} 168 ${oceanStart.cx + 28} 186 M ${oceanStart.cx + 20} 298 Q ${oceanStart.cx + 30} 312 ${oceanStart.cx + 20} 326`}
                  stroke="#0EA5E9"
                  strokeOpacity="0.25"
                  strokeWidth="1.2"
                  fill="none"
                />

                {/* Sahyadri Mountain Ridge & 3 Waterfalls */}
                <polygon
                  points="92,48 145,10 189,4 235,10 286,48"
                  fill="#172332"
                  stroke="#334155"
                  strokeWidth="1"
                />
                {[-18, 0, 18].map((wx) => {
                  const p = worldToMap(wx, -146);
                  return (
                    <line
                      key={wx}
                      x1={p.cx}
                      y1={p.cy - 9}
                      x2={p.cx}
                      y2={p.cy + 4}
                      stroke="#38BDF8"
                      strokeWidth="2.4"
                      strokeLinecap="round"
                      opacity="0.85"
                    />
                  );
                })}

                {/* Major Park, Garden, Water Park, Port & Stadium Footprints */}
                {/* Botanical Garden */}
                <rect
                  x={gardenTL.cx}
                  y={gardenTL.cy}
                  width={gardenBR.cx - gardenTL.cx}
                  height={gardenBR.cy - gardenTL.cy}
                  rx="3"
                  fill="#0B3325"
                  stroke="#10B981"
                  strokeWidth="1"
                  opacity="0.9"
                />
                {/* Civic Park & Market */}
                <rect
                  x={civicParkTL.cx}
                  y={civicParkTL.cy}
                  width={civicParkBR.cx - civicParkTL.cx}
                  height={civicParkBR.cy - civicParkTL.cy}
                  rx="2.5"
                  fill="#0D3124"
                  stroke="#22C55E"
                  strokeWidth="0.9"
                />
                <rect
                  x={marketTL.cx}
                  y={marketTL.cy}
                  width={marketBR.cx - marketTL.cx}
                  height={marketBR.cy - marketTL.cy}
                  rx="2.5"
                  fill="#291E12"
                  stroke="#F59E0B"
                  strokeWidth="0.8"
                  opacity="0.85"
                />
                {/* Vice Apex Tower Footprint */}
                <rect
                  x={apexTowerPt.cx - 8}
                  y={apexTowerPt.cy - 8}
                  width="16"
                  height="16"
                  rx="2"
                  fill="#1D2740"
                  stroke="#F59E0B"
                  strokeWidth="1.2"
                />

                {/* Football, Cricket & Baseball Stadiums */}
                <ellipse
                  cx={footballPt.cx}
                  cy={footballPt.cy}
                  rx="22"
                  ry="16"
                  fill="#0D3426"
                  stroke="#10B981"
                  strokeWidth="1.3"
                />
                <ellipse
                  cx={cricketPt.cx}
                  cy={cricketPt.cy}
                  rx="24"
                  ry="19"
                  fill="#0D3426"
                  stroke="#22C55E"
                  strokeWidth="1.3"
                />
                <path
                  d={`M ${baseballPt.cx - 12} ${baseballPt.cy + 10} L ${baseballPt.cx - 13} ${baseballPt.cy - 10} Q ${baseballPt.cx} ${baseballPt.cy - 20} ${baseballPt.cx + 13} ${baseballPt.cy - 10} L ${baseballPt.cx + 12} ${baseballPt.cy + 10} Z`}
                  fill="#123428"
                  stroke="#34D399"
                  strokeWidth="1.2"
                />

                {/* Imagicaa Aqua Water Park Footprint */}
                <rect
                  x={waterParkTL.cx}
                  y={waterParkTL.cy}
                  width={waterParkBR.cx - waterParkTL.cx}
                  height={waterParkBR.cy - waterParkTL.cy}
                  rx="4"
                  fill="#0B354D"
                  stroke="#22D3EE"
                  strokeWidth="1.2"
                />
                <circle
                  cx={(waterParkTL.cx + waterParkBR.cx) / 2 + 4}
                  cy={(waterParkTL.cy + waterParkBR.cy) / 2 + 2}
                  r="6"
                  fill="#0EA5E9"
                  opacity="0.4"
                />

                {/* Vice Coastal Port Quay, Finger Piers, Cargo Ship & Tugboat */}
                <rect
                  x={portQuayTL.cx}
                  y={portQuayTL.cy}
                  width={portQuayBR.cx - portQuayTL.cx}
                  height={portQuayBR.cy - portQuayTL.cy}
                  rx="2"
                  fill="#293548"
                  stroke="#94A3B8"
                  strokeWidth="1"
                />
                <line
                  x1={portQuayBR.cx}
                  y1={pier1End.cy}
                  x2={pier1End.cx}
                  y2={pier1End.cy}
                  stroke="#94A3B8"
                  strokeWidth="3.2"
                />
                <line
                  x1={portQuayBR.cx}
                  y1={pier2End.cy}
                  x2={pier2End.cx}
                  y2={pier2End.cy}
                  stroke="#94A3B8"
                  strokeWidth="3.2"
                />
                {/* Moored Cargo Ship hull + containers */}
                <polygon
                  points={`${cargoShipPt.cx - 16},${cargoShipPt.cy - 4.5} ${cargoShipPt.cx + 14},${cargoShipPt.cy - 4.5} ${cargoShipPt.cx + 21},${cargoShipPt.cy} ${cargoShipPt.cx + 14},${cargoShipPt.cy + 4.5} ${cargoShipPt.cx - 16},${cargoShipPt.cy + 4.5}`}
                  fill="#B91C1C"
                  stroke="#F8FAFC"
                  strokeWidth="0.7"
                />
                <rect
                  x={cargoShipPt.cx - 9}
                  y={cargoShipPt.cy - 2.5}
                  width="16"
                  height="5"
                  fill="#38BDF8"
                  opacity="0.85"
                />
                {/* Harbor Tugboat */}
                <ellipse
                  cx={tugPt.cx}
                  cy={tugPt.cy}
                  rx="4.5"
                  ry="2.2"
                  fill="#F59E0B"
                />
                {/* Ocean Pier */}
                <line
                  x1={oceanPierStart.cx}
                  y1={oceanPierStart.cy}
                  x2={oceanPierEnd.cx}
                  y2={oceanPierEnd.cy}
                  stroke="#D97706"
                  strokeWidth="3"
                />

                {/* Complete Connected City Road Network */}
                <g stroke="#293446" strokeLinecap="round" strokeLinejoin="round" fill="none">
                  {/* West Outer & West Collector Avenues */}
                  <line
                    x1={westOuterTop.cx}
                    y1={westOuterTop.cy}
                    x2={westOuterBot.cx}
                    y2={westOuterBot.cy}
                    strokeWidth="4"
                  />
                  <line
                    x1={westColTop.cx}
                    y1={westColTop.cy}
                    x2={westColBot.cx}
                    y2={westColBot.cy}
                    strokeWidth="4"
                  />
                  {/* West Cross-streets */}
                  {[-40, 0, 40].map((wz) => {
                    const p1 = worldToMap(-105, wz);
                    const p2 = worldToMap(-40, wz);
                    return (
                      <line
                        key={wz}
                        x1={p1.cx}
                        y1={p1.cy}
                        x2={p2.cx}
                        y2={p2.cy}
                        strokeWidth="4"
                      />
                    );
                  })}
                  {/* Foothill Ave, Foothill Drive & Mountain Summit Loop */}
                  <line
                    x1={foothillWStart.cx}
                    y1={foothillWStart.cy}
                    x2={foothillWEnd.cx}
                    y2={foothillWEnd.cy}
                    strokeWidth="4"
                  />
                  <line
                    x1={foothillDLeft.cx}
                    y1={foothillDLeft.cy}
                    x2={foothillDL2.cx}
                    y2={foothillDL2.cy}
                    strokeWidth="3.8"
                  />
                  <line
                    x1={foothillDR1.cx}
                    y1={foothillDR1.cy}
                    x2={foothillDR2.cx}
                    y2={foothillDR2.cy}
                    strokeWidth="3.8"
                  />
                  <line
                    x1={oceanNorthTop.cx}
                    y1={oceanNorthTop.cy}
                    x2={blvdBR.cx}
                    y2={blvdTL.cy}
                    strokeWidth="4"
                  />
                  <line
                    x1={ghatBot.cx}
                    y1={ghatBot.cy}
                    x2={ghatTop.cx}
                    y2={ghatTop.cy}
                    strokeWidth="4.8"
                  />
                  <rect
                    x={summitTL.cx}
                    y={summitTL.cy}
                    width={summitBR.cx - summitTL.cx}
                    height={summitBR.cy - summitTL.cy}
                    rx="3"
                    strokeWidth="4.2"
                  />
                  {/* Stadium South Loop + Port Access Boulevard + Gate Ramp */}
                  <line
                    x1={stadiumLTop.cx}
                    y1={stadiumLTop.cy}
                    x2={stadiumLBot.cx}
                    y2={stadiumLBot.cy}
                    strokeWidth="4"
                  />
                  <line
                    x1={blvdBR.cx}
                    y1={blvdBR.cy}
                    x2={stadiumRBot.cx}
                    y2={stadiumRBot.cy}
                    strokeWidth="4"
                  />
                  <line
                    x1={westOuterBot.cx}
                    y1={westOuterBot.cy}
                    x2={portRdEnd.cx}
                    y2={portRdEnd.cy}
                    strokeWidth="4.4"
                  />
                  <line
                    x1={portRdEnd.cx}
                    y1={portRdEnd.cy}
                    x2={portGateTop.cx}
                    y2={portGateTop.cy}
                    strokeWidth="4.5"
                  />
                  {/* Beach Road & Circle */}
                  <line
                    x1={beachRdStart.cx}
                    y1={beachRdStart.cy}
                    x2={beachRdEnd.cx}
                    y2={beachRdEnd.cy}
                    strokeWidth="4.5"
                  />
                  <circle cx={beachRdEnd.cx} cy={beachRdEnd.cy} r="6.5" fill="#111622" stroke="#38BDF8" strokeWidth="1.5" />
                  {/* Downtown Cross Streets */}
                  <line
                    x1={worldToMap(0, -40).cx}
                    y1={worldToMap(0, -40).cy}
                    x2={worldToMap(0, 40).cx}
                    y2={worldToMap(0, 40).cy}
                    strokeWidth="4.2"
                  />
                  <line
                    x1={worldToMap(-40, 0).cx}
                    y1={worldToMap(-40, 0).cy}
                    x2={worldToMap(40, 0).cx}
                    y2={worldToMap(40, 0).cy}
                    strokeWidth="4.2"
                  />
                  {/* Main 4-Lane City Boulevard Loop */}
                  <rect
                    x={blvdTL.cx}
                    y={blvdTL.cy}
                    width={blvdBR.cx - blvdTL.cx}
                    height={blvdBR.cy - blvdTL.cy}
                    rx="3"
                    stroke="#3B475C"
                    strokeWidth="6.5"
                  />
                </g>

                {/* Amber Boulevard Centerline Dashes */}
                <rect
                  x={blvdTL.cx}
                  y={blvdTL.cy}
                  width={blvdBR.cx - blvdTL.cx}
                  height={blvdBR.cy - blvdTL.cy}
                  rx="3"
                  fill="none"
                  stroke="#F59E0B"
                  strokeWidth="0.9"
                  strokeDasharray="4 3"
                  opacity="0.85"
                />

                {/* All City Landmarks & Buildings */}
                {visibleLandmarks.map((lm) => {
                  const pt = worldToMap(lm.x, lm.z);
                  const meta = CATEGORY_META[lm.category];
                  const isFocused = focusedLandmarkId === lm.id;
                  return (
                    <g
                      key={lm.id}
                      className="cursor-pointer"
                      onMouseEnter={() => setFocusedLandmarkId(lm.id)}
                      onClick={() => setFocusedLandmarkId(lm.id)}
                    >
                      {isFocused && (
                        <circle
                          cx={pt.cx}
                          cy={pt.cy}
                          r="9"
                          fill={meta.color}
                          fillOpacity="0.22"
                          stroke={meta.color}
                          strokeWidth="1.2"
                        />
                      )}
                      <rect
                        x={pt.cx - 2.7}
                        y={pt.cy - 2.7}
                        width="5.4"
                        height="5.4"
                        rx="1.2"
                        transform={`rotate(45 ${pt.cx} ${pt.cy})`}
                        fill={meta.color}
                        stroke="#090D16"
                        strokeWidth="0.9"
                      />
                      {lm.shortLabel && (
                        <text
                          x={pt.cx + (lm.labelDx ?? 0)}
                          y={pt.cy + (lm.labelDy ?? -7)}
                          textAnchor={lm.labelAnchor ?? 'middle'}
                          fill={isFocused ? '#FFFFFF' : '#CBD5E1'}
                          fontSize={isFocused ? '6.4' : '5.4'}
                          fontWeight={isFocused ? '700' : '600'}
                          fontFamily="monospace"
                          style={{ pointerEvents: 'none' }}
                        >
                          {lm.shortLabel}
                        </text>
                      )}
                    </g>
                  );
                })}

                {/* 7 Numbered Portfolio District Pins */}
                {DISTRICTS.map((d) => {
                  const pt = worldToMap(d.stopPos[0], d.stopPos[1]);
                  const visited = visitedDistricts.includes(d.id);
                  const isCurrent = activeDistrict === d.id;
                  return (
                    <g
                      key={d.id}
                      className="cursor-pointer"
                      onClick={() => {
                        onSelectDistrict(d.id);
                        onClose();
                      }}
                    >
                      <circle
                        cx={pt.cx}
                        cy={pt.cy}
                        r={isCurrent ? 8.5 : 6.6}
                        fill={visited ? d.accentCss : '#1E293B'}
                        stroke="#FFFFFF"
                        strokeWidth={isCurrent ? 1.8 : 1.1}
                      />
                      <text
                        x={pt.cx}
                        y={pt.cy + 2.2}
                        textAnchor="middle"
                        fill="#FFFFFF"
                        fontSize="6"
                        fontWeight="bold"
                        fontFamily="monospace"
                      >
                        {d.order}
                      </text>
                      <text
                        x={pt.cx}
                        y={pt.cy - 8.5}
                        textAnchor="middle"
                        fill="#FFFFFF"
                        fontSize="6.4"
                        fontWeight="700"
                      >
                        {d.label}
                      </text>
                    </g>
                  );
                })}

                {/* Live Vehicle / Explorer Position */}
                <g transform={`translate(${playerPt.cx}, ${playerPt.cy})`}>
                  <circle r="5" fill="#F43F5E" stroke="#FFFFFF" strokeWidth="1.4" />
                  <text
                    y="-7.5"
                    textAnchor="middle"
                    fill="#FDA4AF"
                    fontSize="6.2"
                    fontWeight="bold"
                    fontFamily="monospace"
                  >
                    YOU
                  </text>
                </g>
              </svg>
            </div>

            {/* Category Legend + Active Landmark Readout */}
            <div className="mt-2.5 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2 px-1 text-[10px] font-mono">
                <div className="flex flex-wrap items-center gap-3">
                  {(Object.keys(CATEGORY_META) as LandmarkCategory[]).map((cat) => (
                    <span key={cat} className="inline-flex items-center gap-1.5 text-zinc-300">
                      <span
                        className="w-2.5 h-2.5 inline-block rotate-45 rounded-[1px]"
                        style={{ backgroundColor: CATEGORY_META[cat].color }}
                      />
                      {CATEGORY_META[cat].label}
                    </span>
                  ))}
                </div>
                <span className="text-rose-400">● Live You</span>
              </div>

              <div className="rounded-lg border border-zinc-800 bg-[#0D1320] px-3 py-2 flex items-center justify-between gap-2 text-xs">
                {focusedLandmark ? (
                  <>
                    <div className="min-w-0">
                      <span
                        className={`inline-block mr-2 px-1.5 py-0.5 rounded text-[10px] font-mono ${CATEGORY_META[focusedLandmark.category].badgeBg}`}
                      >
                        {CATEGORY_META[focusedLandmark.category].label}
                      </span>
                      <span className="font-semibold text-white">{focusedLandmark.name}</span>
                      <span className="text-zinc-400 ml-2 text-[11px]">
                        · {focusedLandmark.zone}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        onSelectDistrict(focusedLandmark.nearestDistrict);
                        onClose();
                      }}
                      className="shrink-0 px-2.5 py-1 rounded-md bg-sky-500/20 border border-sky-400/40 text-sky-300 hover:bg-sky-500/30 text-[11px] font-semibold transition-colors"
                    >
                      Drive Near
                    </button>
                  </>
                ) : (
                  <span className="text-zinc-400 text-[11px] font-mono">
                    Hover or select any diamond landmark pin to inspect · Click numbered pins to autopilot
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Right Panel: Toggle between All City Landmarks & 7 Portfolio Districts */}
          <div className="lg:col-span-5 flex flex-col justify-between gap-3 min-h-0">
            <div className="flex flex-col gap-2.5 min-h-0 flex-1">
              <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-[#070A11] border border-zinc-800 shrink-0">
                <button
                  type="button"
                  onClick={() => setRightTab('landmarks')}
                  className={`py-1.5 px-2.5 rounded-lg text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors ${
                    rightTab === 'landmarks'
                      ? 'bg-[#171E30] text-white border border-zinc-700'
                      : 'text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  <Landmark className="w-3.5 h-3.5 text-cyan-400" />
                  <span>City Landmarks ({CITY_LANDMARKS.length})</span>
                </button>
                <button
                  type="button"
                  onClick={() => setRightTab('districts')}
                  className={`py-1.5 px-2.5 rounded-lg text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors ${
                    rightTab === 'districts'
                      ? 'bg-[#171E30] text-white border border-zinc-700'
                      : 'text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  <MapPin className="w-3.5 h-3.5 text-amber-400" />
                  <span>Portfolio Stops ({DISTRICTS.length})</span>
                </button>
              </div>

              {rightTab === 'landmarks' ? (
                <>
                  {/* Category Filter Pills */}
                  <div className="flex flex-wrap gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => setCategoryFilter('all')}
                      className={`px-2.5 py-1 rounded-md text-[11px] font-mono border transition-colors ${
                        categoryFilter === 'all'
                          ? 'bg-zinc-800 border-zinc-500 text-white'
                          : 'bg-[#0E131F] border-zinc-800 text-zinc-400 hover:text-zinc-200'
                      }`}
                    >
                      All ({CITY_LANDMARKS.length})
                    </button>
                    {(Object.keys(CATEGORY_META) as LandmarkCategory[]).map((cat) => (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setCategoryFilter(cat)}
                        className={`px-2.5 py-1 rounded-md text-[11px] font-mono border transition-colors ${
                          categoryFilter === cat
                            ? `bg-[#161E31] ${CATEGORY_META[cat].border} text-white`
                            : 'bg-[#0E131F] border-zinc-800 text-zinc-400 hover:text-zinc-200'
                        }`}
                      >
                        {CATEGORY_META[cat].label.split(' ')[0]}
                      </button>
                    ))}
                  </div>

                  {/* Scrollable Landmark Directory */}
                  <div className="space-y-1.5 overflow-y-auto pr-1 max-h-[340px]">
                    {visibleLandmarks.map((lm) => {
                      const meta = CATEGORY_META[lm.category];
                      const Icon = getCategoryIcon(lm.category);
                      const isFocused = focusedLandmarkId === lm.id;
                      return (
                        <div
                          key={lm.id}
                          onMouseEnter={() => setFocusedLandmarkId(lm.id)}
                          onClick={() => setFocusedLandmarkId(lm.id)}
                          className={`flex items-center justify-between gap-2.5 px-3 py-2 rounded-xl border cursor-pointer transition-colors ${
                            isFocused
                              ? 'bg-[#171E30] border-white/40 text-white'
                              : 'bg-[#111623] border-zinc-800 hover:border-zinc-600 text-zinc-200'
                          }`}
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <span
                              className="w-6 h-6 rounded-md flex items-center justify-center shrink-0"
                              style={{ backgroundColor: `${meta.color}22`, color: meta.color }}
                            >
                              <Icon className="w-3.5 h-3.5" />
                            </span>
                            <div className="min-w-0">
                              <div className="text-xs font-semibold truncate">{lm.name}</div>
                              <div className="text-[10px] text-zinc-400 truncate">{lm.zone}</div>
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onSelectDistrict(lm.nearestDistrict);
                              onClose();
                            }}
                            className="shrink-0 px-2 py-1 rounded-md border border-zinc-700 bg-zinc-900 hover:border-sky-400/60 hover:text-sky-300 text-[10px] font-mono text-zinc-300 transition-colors"
                          >
                            Drive
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </>
              ) : (
                <div className="space-y-2 overflow-y-auto pr-1 max-h-[380px]">
                  {DISTRICTS.map((d) => {
                    const visited = visitedDistricts.includes(d.id);
                    const isCurrent = activeDistrict === d.id;
                    return (
                      <button
                        key={d.id}
                        type="button"
                        onClick={() => {
                          onSelectDistrict(d.id);
                          onClose();
                        }}
                        className={`w-full flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl border text-left transition-colors ${
                          isCurrent
                            ? 'bg-[#171E30] border-white/40 text-white'
                            : 'bg-[#111623] border-zinc-800 hover:border-zinc-600 text-zinc-200'
                        }`}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <span
                            className="w-6 h-6 rounded-md font-mono text-[11px] font-bold flex items-center justify-center shrink-0 text-white"
                            style={{ backgroundColor: d.accentCss }}
                          >
                            0{d.order}
                          </span>
                          <div className="min-w-0">
                            <div className="text-sm font-semibold truncate">{d.label}</div>
                            <div className="text-[11px] text-zinc-400 truncate">
                              {d.landmarkName}
                            </div>
                          </div>
                        </div>
                        <span className="text-[11px] font-mono shrink-0 text-zinc-400 inline-flex items-center gap-1">
                          {visited ? (
                            <span className="text-emerald-400">Visited</span>
                          ) : (
                            <>
                              <MapPin className="w-3 h-3" />
                              <span>Drive</span>
                            </>
                          )}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="pt-2 border-t border-zinc-800 grid grid-cols-1 sm:grid-cols-2 gap-2.5 shrink-0">
              <button
                type="button"
                onClick={() => {
                  onReturnParking();
                  onClose();
                }}
                className="inline-flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-xl border border-zinc-700 bg-zinc-900 hover:bg-zinc-800 text-xs font-semibold text-zinc-100 transition-colors"
              >
                <Navigation className="w-3.5 h-3.5 text-emerald-400" />
                <span>Park at Start Lot</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onStartNightFinale();
                }}
                className="inline-flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-xl bg-gradient-to-r from-rose-600 to-amber-500 hover:from-rose-500 hover:to-amber-400 text-xs font-semibold text-white transition-all"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>Night City Finale</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
