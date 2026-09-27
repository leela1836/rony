/**
 * Chibi Iron Man — stylised proportions matching the reference:
 * - Large round helmet with gold visor strip
 * - Oversized barrel chest with arc reactor
 * - Small waist
 * - Short stubby legs with big boots
 * - Rounded shoulders bigger than the head
 * - Smooth MeshStandardMaterial with metalness
 */
import * as THREE from "three";

export interface IronManParts {
  root: THREE.Group;
  head: THREE.Group;
  visorL: THREE.Mesh;
  visorR: THREE.Mesh;
  arcReactor: THREE.Mesh;
  torso: THREE.Mesh;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftForearm: THREE.Group;
  rightForearm: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  repulsorL: THREE.Mesh;
  repulsorR: THREE.Mesh;
  jetpack: THREE.Group;
}

// ── Materials ─────────────────────────────────────────────────────────────────

const matRed = new THREE.MeshStandardMaterial({
  color: 0xcc1a1a,
  metalness: 0.85,
  roughness: 0.18,
});

const matGold = new THREE.MeshStandardMaterial({
  color: 0xe8a820,
  metalness: 1.0,
  roughness: 0.12,
});

const matDark = new THREE.MeshStandardMaterial({
  color: 0x1a1a2a,
  metalness: 0.7,
  roughness: 0.35,
});

const matGlow = new THREE.MeshStandardMaterial({
  color: 0xeef8ff,
  emissive: new THREE.Color(0x99ddff),
  emissiveIntensity: 2.5,
  metalness: 0,
  roughness: 1,
});

const matRepulsor = new THREE.MeshStandardMaterial({
  color: 0xaaddff,
  emissive: new THREE.Color(0x55bbff),
  emissiveIntensity: 2.0,
  metalness: 0,
  roughness: 1,
});

const matArc = new THREE.MeshStandardMaterial({
  color: 0xffffff,
  emissive: new THREE.Color(0x44eeff),
  emissiveIntensity: 3.0,
  metalness: 0,
  roughness: 1,
});

function m(geo: THREE.BufferGeometry, mat: THREE.Material): THREE.Mesh {
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = true;
  return mesh;
}

// ── Build ─────────────────────────────────────────────────────────────────────

export function buildIronMan(): IronManParts {
  const root = new THREE.Group();

  // ── LEGS (short, stubby) ───────────────────────────────────────────────────
  function makeLeg(side: 1 | -1): THREE.Group {
    const g = new THREE.Group();
    g.position.set(side * 0.18, -0.42, 0);

    // upper leg — short cylinder
    const upper = m(new THREE.CylinderGeometry(0.10, 0.09, 0.24, 12), matRed);
    upper.position.y = -0.12;
    g.add(upper);

    // knee cap
    const knee = m(new THREE.SphereGeometry(0.10, 10, 8), matGold);
    knee.position.y = -0.26;
    g.add(knee);

    // lower leg
    const lower = m(new THREE.CylinderGeometry(0.09, 0.10, 0.20, 12), matRed);
    lower.position.y = -0.42;
    g.add(lower);

    // big rounded boot
    const bootBody = m(new THREE.CylinderGeometry(0.12, 0.13, 0.18, 12), matRed);
    bootBody.position.y = -0.60;
    g.add(bootBody);

    const bootToe = m(new THREE.SphereGeometry(0.13, 12, 8), matGold);
    bootToe.scale.set(1, 0.65, 1.3);
    bootToe.position.set(0, -0.66, 0.06);
    g.add(bootToe);

    // gold ankle band
    const band = m(new THREE.TorusGeometry(0.11, 0.025, 6, 16), matGold);
    band.rotation.x = Math.PI / 2;
    band.position.y = -0.52;
    g.add(band);

    return g;
  }

  const leftLeg  = makeLeg(1);
  const rightLeg = makeLeg(-1);
  root.add(leftLeg, rightLeg);

  // ── WAIST ────────────────────────────────────────────────────────────────────
  const waist = m(new THREE.CylinderGeometry(0.20, 0.22, 0.12, 14), matDark);
  waist.position.y = -0.16;
  root.add(waist);

  // gold waist band
  const waistBand = m(new THREE.TorusGeometry(0.21, 0.025, 6, 24), matGold);
  waistBand.rotation.x = Math.PI / 2;
  waistBand.position.y = -0.10;
  root.add(waistBand);

  // ── TORSO (big barrel chest) ──────────────────────────────────────────────
  const torso = m(new THREE.SphereGeometry(0.36, 16, 12), matRed);
  torso.scale.set(1.0, 1.1, 0.85);
  torso.position.y = 0.22;
  root.add(torso);

  // chest gold panel
  const chestPanel = m(new THREE.SphereGeometry(0.25, 14, 10), matGold);
  chestPanel.scale.set(0.85, 0.7, 0.35);
  chestPanel.position.set(0, 0.26, 0.24);
  root.add(chestPanel);

  // arc reactor
  const arcReactor = m(new THREE.CylinderGeometry(0.06, 0.06, 0.05, 16), matArc);
  arcReactor.rotation.x = Math.PI / 2;
  arcReactor.position.set(0, 0.25, 0.30);
  root.add(arcReactor);

  const arcRing = m(new THREE.TorusGeometry(0.075, 0.018, 8, 20), matGold);
  arcRing.rotation.x = Math.PI / 2;
  arcRing.position.set(0, 0.25, 0.29);
  root.add(arcRing);

  // arc reactor glow point light
  const arcLight = new THREE.PointLight(0x44eeff, 2.0, 1.0);
  arcLight.position.set(0, 0.25, 0.5);
  root.add(arcLight);

  // ── SHOULDERS (oversized round pads) ─────────────────────────────────────
  function makeShoulder(side: 1 | -1): THREE.Mesh {
    const s = m(new THREE.SphereGeometry(0.18, 14, 10), matRed);
    s.scale.set(1, 0.9, 0.9);
    s.position.set(side * 0.48, 0.34, 0);
    return s;
  }
  root.add(makeShoulder(1), makeShoulder(-1));

  // gold shoulder band
  for (const sx of [0.48, -0.48]) {
    const band = m(new THREE.TorusGeometry(0.17, 0.022, 6, 18), matGold);
    band.rotation.z = Math.PI / 2;
    band.position.set(sx, 0.30, 0);
    root.add(band);
  }

  // ── ARMS (short, rounded) ─────────────────────────────────────────────────
  function makeArm(side: 1 | -1): { armGroup: THREE.Group; forearmGroup: THREE.Group; repulsor: THREE.Mesh } {
    const armGroup = new THREE.Group();
    armGroup.position.set(side * 0.48, 0.28, 0);

    const upper = m(new THREE.CylinderGeometry(0.09, 0.08, 0.28, 12), matRed);
    upper.position.y = -0.14;
    armGroup.add(upper);

    const elbow = m(new THREE.SphereGeometry(0.09, 10, 8), matGold);
    elbow.position.y = -0.30;
    armGroup.add(elbow);

    const forearmGroup = new THREE.Group();
    forearmGroup.position.y = -0.30;
    armGroup.add(forearmGroup);

    const lower = m(new THREE.CylinderGeometry(0.085, 0.075, 0.24, 12), matRed);
    lower.position.y = -0.12;
    forearmGroup.add(lower);

    // fist / glove — rounded box
    const glove = m(new THREE.SphereGeometry(0.095, 10, 8), matGold);
    glove.scale.set(0.95, 0.8, 0.9);
    glove.position.y = -0.28;
    forearmGroup.add(glove);

    // repulsor on palm
    const repulsor = m(new THREE.CircleGeometry(0.045, 12), matRepulsor);
    repulsor.rotation.y = side > 0 ? Math.PI / 2 : -Math.PI / 2;
    repulsor.position.set(side * 0.095, -0.28, 0);
    forearmGroup.add(repulsor);

    root.add(armGroup);
    return { armGroup, forearmGroup, repulsor };
  }

  const leftArmData  = makeArm(1);
  const rightArmData = makeArm(-1);

  // ── NECK ─────────────────────────────────────────────────────────────────
  const neck = m(new THREE.CylinderGeometry(0.10, 0.12, 0.10, 10), matDark);
  neck.position.y = 0.60;
  root.add(neck);

  // ── HEAD (big round helmet) ──────────────────────────────────────────────
  const headGroup = new THREE.Group();
  headGroup.position.y = 0.80;
  root.add(headGroup);

  // main dome — larger than torso width for chibi look
  const dome = m(new THREE.SphereGeometry(0.28, 18, 14), matRed);
  dome.scale.set(1, 1.05, 0.95);
  headGroup.add(dome);

  // gold face plate — lower half of head
  const faceBase = m(new THREE.SphereGeometry(0.22, 16, 10), matGold);
  faceBase.scale.set(0.92, 0.6, 0.72);
  faceBase.position.set(0, -0.07, 0.10);
  headGroup.add(faceBase);

  // visor slit L
  const visorL = m(new THREE.BoxGeometry(0.10, 0.032, 0.04), matGlow);
  visorL.position.set(0.07, 0.05, 0.22);
  visorL.rotation.z = 0.25;
  headGroup.add(visorL);

  // visor slit R
  const visorR = m(new THREE.BoxGeometry(0.10, 0.032, 0.04), matGlow);
  visorR.position.set(-0.07, 0.05, 0.22);
  visorR.rotation.z = -0.25;
  headGroup.add(visorR);

  // visor glow light
  const visorLight = new THREE.PointLight(0xaaddff, 1.0, 0.5);
  visorLight.position.set(0, 0.05, 0.3);
  headGroup.add(visorLight);

  // cheek panels
  for (const sx of [0.20, -0.20]) {
    const cheek = m(new THREE.SphereGeometry(0.10, 10, 8), matGold);
    cheek.scale.set(0.7, 0.65, 0.55);
    cheek.position.set(sx, -0.03, 0.18);
    headGroup.add(cheek);
  }

  // top crest
  const crest = m(new THREE.BoxGeometry(0.06, 0.09, 0.24), matGold);
  crest.position.set(0, 0.25, 0);
  headGroup.add(crest);

  // ── JETPACK / BACK THRUSTERS ─────────────────────────────────────────────
  const jetpack = new THREE.Group();
  jetpack.position.set(0, 0.15, -0.30);
  root.add(jetpack);

  for (const sx of [-0.12, 0.12]) {
    const t = m(new THREE.CylinderGeometry(0.055, 0.07, 0.18, 10), matDark);
    t.position.set(sx, 0, 0);
    jetpack.add(t);

    const flame = m(new THREE.ConeGeometry(0.055, 0.14, 10), matRepulsor);
    flame.position.set(sx, -0.16, 0);
    flame.rotation.x = Math.PI;
    jetpack.add(flame);
  }

  return {
    root,
    head: headGroup,
    visorL, visorR,
    arcReactor,
    torso,
    leftArm:      leftArmData.armGroup,
    rightArm:     rightArmData.armGroup,
    leftForearm:  leftArmData.forearmGroup,
    rightForearm: rightArmData.forearmGroup,
    repulsorL:    leftArmData.repulsor,
    repulsorR:    rightArmData.repulsor,
    leftLeg, rightLeg,
    jetpack,
  };
}
