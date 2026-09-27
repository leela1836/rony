/**
 * Drives Iron Man animation states using raw Three.js math.
 * No external animation clips needed — all motion is procedural.
 *
 * States:
 *  "idle"     — gentle hover bob + slow torso breathing + occasional head tilt
 *  "thinking" — head bows slightly, arc reactor pulses faster, arms shift inward
 *  "speaking" — chest plates expand, eyes pulse with speech rhythm, arms gesture
 */
import * as THREE from "three";
import type { IronManParts } from "./buildIronMan";

export type AnimState = "idle" | "thinking" | "speaking";

export class IronManAnimator {
  private parts: IronManParts;
  private state: AnimState = "idle";
  private t = 0; // elapsed seconds
  private greetingStarted = -10;
  private lastGreeting = -10;

  greet() {
    if (this.t - this.lastGreeting < 4) return;
    this.greetingStarted = this.t;
    this.lastGreeting = this.t;
  }

  // Smoothed targets
  private eyeIntensity = 2.0;

  constructor(parts: IronManParts) {
    this.parts = parts;
  }

  setState(s: AnimState) {
    this.state = s;
  }

  /** Call every frame with delta-time in seconds */
  update(dt: number) {
    this.t += dt;
    const t = this.t;
    const { root, head, torso, leftArm, rightArm, leftForearm, rightForearm,
            leftLeg, rightLeg, visorL, visorR, arcReactor } = this.parts;

    // ── Visor / arc glow material cast ──────────────────────────────────────
    const eyeMatL = visorL.material as THREE.MeshStandardMaterial;
    const eyeMatR = visorR.material as THREE.MeshStandardMaterial;
    const arcMat  = arcReactor.material as THREE.MeshStandardMaterial;

    switch (this.state) {

      // ── IDLE ────────────────────────────────────────────────────────────────
      case "idle": {
        // Gentle vertical hover
        root.position.y = Math.sin(t * 1.8) * 0.065;
        root.rotation.z = Math.sin(t * 0.9) * 0.035;

        // Slow torso sway
        torso.rotation.z = Math.sin(t * 0.7) * 0.015;

        // Head looks around slowly
        head.rotation.y = Math.sin(t * 0.65) * 0.30;
        head.rotation.x = Math.sin(t * 1.3) * 0.08;
        head.rotation.z = Math.sin(t * 0.7) * 0.06;
        torso.rotation.x = 0;

        // Arms hang with subtle swing
        leftArm.rotation.z  =  0.08 + Math.sin(t * 0.6) * 0.04;
        rightArm.rotation.z = -0.08 - Math.sin(t * 0.6) * 0.04;
        leftArm.rotation.x  = Math.sin(t * 0.5) * 0.03;
        rightArm.rotation.x = Math.sin(t * 0.5 + 0.5) * 0.03;

        // Forearms slight dangle
        leftForearm.rotation.x  = 0.05 + Math.sin(t * 0.9) * 0.02;
        rightForearm.rotation.x = 0.05 + Math.sin(t * 0.9 + 0.3) * 0.02;

        // Legs together / still
        leftLeg.rotation.x  = Math.sin(t * 1.8) * 0.10;
        rightLeg.rotation.x = Math.sin(t * 1.8 + Math.PI) * 0.10;

        // Root slight drift
        root.rotation.y = Math.sin(t * 0.6) * 0.14;

        // Ease into a short greeting on startup, every 12 seconds, or on hover.
        const envelope = (age: number) =>
          THREE.MathUtils.smoothstep(age, 0, 0.5) *
          (1 - THREE.MathUtils.smoothstep(age, 2.0, 2.8));
        const wave = Math.max(envelope(t % 12), envelope(t - this.greetingStarted));
        rightArm.rotation.z = THREE.MathUtils.lerp(rightArm.rotation.z, -2.6, wave);
        rightForearm.rotation.z = Math.sin(t * 10) * 0.32 * wave;
        head.rotation.z += wave * 0.08;
        root.position.y += wave * 0.025;

        // Eyes steady glow
        this.eyeIntensity += (2.0 - this.eyeIntensity) * 0.05;
        eyeMatL.emissiveIntensity = this.eyeIntensity;
        eyeMatR.emissiveIntensity = this.eyeIntensity;
        arcMat.emissiveIntensity  = 1.8 + Math.sin(t * 2.0) * 0.4 + wave * 0.5;

        break;
      }

      // ── THINKING ────────────────────────────────────────────────────────────
      case "thinking": {
        // Float a bit higher
        root.position.y = 0.06 + Math.sin(t * 0.8) * 0.015;

        // Head tilts down and slightly left — "pondering"
        head.rotation.x = -0.18 + Math.sin(t * 0.5) * 0.04;
        head.rotation.y =  0.14 + Math.sin(t * 0.35) * 0.06;

        // Arms come slightly forward / inward
        leftArm.rotation.z  =  0.18 + Math.sin(t * 0.4) * 0.03;
        rightArm.rotation.z = -0.18 - Math.sin(t * 0.4) * 0.03;
        leftArm.rotation.x  = -0.12;
        rightArm.rotation.x = -0.12;

        leftForearm.rotation.x  = 0.35 + Math.sin(t * 1.2) * 0.05;
        rightForearm.rotation.x = 0.30 + Math.sin(t * 1.2 + 0.4) * 0.05;

        // Torso leans slightly forward
        torso.rotation.x = -0.06;
        torso.rotation.z = 0;

        // Arc reactor pulses faster — processing
        arcMat.emissiveIntensity = 2.5 + Math.sin(t * 4.0) * 1.0;

        // Eyes dim slightly
        this.eyeIntensity += (1.0 - this.eyeIntensity) * 0.04;
        eyeMatL.emissiveIntensity = this.eyeIntensity;
        eyeMatR.emissiveIntensity = this.eyeIntensity;

        // Slow spin hint
        root.rotation.y = Math.sin(t * 0.2) * 0.08;

        break;
      }

      // ── SPEAKING ────────────────────────────────────────────────────────────
      case "speaking": {
        // Float and bob more energetically
        root.position.y = Math.sin(t * 2.2) * 0.03;

        // Head nods with speech rhythm
        head.rotation.x = Math.sin(t * 3.5) * 0.06;
        head.rotation.y = Math.sin(t * 1.4) * 0.10;

        // Arms gesture outward
        leftArm.rotation.z  =  0.30 + Math.sin(t * 2.0) * 0.15;
        rightArm.rotation.z = -0.30 - Math.sin(t * 2.0 + 0.6) * 0.15;
        leftArm.rotation.x  = -0.08 + Math.sin(t * 1.8) * 0.08;
        rightArm.rotation.x = -0.08 + Math.sin(t * 1.8 + 0.4) * 0.08;

        leftForearm.rotation.x  = 0.2 + Math.sin(t * 2.5) * 0.12;
        rightForearm.rotation.x = 0.2 + Math.sin(t * 2.5 + 0.5) * 0.12;

        // Torso slight sway
        torso.rotation.z = Math.sin(t * 1.8) * 0.025;
        torso.rotation.x = 0;

        // Eyes bright and pulsing — "talking"
        this.eyeIntensity += (3.5 - this.eyeIntensity) * 0.06;
        const eyePulse = this.eyeIntensity + Math.sin(t * 6.0) * 0.8;
        eyeMatL.emissiveIntensity = eyePulse;
        eyeMatR.emissiveIntensity = eyePulse;

        // Arc reactor in sync
        arcMat.emissiveIntensity = 2.2 + Math.sin(t * 5.5) * 0.8;

        // Subtle body turn
        root.rotation.y = Math.sin(t * 0.6) * 0.12;

        break;
      }
    }
  }
}
