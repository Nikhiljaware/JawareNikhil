import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { ArrowDown, ArrowUpRight, ChevronDown, ChevronUp, SlidersHorizontal } from 'lucide-react';
import { PortfolioData, ProjectCaseStudy } from '../types/portfolio';
import { createProceduralTextures } from '../three/proceduralTextures';
import {
  createCentralWorkbench,
  createProjectStation,
  ExplodablePart,
  StationBuildResult,
} from '../three/buildPortfolioModels';

export type StudioTheme = 'daylight' | 'obsidian' | 'blueprint';

interface CameraPreset {
  id: string;
  label: string;
  position: [number, number, number];
  target: [number, number, number];
}

const CAMERA_PRESETS: CameraPreset[] = [
  { id: 'overview', label: 'Studio Overview', position: [7.8, 5.2, 8.6], target: [0, 0.9, 0] },
  { id: 'metro-pulse', label: '01. MetroPulse', position: [3.6, 2.7, 7.6], target: [0, 0.85, 4.4] },
  { id: 'doccraft-sandbox', label: '02. DocCraft', position: [7.6, 2.8, 3.2], target: [4.4, 0.9, 0] },
  { id: 'cadence-align', label: '03. Cadence', position: [2.8, 2.7, -7.8], target: [0, 0.8, -4.4] },
  { id: 'hostel-ledger', label: '04. SplitLedger', position: [-7.8, 2.9, 3.0], target: [-4.4, 0.85, 0] },
];

const STATION_PLACEMENTS: { id: string; pos: [number, number, number]; rotY: number }[] = [
  { id: 'metro-pulse', pos: [0, 0, 4.4], rotY: 0 },
  { id: 'doccraft-sandbox', pos: [4.4, 0, 0], rotY: -Math.PI / 2 },
  { id: 'cadence-align', pos: [0, 0, -4.4], rotY: Math.PI },
  { id: 'hostel-ledger', pos: [-4.4, 0, 0], rotY: Math.PI / 2 },
];

const THEME_CONFIG: Record<
  StudioTheme,
  { label: string; bgHex: number; swatch: string; darkUi: boolean }
> = {
  daylight: { label: 'Daylight', bgHex: 0xeef1f5, swatch: '#EEF1F5', darkUi: false },
  obsidian: { label: 'Obsidian', bgHex: 0x0b0e14, swatch: '#0B0E14', darkUi: true },
  blueprint: { label: 'Blueprint', bgHex: 0x071836, swatch: '#071836', darkUi: true },
};

// Module-scope reusable math helpers (Zero GC in tick loop)
const _rayMouse = new THREE.Vector2();
const _targetCamPos = new THREE.Vector3();
const _targetCamLook = new THREE.Vector3();
const _bgTargetColor = new THREE.Color();
const _tmpVec = new THREE.Vector3();
const _shuttlePos = new THREE.Vector3();
const _shuttleNext = new THREE.Vector3();

function detectSoftwareWebGL(): boolean {
  try {
    const probeCanvas = document.createElement('canvas');
    const gl = probeCanvas.getContext('webgl2');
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

interface Portfolio3DCanvasProps {
  portfolio: PortfolioData;
  onSelectProject: (project: ProjectCaseStudy) => void;
  onOpenCustomize: () => void;
}

export function Portfolio3DCanvas({
  portfolio,
  onSelectProject,
  onOpenCustomize,
}: Portfolio3DCanvasProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);

  const [activePresetId, setActivePresetId] = useState<string>('overview');
  const [hoveredProjectId, setHoveredProjectId] = useState<string | null>(null);
  const [explodeAmount, setExplodeAmount] = useState<number>(0);
  const [studioTheme, setStudioTheme] = useState<StudioTheme>('daylight');
  const [isDockOpen, setIsDockOpen] = useState<boolean>(true);
  const [contextLost, setContextLost] = useState<boolean>(false);

  // Mutable refs for WebGL loop synchronization without tearing down canvas
  const explodeTargetRef = useRef<number>(0);
  const explodeCurrentRef = useRef<number>(0);
  const themeTargetRef = useRef<StudioTheme>('daylight');
  const transitionActiveRef = useRef<boolean>(false);
  const presetGoalPosRef = useRef<THREE.Vector3>(new THREE.Vector3(7.8, 5.2, 8.6));
  const presetGoalTargetRef = useRef<THREE.Vector3>(new THREE.Vector3(0, 0.9, 0));
  const selectProjectRef = useRef(onSelectProject);
  const projectsRef = useRef(portfolio.projects);

  useEffect(() => {
    selectProjectRef.current = onSelectProject;
    projectsRef.current = portfolio.projects;
  }, [onSelectProject, portfolio.projects]);

  useEffect(() => {
    explodeTargetRef.current = explodeAmount / 100;
  }, [explodeAmount]);

  useEffect(() => {
    themeTargetRef.current = studioTheme;
  }, [studioTheme]);

  // Keyboard shortcut 'H' to collapse/expand bottom dock
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.key.toLowerCase() === 'h' &&
        !(e.target instanceof HTMLInputElement) &&
        !(e.target instanceof HTMLTextAreaElement)
      ) {
        setIsDockOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const triggerPresetFlight = (presetId: string) => {
    const preset = CAMERA_PRESETS.find((p) => p.id === presetId) ?? CAMERA_PRESETS[0];
    setActivePresetId(preset.id);
    presetGoalPosRef.current.set(...preset.position);
    presetGoalTargetRef.current.set(...preset.target);
    transitionActiveRef.current = true;
  };

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;

    const isSoftwareGl = detectSoftwareWebGL();
    const width = mount.clientWidth || window.innerWidth;
    const height = mount.clientHeight || 600;

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    mount.appendChild(renderer.domElement);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setContextLost(true);
    };
    const onContextRestored = () => {
      setContextLost(false);
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

    const scene = new THREE.Scene();
    const initialBg = new THREE.Color(THEME_CONFIG.daylight.bgHex);
    scene.background = initialBg;
    scene.fog = new THREE.FogExp2(THEME_CONFIG.daylight.bgHex, 0.026);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmremGenerator.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    roomEnv.dispose();
    pmremGenerator.dispose();

    const camera = new THREE.PerspectiveCamera(44, width / height, 0.1, 120);
    camera.position.set(7.8, 5.2, 8.6);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.minDistance = 3.6;
    controls.maxDistance = 18;
    controls.maxPolarAngle = Math.PI / 2 - 0.06;
    controls.target.set(0, 0.9, 0);

    controls.addEventListener('start', () => {
      transitionActiveRef.current = false;
    });

    // Studio 3-Point + Warm/Cool Hemisphere Lighting Rig (<= 1 shadow caster)
    const hemiLight = new THREE.HemisphereLight(0xdbeafe, 0x334155, 0.75);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff7ed, 1.85);
    keyLight.position.set(7, 12, 8);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.width = 1024;
    keyLight.shadow.mapSize.height = 1024;
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 34;
    keyLight.shadow.camera.left = -10;
    keyLight.shadow.camera.right = 10;
    keyLight.shadow.camera.top = 10;
    keyLight.shadow.camera.bottom = -10;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x60a5fa, 0.9);
    rimLight.position.set(-8, 6, -7);
    scene.add(rimLight);

    // Procedural Textures
    const textures = createProceduralTextures(renderer.capabilities.getMaxAnisotropy());

    // Infinite Horizon Floor Plane (grounded cleanly at y = -0.005)
    const groundMat = new THREE.MeshStandardMaterial({
      color: 0xdce1e8,
      roughness: 0.88,
      metalness: 0.05,
    });
    const ground = new THREE.Mesh(new THREE.CircleGeometry(36, 64), groundMat);
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -0.005;
    ground.receiveShadow = true;
    scene.add(ground);

    // Central Engineering Workbench + Gantry
    const workbench = createCentralWorkbench(textures);
    scene.add(workbench.group);

    // 4 Interactive Project Stations positioned radially
    const allExplodables: ExplodablePart[] = [...workbench.explodableParts];
    const stationEntries: StationBuildResult[] = [];
    const hitBoxes: THREE.Mesh[] = [];

    STATION_PLACEMENTS.forEach((placement) => {
      const built = createProjectStation(placement.id, textures, isSoftwareGl);
      built.group.position.set(...placement.pos);
      built.group.rotation.y = placement.rotY;
      scene.add(built.group);
      allExplodables.push(...built.explodableParts);
      stationEntries.push(built);
      hitBoxes.push(built.hitBox);
    });

    // Connecting Floor Conduit Cables from Central Plinth to 4 Stations
    const conduitMat = new THREE.MeshStandardMaterial({
      color: 0x2563eb,
      roughness: 0.35,
      metalness: 0.5,
    });
    STATION_PLACEMENTS.forEach((placement) => {
      const start = new THREE.Vector3(placement.pos[0] * 0.42, 0.05, placement.pos[2] * 0.42);
      const end = new THREE.Vector3(placement.pos[0] * 0.74, 0.05, placement.pos[2] * 0.74);
      const curve = new THREE.CatmullRomCurve3([start, end]);
      const cable = new THREE.Mesh(new THREE.TubeGeometry(curve, 8, 0.035, 8, false), conduitMat);
      scene.add(cable);
    });

    // Pre-compile shaders on GPU devices
    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Throttled Raycasting on Layer 1
    const raycaster = new THREE.Raycaster();
    raycaster.layers.set(1);
    let lastHoverCheck = 0;

    const updateRayCoords = (clientX: number, clientY: number) => {
      const rect = renderer.domElement.getBoundingClientRect();
      _rayMouse.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      _rayMouse.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    };

    const onPointerMove = (e: PointerEvent) => {
      const now = performance.now();
      if (now - lastHoverCheck < 50) return;
      lastHoverCheck = now;
      updateRayCoords(e.clientX, e.clientY);
      raycaster.setFromCamera(_rayMouse, camera);
      const hits = raycaster.intersectObjects(hitBoxes, false);
      if (hits.length > 0) {
        const pid = String(hits[0].object.userData.projectId ?? '');
        setHoveredProjectId(pid);
        renderer.domElement.style.cursor = 'pointer';
      } else {
        setHoveredProjectId(null);
        renderer.domElement.style.cursor = 'grab';
      }
    };

    let pointerDownPos = { x: 0, y: 0 };
    const onPointerDown = (e: PointerEvent) => {
      pointerDownPos = { x: e.clientX, y: e.clientY };
    };

    const onPointerUp = (e: PointerEvent) => {
      const dx = e.clientX - pointerDownPos.x;
      const dy = e.clientY - pointerDownPos.y;
      if (dx * dx + dy * dy > 36) return; // Ignore orbit drags
      updateRayCoords(e.clientX, e.clientY);
      raycaster.setFromCamera(_rayMouse, camera);
      const hits = raycaster.intersectObjects(hitBoxes, false);
      if (hits.length > 0) {
        const pid = String(hits[0].object.userData.projectId ?? '');
        if (pid) {
          triggerPresetFlight(pid);
        }
      }
    };

    renderer.domElement.addEventListener('pointermove', onPointerMove);
    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointerup', onPointerUp);

    const onResize = () => {
      if (!mount) return;
      const w = mount.clientWidth || window.innerWidth;
      const h = mount.clientHeight || 600;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    // Paced Animation Loop (Software-WebGL safe)
    const clock = new THREE.Clock();
    let frameId = 0;
    let disposed = false;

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

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    function tick() {
      if (disposed) return;
      const delta = Math.min(clock.getDelta(), 0.1);
      const elapsed = clock.getElapsedTime();

      // 1. Animate workbench & station details gently unless reduced motion is set
      if (!prefersReducedMotion) {
        workbench.gantryPivot.rotation.y = Math.sin(elapsed * 0.45) * 0.65;
        workbench.coreRing.rotation.z = elapsed * 0.35;

        stationEntries.forEach((station) => {
          if (station.animatedNodes.shuttle && station.animatedNodes.shuttleCurve) {
            const t = (elapsed * 0.14) % 1;
            const nextT = (t + 0.01) % 1;
            station.animatedNodes.shuttleCurve.getPointAt(t, _shuttlePos);
            station.animatedNodes.shuttleCurve.getPointAt(nextT, _shuttleNext);
            station.animatedNodes.shuttle.position.copy(_shuttlePos);
            station.animatedNodes.shuttle.lookAt(_shuttleNext);
          }
          if (station.animatedNodes.orbitRing) {
            station.animatedNodes.orbitRing.rotation.y = elapsed * 0.9;
            station.animatedNodes.orbitRing.position.y = 0.65 + Math.sin(elapsed * 1.8) * 0.08;
          }
          if (station.animatedNodes.dial) {
            station.animatedNodes.dial.rotation.y = Math.sin(elapsed * 0.9) * 1.2;
          }
          if (station.animatedNodes.eqBars) {
            station.animatedNodes.eqBars.forEach((bar, idx) => {
              const pulse = 0.75 + 0.35 * Math.sin(elapsed * 3.0 + idx * 0.65);
              bar.scale.y = pulse;
            });
          }
        });
      }

      // 2. Smooth Exploded View Interpolation
      explodeCurrentRef.current = THREE.MathUtils.damp(
        explodeCurrentRef.current,
        explodeTargetRef.current,
        7,
        delta
      );
      const explodeVal = explodeCurrentRef.current;
      allExplodables.forEach((item) => {
        _tmpVec.copy(item.explodeOffset).multiplyScalar(explodeVal);
        item.mesh.position.copy(item.basePos).add(_tmpVec);
      });

      // 3. Smooth Camera Preset Flight
      if (transitionActiveRef.current) {
        const dampAlpha = 1 - Math.exp(-5.5 * delta);
        _targetCamPos.copy(presetGoalPosRef.current);
        _targetCamLook.copy(presetGoalTargetRef.current);
        camera.position.lerp(_targetCamPos, dampAlpha);
        controls.target.lerp(_targetCamLook, dampAlpha);

        if (
          camera.position.distanceTo(_targetCamPos) < 0.04 &&
          controls.target.distanceTo(_targetCamLook) < 0.04
        ) {
          transitionActiveRef.current = false;
        }
      }

      // 4. Smooth Theme Background & Ground Transition
      const targetThemeCfg = THEME_CONFIG[themeTargetRef.current];
      _bgTargetColor.setHex(targetThemeCfg.bgHex);
      if (scene.background instanceof THREE.Color) {
        scene.background.lerp(_bgTargetColor, 1 - Math.exp(-6 * delta));
      }
      if (scene.fog instanceof THREE.FogExp2) {
        scene.fog.color.copy(scene.background as THREE.Color);
      }
      const gTarget =
        themeTargetRef.current === 'daylight'
          ? 0xdce1e8
          : themeTargetRef.current === 'blueprint'
            ? 0x0a214a
            : 0x121620;
      _bgTargetColor.setHex(gTarget);
      groundMat.color.lerp(_bgTargetColor, 1 - Math.exp(-6 * delta));

      controls.update();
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
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);

      controls.dispose();
      textures.dispose();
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

  const selectedProject =
    portfolio.projects.find((p) => p.id === activePresetId) ?? null;
  const hoveredProject =
    portfolio.projects.find((p) => p.id === hoveredProjectId) ?? null;
  const isDark = THEME_CONFIG[studioTheme].darkUi;

  return (
    <section
      id="studio3d"
      aria-label="Interactive 3D Engineering Studio"
      className="relative w-full h-[calc(100vh-4rem)] min-h-[560px] overflow-hidden border-b border-zinc-200"
    >
      {/* Dedicated Isolated WebGL Container */}
      <div ref={mountRef} className="w-full h-full" />

      {/* Graceful WebGL Context Loss Fallback */}
      {contextLost && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-zinc-950 text-white p-6 text-center z-30">
          <h2 className="text-xl font-bold">3D Studio Context Suspended</h2>
          <p className="text-sm text-zinc-400 mt-2 max-w-md">
            Your browser paused WebGL rendering. Reload or scroll below to inspect all interactive
            labs and case studies.
          </p>
        </div>
      )}

      {/* Minimal Top-Left Identity & Spec Readout (Unobstructed Center Viewport) */}
      <div
        className={`absolute top-5 left-5 z-10 max-w-sm rounded-xl border px-4 py-3.5 transition-colors ${
          isDark
            ? 'bg-[#0E121B]/95 border-zinc-800 text-white'
            : 'bg-white/95 border-zinc-200 text-zinc-950'
        }`}
      >
        <div className={`text-[11px] font-mono ${isDark ? 'text-sky-400' : 'text-[#2563EB]'}`}>
          {portfolio.gradYear} · {portfolio.role}
        </div>
        <h1 className="text-lg md:text-xl font-bold tracking-tight mt-0.5 leading-snug">
          {selectedProject ? selectedProject.title : portfolio.name}
        </h1>
        <p className={`text-xs mt-1 leading-relaxed ${isDark ? 'text-zinc-300' : 'text-zinc-600'}`}>
          {selectedProject
            ? selectedProject.subtitle
            : 'Drag to orbit · Scroll to zoom · Click any 3D station to inspect.'}
        </p>

        <div className="flex flex-wrap items-center gap-2 mt-3">
          {selectedProject ? (
            <button
              type="button"
              onClick={() => onSelectProject(selectedProject)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-[#2563EB] rounded-lg hover:bg-[#1D4ED8] transition-colors whitespace-nowrap shrink-0"
            >
              <span>Inspect Case Study</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          ) : (
            <a
              href="#lab"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-[#2563EB] rounded-lg hover:bg-[#1D4ED8] transition-colors whitespace-nowrap shrink-0"
            >
              <span>Open Proof Lab</span>
              <ArrowDown className="w-3.5 h-3.5" />
            </a>
          )}

          <button
            type="button"
            onClick={onOpenCustomize}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
              isDark
                ? 'border-zinc-700 text-zinc-200 hover:bg-zinc-800'
                : 'border-zinc-200 text-zinc-700 hover:bg-zinc-100'
            }`}
          >
            <SlidersHorizontal className="w-3 h-3" />
            <span>Personalize</span>
          </button>
        </div>

        {hoveredProject && hoveredProject.id !== activePresetId && (
          <div
            className={`mt-2.5 pt-2 border-t text-[11px] font-mono ${
              isDark ? 'border-zinc-800 text-sky-300' : 'border-zinc-200 text-[#2563EB]'
            }`}
          >
            Click to focus: {hoveredProject.title}
          </div>
        )}
      </div>

      {/* Unified Collapsible Bottom Control Dock (Zero backdrop-blur over WebGL) */}
      <div
        className={`absolute bottom-5 left-1/2 -translate-x-1/2 z-30 flex flex-col items-center transition-transform duration-200 ${
          isDockOpen ? 'translate-y-0' : 'translate-y-[calc(100%-30px)]'
        }`}
        style={{ maxWidth: 'min(940px, 94vw)' }}
      >
        <button
          type="button"
          onClick={() => setIsDockOpen((prev) => !prev)}
          className={`inline-flex items-center gap-1.5 px-3 py-1 text-[11px] font-mono rounded-t-lg border border-b-0 transition-colors whitespace-nowrap shrink-0 ${
            isDark
              ? 'bg-[#0E121B] border-zinc-800 text-zinc-300 hover:text-white'
              : 'bg-white border-zinc-200 text-zinc-600 hover:text-zinc-950'
          }`}
        >
          {isDockOpen ? <ChevronDown className="w-3 h-3" /> : <ChevronUp className="w-3 h-3" />}
          <span>{isDockOpen ? 'Hide Controls (H)' : 'Show Controls (H)'}</span>
        </button>

        <div
          className={`w-full rounded-xl border px-3 py-2.5 shadow-xl flex flex-wrap lg:flex-nowrap items-center justify-between gap-3 ${
            isDark
              ? 'bg-[#0E121B]/95 border-zinc-800 text-zinc-100'
              : 'bg-white/95 border-zinc-200 text-zinc-900'
          }`}
        >
          {/* Camera Viewpoint Presets */}
          <div className="flex items-center gap-1 overflow-x-auto max-w-full">
            {CAMERA_PRESETS.map((preset) => {
              const isSelected = activePresetId === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => triggerPresetFlight(preset.id)}
                  className={`px-2.5 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                    isSelected
                      ? 'bg-[#2563EB] text-white'
                      : isDark
                        ? 'text-zinc-300 hover:bg-zinc-800'
                        : 'text-zinc-700 hover:bg-zinc-100'
                  }`}
                >
                  {preset.label}
                </button>
              );
            })}
          </div>

          <div
            className={`hidden lg:block w-px h-6 shrink-0 ${isDark ? 'bg-zinc-800' : 'bg-zinc-200'}`}
          />

          {/* Exploded Architecture Slider */}
          <label className="flex items-center gap-2.5 text-xs whitespace-nowrap shrink-0">
            <span className={`font-mono ${isDark ? 'text-zinc-400' : 'text-zinc-600'}`}>
              Explode
            </span>
            <input
              type="range"
              min={0}
              max={100}
              value={explodeAmount}
              onChange={(e) => setExplodeAmount(Number(e.target.value))}
              aria-label="Exploded view separation"
              className="w-24 accent-[#2563EB] cursor-pointer"
            />
            <span className="font-mono tabular-nums w-8 text-right">{explodeAmount}%</span>
          </label>

          <div
            className={`hidden lg:block w-px h-6 shrink-0 ${isDark ? 'bg-zinc-800' : 'bg-zinc-200'}`}
          />

          {/* Studio Environment Swatches */}
          <div className="flex items-center gap-1.5 shrink-0">
            {(Object.keys(THEME_CONFIG) as StudioTheme[]).map((themeKey) => {
              const cfg = THEME_CONFIG[themeKey];
              const isSelected = studioTheme === themeKey;
              return (
                <button
                  key={themeKey}
                  type="button"
                  onClick={() => setStudioTheme(themeKey)}
                  title={cfg.label}
                  aria-label={`${cfg.label} lighting preset`}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
                    isSelected
                      ? 'border-[#2563EB] font-medium'
                      : isDark
                        ? 'border-zinc-800 text-zinc-300 hover:border-zinc-700'
                        : 'border-zinc-200 text-zinc-700 hover:border-zinc-300'
                  }`}
                >
                  <span
                    className="w-3 h-3 rounded-full border border-zinc-400/50"
                    style={{ backgroundColor: cfg.swatch }}
                  />
                  <span className="hidden sm:inline">{cfg.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
