import { Compass, MapPin, Navigation, Sparkles, X } from 'lucide-react';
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

// Convert 3D city world coords (x: -115..115, z: -160..135) into SVG viewBox (0..360 x 0..320)
function worldToMap(x: number, z: number): { cx: number; cy: number } {
  const cx = ((x + 118) / 236) * 360;
  const cy = ((z + 165) / 305) * 320;
  return {
    cx: Math.max(14, Math.min(346, cx)),
    cy: Math.max(14, Math.min(306, cy)),
  };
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
  if (!isOpen) return null;

  const playerPt = worldToMap(playerPos.x, playerPos.z);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Interactive City Map"
        className="w-full max-w-4xl rounded-2xl border border-zinc-700 bg-[#0B0F18] text-white shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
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
                Vice Coastal Metropolis · Interactive Radar
              </div>
              <h2 className="text-lg font-bold font-[family-name:var(--font-display)]">
                City District Map ({visitedDistricts.length}/{DISTRICTS.length} Explored)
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

        {/* Body: Interactive SVG City Radar + District Quick-Jump List */}
        <div className="p-5 grid grid-cols-1 lg:grid-cols-12 gap-5 overflow-y-auto">
          <div className="lg:col-span-7 rounded-xl border border-zinc-800 bg-[#070A11] p-3 relative">
            <svg viewBox="0 0 360 320" className="w-full h-auto block rounded-lg">
              {/* Ocean coastline on East */}
              <rect x="284" y="0" width="76" height="320" fill="#07223B" />
              <rect x="276" y="0" width="8" height="320" fill="#B48A5A" opacity="0.55" />

              {/* Sahyadri Mountain Backdrop on North */}
              <polygon points="105,46 180,6 255,46" fill="#182230" stroke="#334155" strokeWidth="1" />
              <text x="180" y="23" textAnchor="middle" fill="#67E8F9" fontSize="7" fontFamily="monospace">
                SAHYADRI WATERFALL
              </text>

              {/* Football Stadium in Southwest */}
              <ellipse
                cx="36"
                cy="268"
                rx="24"
                ry="16"
                fill="#0D2F24"
                stroke="#10B981"
                strokeWidth="1.2"
              />
              <text x="36" y="271" textAnchor="middle" fill="#6EE7B7" fontSize="6.5" fontFamily="monospace">
                STADIUM
              </text>

              {/* Main 4-Lane City Boulevard Loop */}
              <rect
                x="114"
                y="129"
                width="132"
                height="84"
                rx="4"
                fill="#111622"
                stroke="#334155"
                strokeWidth="7"
              />
              <rect
                x="114"
                y="129"
                width="132"
                height="84"
                rx="4"
                fill="none"
                stroke="#F59E0B"
                strokeWidth="1"
                strokeDasharray="4 3"
              />

              {/* Cross Streets & Branch Spurs */}
              <line x1="180" y1="30" x2="180" y2="213" stroke="#334155" strokeWidth="5" />
              <line x1="114" y1="171" x2="296" y2="171" stroke="#334155" strokeWidth="5" />
              <line x1="114" y1="213" x2="114" y2="288" stroke="#334155" strokeWidth="5" />
              <line x1="48" y1="288" x2="118" y2="288" stroke="#334155" strokeWidth="5" />
              <circle cx="296" cy="171" r="14" fill="#111622" stroke="#38BDF8" strokeWidth="2" />

              {/* PVR / Fuel / Smart Bazaar Landmarks */}
              <text x="147" y="150" textAnchor="middle" fill="#94A3B8" fontSize="6.5" fontFamily="monospace">
                PVR CINEMA
              </text>
              <text x="213" y="150" textAnchor="middle" fill="#94A3B8" fontSize="6.5" fontFamily="monospace">
                SMART BAZAAR
              </text>
              <text x="213" y="195" textAnchor="middle" fill="#FBBF24" fontSize="6.5" fontFamily="monospace">
                FUEL PLAZA
              </text>

              {/* District Pins */}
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
                      r={isCurrent ? 9.5 : 7}
                      fill={visited ? d.accentCss : '#1E293B'}
                      stroke="#FFFFFF"
                      strokeWidth={isCurrent ? 2 : 1.2}
                    />
                    <text
                      x={pt.cx}
                      y={pt.cy + 2.5}
                      textAnchor="middle"
                      fill="#FFFFFF"
                      fontSize="6.5"
                      fontWeight="bold"
                      fontFamily="monospace"
                    >
                      {d.order}
                    </text>
                    <text
                      x={pt.cx}
                      y={pt.cy - 10}
                      textAnchor="middle"
                      fill="#F8FAFC"
                      fontSize="7"
                      fontWeight="600"
                    >
                      {d.label}
                    </text>
                  </g>
                );
              })}

              {/* Live Vehicle / Explorer Position */}
              <g transform={`translate(${playerPt.cx}, ${playerPt.cy})`}>
                <circle r="5.5" fill="#F43F5E" stroke="#FFFFFF" strokeWidth="1.5" />
                <text y="-8" textAnchor="middle" fill="#FDA4AF" fontSize="6.5" fontFamily="monospace">
                  YOU
                </text>
              </g>
            </svg>
            <div className="mt-2 flex items-center justify-between text-[11px] font-mono text-zinc-400 px-1">
              <span>Click any numbered pin to autopilot directly there</span>
              <span className="text-rose-400">● Live Position</span>
            </div>
          </div>

          <div className="lg:col-span-5 flex flex-col justify-between gap-4">
            <div className="space-y-2">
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
                        <div className="text-[11px] text-zinc-400 truncate">{d.landmarkName}</div>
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

            <div className="pt-2 border-t border-zinc-800 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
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
