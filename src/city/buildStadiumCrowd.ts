import * as THREE from 'three';

export interface CrowdSeatSpec {
  x: number;
  y: number;
  z: number;
  rotY: number;
  jerseyColor: number;
  capColor: number;
  skinColor: number;
  /** Phase offset along the stadium ring/bleacher for the traveling Mexican wave */
  waveAngle: number;
  phase: number;
  scale: number;
}

export interface StadiumCrowdController {
  group: THREE.Group;
  update: (elapsed: number) => void;
}

// Module-scope reusable helper (Zero GC in per-frame tick)
const _dummy = new THREE.Object3D();

/**
 * Builds a high-efficiency animated stadium spectator crowd rendered via 4 InstancedMeshes
 * (colored team jerseys, varied skin tones, team caps, and cheering arms that perform
 * a synchronized traveling stadium wave).
 */
export function buildAnimatedStadiumCrowd(seats: CrowdSeatSpec[]): StadiumCrowdController {
  const group = new THREE.Group();
  const count = seats.length;

  const torsoGeo = new THREE.BoxGeometry(0.34, 0.44, 0.22);
  const headGeo = new THREE.SphereGeometry(0.13, 8, 8);
  const capGeo = new THREE.SphereGeometry(0.14, 8, 6, 0, Math.PI * 2, 0, Math.PI * 0.56);
  const armsGeo = new THREE.BoxGeometry(0.56, 0.11, 0.11);

  const jerseyMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.65 });
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.68 });
  const capMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.52 });
  const armMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.65 });

  const torsoInst = new THREE.InstancedMesh(torsoGeo, jerseyMat, count);
  const headInst = new THREE.InstancedMesh(headGeo, skinMat, count);
  const capInst = new THREE.InstancedMesh(capGeo, capMat, count);
  const armsInst = new THREE.InstancedMesh(armsGeo, armMat, count);

  const colorTmp = new THREE.Color();

  for (let i = 0; i < count; i += 1) {
    const s = seats[i];
    colorTmp.setHex(s.jerseyColor);
    torsoInst.setColorAt(i, colorTmp);
    armsInst.setColorAt(i, colorTmp);

    colorTmp.setHex(s.skinColor);
    headInst.setColorAt(i, colorTmp);

    colorTmp.setHex(s.capColor);
    capInst.setColorAt(i, colorTmp);
  }

  [torsoInst, headInst, capInst, armsInst].forEach((inst) => {
    if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
    inst.frustumCulled = false;
    inst.castShadow = true;
    group.add(inst);
  });

  const applyFrame = (elapsed: number) => {
    for (let i = 0; i < count; i += 1) {
      const s = seats[i];
      const sc = s.scale;
      const waveRaw = Math.sin(elapsed * 2.5 - s.waveAngle);
      const wave = waveRaw > 0 ? waveRaw * waveRaw : 0;
      const bounce = Math.abs(Math.sin(elapsed * 5.0 + s.phase)) * (0.025 + wave * 0.16);
      const baseY = s.y + bounce;

      // Torso (seated + leaning/standing during the wave)
      _dummy.position.set(s.x, baseY + 0.24 * sc, s.z);
      _dummy.rotation.set(wave * 0.08, s.rotY, 0);
      _dummy.scale.set(sc, sc, sc);
      _dummy.updateMatrix();
      torsoInst.setMatrixAt(i, _dummy.matrix);

      // Head
      _dummy.position.set(s.x, baseY + 0.58 * sc, s.z);
      _dummy.rotation.set(0, s.rotY + Math.sin(elapsed * 1.9 + s.phase) * 0.14, 0);
      _dummy.updateMatrix();
      headInst.setMatrixAt(i, _dummy.matrix);

      // Team Cap / Hair
      _dummy.position.set(s.x, baseY + 0.61 * sc, s.z);
      _dummy.updateMatrix();
      capInst.setMatrixAt(i, _dummy.matrix);

      // Cheering Arms (rise excitedly during the traveling stadium wave)
      const armLift = 0.36 + wave * 0.28 + Math.sin(elapsed * 7.2 + s.phase) * 0.04;
      const armForward = Math.sin(s.rotY) * (0.06 + wave * 0.06);
      const armSide = Math.cos(s.rotY) * (0.06 + wave * 0.06);
      _dummy.position.set(s.x + armForward, baseY + armLift * sc, s.z + armSide);
      _dummy.rotation.set(0.35 + wave * 0.85, s.rotY, Math.sin(elapsed * 8.0 + s.phase) * 0.12);
      _dummy.updateMatrix();
      armsInst.setMatrixAt(i, _dummy.matrix);
    }

    torsoInst.instanceMatrix.needsUpdate = true;
    headInst.instanceMatrix.needsUpdate = true;
    capInst.instanceMatrix.needsUpdate = true;
    armsInst.instanceMatrix.needsUpdate = true;
  };

  // Populate initial frame cleanly
  applyFrame(0);

  return { group, update: applyFrame };
}
