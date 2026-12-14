import * as THREE from 'three';

export type HelicopterLivery = 'coastal_rescue' | 'executive_patrol';

export interface RealisticHelicopterOptions {
  livery: HelicopterLivery;
  scale?: number;
  withSearchlightCone?: boolean;
}

export interface RealisticHelicopterResult {
  group: THREE.Group;
  mainRotor: THREE.Group;
  tailRotor: THREE.Group;
  rotorBlurDisc: THREE.Mesh;
  update: (elapsed: number, rpmFactor?: number, nightFactor?: number) => void;
}

/**
 * Builds a high-detail multi-part composite helicopter (`THREE.Group`) featuring:
 * - Sculpted composite LatheGeometry fuselage + dorsal turboshaft cowling
 * - Wrap-around clearcoat cockpit canopy revealing interior pilot seats & avionics console
 * - Twin turbine nacelles with intakes & titanium exhaust nozzles
 * - Tapered tail boom, swept vertical fin, horizontal stabilizers w/ winglets & shrouded 4-blade tail rotor
 * - Machined rotor hub, 5 swept airfoil blades with yellow tip markings & translucent spinning blur disc
 * - Tubular landing skids with cross-struts & boarding steps
 * - Red/green wingtip nav lights, blinking anti-collision strobe & optional dusk/night searchlight beam
 */
export function buildRealisticHelicopter(
  options: RealisticHelicopterOptions
): RealisticHelicopterResult {
  const { livery, scale = 1.0, withSearchlightCone = false } = options;

  const root = new THREE.Group();
  const craft = new THREE.Group();
  craft.scale.setScalar(scale);
  root.add(craft);

  const isRescue = livery === 'coastal_rescue';

  const primaryHullMat = new THREE.MeshPhysicalMaterial({
    color: isRescue ? 0xf8fafc : 0x0f172a,
    roughness: 0.24,
    metalness: isRescue ? 0.18 : 0.42,
    clearcoat: 1.0,
    clearcoatRoughness: 0.08,
  });
  const accentMat = new THREE.MeshPhysicalMaterial({
    color: isRescue ? 0x0284c7 : 0xe11d48,
    roughness: 0.26,
    metalness: 0.25,
    clearcoat: 0.9,
  });
  const stripeMat = new THREE.MeshStandardMaterial({
    color: isRescue ? 0xf97316 : 0xfbbf24,
    roughness: 0.35,
    metalness: 0.45,
  });
  const titaniumMat = new THREE.MeshStandardMaterial({
    color: 0x94a3b8,
    roughness: 0.28,
    metalness: 0.85,
  });
  const darkMechanicalMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.42,
    metalness: 0.65,
  });
  const canopyMat = new THREE.MeshPhysicalMaterial({
    color: 0x0b1626,
    roughness: 0.06,
    metalness: 0.22,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
    transparent: true,
    opacity: 0.62,
  });
  const interiorMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    roughness: 0.78,
  });

  // 1. Sculpted Aerodynamic Fuselage (LatheGeometry rotated onto Z axis, nose facing +Z)
  const fuseProfile = [
    new THREE.Vector2(0.0, 2.35),
    new THREE.Vector2(0.42, 2.18),
    new THREE.Vector2(0.78, 1.75),
    new THREE.Vector2(0.96, 1.05),
    new THREE.Vector2(1.02, 0.15),
    new THREE.Vector2(0.95, -0.85),
    new THREE.Vector2(0.72, -1.65),
    new THREE.Vector2(0.38, -2.18),
    new THREE.Vector2(0.0, -2.35),
  ];
  const fuseGeo = new THREE.LatheGeometry(fuseProfile, 18);
  fuseGeo.rotateX(Math.PI / 2);
  const fuseMesh = new THREE.Mesh(fuseGeo, primaryHullMat);
  fuseMesh.scale.set(0.92, 0.88, 1.0);
  fuseMesh.position.set(0, 0.92, 0.15);
  fuseMesh.castShadow = true;
  fuseMesh.receiveShadow = true;
  craft.add(fuseMesh);

  // Lower Cheek Fairing / Belly Skid Pod + Painted Livery Cheatline Stripe
  const bellyPod = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.44, 3.0), accentMat);
  bellyPod.position.set(0, 0.56, 0.1);
  bellyPod.castShadow = true;
  craft.add(bellyPod);

  const sideStripe = new THREE.Mesh(new THREE.BoxGeometry(1.86, 0.16, 2.8), stripeMat);
  sideStripe.position.set(0, 0.86, -0.05);
  craft.add(sideStripe);

  // 2. Interior Cockpit Seats & Console + Wrap-Around Tinted Bubble Canopy
  [-0.32, 0.32].forEach((sx) => {
    const seatBack = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.52, 0.14), interiorMat);
    seatBack.position.set(sx, 1.02, 0.85);
    seatBack.rotation.x = -0.15;
    const seatCushion = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.14, 0.4), interiorMat);
    seatCushion.position.set(sx, 0.78, 1.04);
    craft.add(seatBack, seatCushion);
  });
  const avionicsConsole = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.32, 0.42), darkMechanicalMat);
  avionicsConsole.position.set(0, 0.92, 1.48);
  craft.add(avionicsConsole);

  const canopyBubble = new THREE.Mesh(new THREE.SphereGeometry(0.9, 16, 12), canopyMat);
  canopyBubble.scale.set(0.94, 0.82, 1.38);
  canopyBubble.position.set(0, 1.12, 1.18);
  craft.add(canopyBubble);

  // Windshield Spine Frame
  const centerStrut = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.65, 1.1), darkMechanicalMat);
  centerStrut.position.set(0, 1.32, 1.56);
  centerStrut.rotation.x = 0.56;
  craft.add(centerStrut);

  // 3. Dorsal Transmission Cowling & Twin Turboshaft Engine Nacelles
  const dorsalCowling = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.54, 2.15), accentMat);
  dorsalCowling.position.set(0, 1.72, -0.25);
  dorsalCowling.castShadow = true;
  craft.add(dorsalCowling);

  [-0.34, 0.34].forEach((ex) => {
    const nacelle = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.27, 1.65, 12), primaryHullMat);
    nacelle.rotation.x = Math.PI / 2;
    nacelle.position.set(ex, 1.76, -0.35);
    nacelle.castShadow = true;

    const intakeLip = new THREE.Mesh(new THREE.TorusGeometry(0.21, 0.045, 8, 16), titaniumMat);
    intakeLip.position.set(ex, 1.76, 0.48);

    const exhaustNozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.14, 0.42, 10), titaniumMat);
    exhaustNozzle.rotation.x = Math.PI / 2;
    exhaustNozzle.position.set(ex, 1.76, -1.28);
    exhaustNozzle.rotation.y = ex < 0 ? -0.22 : 0.22;

    craft.add(nacelle, intakeLip, exhaustNozzle);
  });

  // 4. Tapered Tail Boom + Swept Vertical Fin + Horizontal Stabilizers + Shrouded Tail Rotor
  const tailBoom = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.34, 3.65, 10), accentMat);
  tailBoom.rotation.x = Math.PI / 2;
  tailBoom.position.set(0, 1.18, -3.55);
  tailBoom.castShadow = true;
  craft.add(tailBoom);

  // Horizontal Stabilizers with Endplate Winglets
  const hStab = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.07, 0.48), stripeMat);
  hStab.position.set(0, 1.22, -4.35);
  craft.add(hStab);
  [-0.86, 0.86].forEach((wx) => {
    const winglet = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.44, 0.44), accentMat);
    winglet.position.set(wx, 1.26, -4.38);
    craft.add(winglet);
  });

  // Swept Vertical Tail Fin + Fenestron Shroud Ring
  const vFin = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.25, 0.72), primaryHullMat);
  vFin.position.set(0, 1.66, -5.22);
  vFin.rotation.x = -0.34;
  vFin.castShadow = true;
  craft.add(vFin);

  const shroudRing = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.075, 8, 22), accentMat);
  shroudRing.rotation.y = Math.PI / 2;
  shroudRing.position.set(0.1, 1.32, -5.28);
  craft.add(shroudRing);

  const tailRotor = new THREE.Group();
  tailRotor.position.set(0.18, 1.32, -5.28);
  for (let b = 0; b < 4; b += 1) {
    const tb = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.78, 0.1), darkMechanicalMat);
    tb.rotation.x = (b / 4) * Math.PI;
    tailRotor.add(tb);
  }
  const tailHub = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.14, 8), titaniumMat);
  tailHub.rotation.z = Math.PI / 2;
  tailRotor.add(tailHub);
  craft.add(tailRotor);

  // 5. Tubular Landing Skids + Cross Struts + Boarding Steps
  [-0.96, 0.96].forEach((sx) => {
    const skidTube = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 3.65, 8), titaniumMat);
    skidTube.rotation.x = Math.PI / 2;
    skidTube.position.set(sx, 0.06, 0.25);
    skidTube.castShadow = true;
    craft.add(skidTube);

    // Upturned front skid tip
    const skidTip = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.055, 0.55, 8), titaniumMat);
    skidTip.position.set(sx, 0.22, 2.22);
    skidTip.rotation.x = 0.78;
    craft.add(skidTip);

    // Angled Cross-Struts
    [-0.65, 1.05].forEach((sz) => {
      const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.68, 7), darkMechanicalMat);
      strut.position.set(sx * 0.78, 0.34, sz);
      strut.rotation.z = sx < 0 ? -0.45 : 0.45;
      craft.add(strut);
    });

    // Boarding Step Bar
    const step = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.04, 1.35), darkMechanicalMat);
    step.position.set(sx * 0.94, 0.28, 0.45);
    craft.add(step);
  });

  // 6. Machined Main Rotor Mast + Swashplate + 5 Swept Airfoil Blades + Translucent Blur Disc
  const rotorMast = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 0.5, 10), titaniumMat);
  rotorMast.position.set(0, 2.08, 0.0);
  craft.add(rotorMast);

  const mainRotor = new THREE.Group();
  mainRotor.position.set(0, 2.32, 0.0);

  const rotorHub = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.3, 0.16, 12), darkMechanicalMat);
  mainRotor.add(rotorHub);

  const bladeCount = 5;
  for (let b = 0; b < bladeCount; b += 1) {
    const bladeWrap = new THREE.Group();
    bladeWrap.rotation.y = (b / bladeCount) * Math.PI * 2;

    const bladeArm = new THREE.Mesh(new THREE.BoxGeometry(3.25, 0.036, 0.21), darkMechanicalMat);
    bladeArm.position.set(1.75, 0, 0);
    bladeArm.castShadow = true;

    const bladeTip = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.038, 0.215), stripeMat);
    bladeTip.position.set(3.48, 0, 0);

    bladeWrap.add(bladeArm, bladeTip);
    mainRotor.add(bladeWrap);
  }

  const blurDiscMat = new THREE.MeshBasicMaterial({
    color: 0xcbd5e1,
    transparent: true,
    opacity: 0.12,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const rotorBlurDisc = new THREE.Mesh(new THREE.RingGeometry(0.38, 3.62, 32), blurDiscMat);
  rotorBlurDisc.rotation.x = -Math.PI / 2;
  rotorBlurDisc.position.y = -0.02;
  mainRotor.add(rotorBlurDisc);
  craft.add(mainRotor);

  // 7. Navigation Lights + Blinking Strobe + Nose Searchlight Turret
  const navRedMat = new THREE.MeshStandardMaterial({
    color: 0xef4444,
    emissive: 0xef4444,
    emissiveIntensity: 1.6,
  });
  const navGreenMat = new THREE.MeshStandardMaterial({
    color: 0x22c55e,
    emissive: 0x22c55e,
    emissiveIntensity: 1.6,
  });
  const strobeMat = new THREE.MeshStandardMaterial({
    color: 0xfef08a,
    emissive: 0xf43f5e,
    emissiveIntensity: 2.2,
  });

  const navPort = new THREE.Mesh(new THREE.SphereGeometry(0.065, 8, 8), navRedMat);
  navPort.position.set(-0.88, 1.32, -4.38);
  const navStarboard = new THREE.Mesh(new THREE.SphereGeometry(0.065, 8, 8), navGreenMat);
  navStarboard.position.set(0.88, 1.32, -4.38);
  const tailStrobe = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 8), strobeMat);
  tailStrobe.position.set(0, 2.28, -5.42);
  craft.add(navPort, navStarboard, tailStrobe);

  // Gimbaled FLIR / Searchlight Pod under Nose
  const turretPod = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 10), darkMechanicalMat);
  turretPod.position.set(0, 0.42, 1.72);
  const turretLensMat = new THREE.MeshStandardMaterial({
    color: 0xe0f2fe,
    emissive: 0xbae6fd,
    emissiveIntensity: 1.8,
  });
  const turretLens = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.08, 10), turretLensMat);
  turretLens.rotation.x = Math.PI / 3;
  turretLens.position.set(0, 0.34, 1.84);
  craft.add(turretPod, turretLens);

  let searchConeMat: THREE.MeshBasicMaterial | null = null;
  let searchCone: THREE.Mesh | null = null;
  if (withSearchlightCone) {
    searchConeMat = new THREE.MeshBasicMaterial({
      color: 0xe0f2fe,
      transparent: true,
      opacity: 0.08,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    searchCone = new THREE.Mesh(new THREE.ConeGeometry(4.6, 22, 16, 1, true), searchConeMat);
    searchCone.position.set(0, -10.3, 4.2);
    searchCone.rotation.x = -0.22;
    craft.add(searchCone);
  }

  const update = (elapsed: number, rpmFactor = 1.0, nightFactor = 0.35) => {
    const rotorRate = 3.2 + rpmFactor * 16.5;
    mainRotor.rotation.y = elapsed * rotorRate;
    tailRotor.rotation.x = elapsed * (rotorRate * 1.45);
    blurDiscMat.opacity = THREE.MathUtils.clamp(rpmFactor * 0.24, 0.04, 0.26);

    // Realistic double-flash aviation strobe pulse
    const flash = Math.sin(elapsed * 7.2) > 0.72 || Math.sin(elapsed * 7.2 + 0.9) > 0.88;
    strobeMat.emissiveIntensity = flash ? 3.4 : 0.25;
    navRedMat.emissiveIntensity = 0.9 + nightFactor * 1.6;
    navGreenMat.emissiveIntensity = 0.9 + nightFactor * 1.6;
    turretLensMat.emissiveIntensity = 0.6 + nightFactor * 2.2;

    if (searchConeMat && searchCone) {
      searchConeMat.opacity = 0.02 + nightFactor * 0.12;
      searchCone.rotation.z = Math.sin(elapsed * 0.85) * 0.18;
    }
  };

  return { group: root, mainRotor, tailRotor, rotorBlurDisc, update };
}
