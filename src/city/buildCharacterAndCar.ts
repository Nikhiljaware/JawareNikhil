import * as THREE from 'three';
import { CityTexturePack } from './cityTextures';
export { buildSportsCarGroup, type SportsCarRig } from './buildVehicles';

export interface CharacterRig {
  group: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  head: THREE.Group;
}

export function buildCharacterGroup(textures: CityTexturePack): CharacterRig {
  const group = new THREE.Group();

  const skinMat = new THREE.MeshStandardMaterial({ color: 0xd99b78, roughness: 0.62 });
  const jacketMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    roughness: 0.42,
    metalness: 0.18,
  });
  const shirtMat = new THREE.MeshStandardMaterial({ color: 0xff4d6d, roughness: 0.58 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.72 });
  const shoeMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.38 });
  const soleMat = new THREE.MeshStandardMaterial({ color: 0x09090b, roughness: 0.85 });
  const hairMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.78 });
  const glassesMat = new THREE.MeshStandardMaterial({
    color: 0x050505,
    roughness: 0.08,
    metalness: 0.92,
  });
  const watchMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    roughness: 0.2,
    metalness: 0.9,
  });

  // Ground contact shadow
  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(1.1, 1.1),
    new THREE.MeshBasicMaterial({
      map: textures.contactShadow,
      transparent: true,
      depthWrite: false,
      opacity: 0.52,
    })
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.015;
  group.add(shadow);

  // Left & Right Articulated Legs
  const makeLeg = (xOffset: number) => {
    const legPivot = new THREE.Group();
    legPivot.position.set(xOffset, 0.82, 0);

    const legMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.095, 0.54, 6, 12), pantsMat);
    legMesh.position.y = -0.36;
    legMesh.castShadow = true;
    legPivot.add(legMesh);

    const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.1, 0.3), shoeMat);
    shoe.position.set(0, -0.74, 0.05);
    shoe.castShadow = true;
    legPivot.add(shoe);

    const sole = new THREE.Mesh(new THREE.BoxGeometry(0.21, 0.035, 0.31), soleMat);
    sole.position.set(0, -0.8, 0.05);
    legPivot.add(sole);

    return legPivot;
  };

  const leftLeg = makeLeg(-0.13);
  const rightLeg = makeLeg(0.13);
  group.add(leftLeg, rightLeg);

  // Sculpted Torso
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.21, 0.62, 14), jacketMat);
  torso.scale.set(1.1, 1, 0.68);
  torso.position.y = 1.14;
  torso.castShadow = true;
  group.add(torso);

  const teeStripe = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.56, 0.28), shirtMat);
  teeStripe.position.set(0, 1.14, 0.03);
  group.add(teeStripe);

  // Articulated Arms + Wristwatch
  const makeArm = (xOffset: number, withWatch: boolean) => {
    const armPivot = new THREE.Group();
    armPivot.position.set(xOffset, 1.38, 0);

    const sleeve = new THREE.Mesh(new THREE.CapsuleGeometry(0.075, 0.32, 6, 10), jacketMat);
    sleeve.position.y = -0.22;
    sleeve.castShadow = true;
    armPivot.add(sleeve);

    if (withWatch) {
      const watch = new THREE.Mesh(new THREE.CylinderGeometry(0.082, 0.082, 0.04, 12), watchMat);
      watch.position.y = -0.4;
      armPivot.add(watch);
    }

    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 10), skinMat);
    hand.position.y = -0.49;
    armPivot.add(hand);

    return armPivot;
  };

  const leftArm = makeArm(-0.33, true);
  const rightArm = makeArm(0.33, false);
  group.add(leftArm, rightArm);

  // Head + Neck + Styled Hair + Sunglasses
  const head = new THREE.Group();
  head.position.set(0, 1.48, 0);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.09, 0.12, 10), skinMat);
  neck.position.y = 0.04;
  head.add(neck);

  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.18, 16, 16), skinMat);
  skull.scale.set(0.92, 1.06, 0.96);
  skull.position.y = 0.22;
  skull.castShadow = true;
  head.add(skull);

  const hairTop = new THREE.Mesh(
    new THREE.SphereGeometry(0.19, 14, 14, 0, Math.PI * 2, 0, Math.PI * 0.55),
    hairMat
  );
  hairTop.position.set(0, 0.26, -0.02);
  hairTop.rotation.x = -0.18;
  head.add(hairTop);

  const shades = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.065, 0.05), glassesMat);
  shades.position.set(0, 0.24, 0.16);
  head.add(shades);

  group.add(head);

  return { group, leftLeg, rightLeg, leftArm, rightArm, head };
}
