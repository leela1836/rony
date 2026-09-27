/**
 * IronManViewer — Three.js scene with drag support.
 * Drag is handled by calling startDragging() from the Tauri window API
 * on mousedown, because data-tauri-drag-region doesn't pierce a <canvas>.
 */
import { useEffect, useRef } from "react";
import * as THREE from "three";
import { buildIronMan } from "./buildIronMan";
import { IronManAnimator, AnimState } from "./animator";
import { getCurrentWindow } from "@tauri-apps/api/window";
import { isTauri } from "@tauri-apps/api/core";

interface Props {
  state: AnimState;
  width?: number;
  height?: number;
}

export default function IronManViewer({ state, width = 64, height = 80 }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stateRef  = useRef<AnimState>(state);

  useEffect(() => { stateRef.current = state; }, [state]);

  useEffect(() => {
    const canvas = canvasRef.current!;

    // ── Drag via Tauri window API ─────────────────────────────────────────────
    // canvas consumes all pointer events so data-tauri-drag-region doesn't work.
    // On any mousedown that isn't a right-click we start a native window drag.
    function onMouseDown(e: MouseEvent) {
      if (e.button !== 0) return; // left button only
      if (isTauri()) getCurrentWindow().startDragging().catch(console.error);
    }
    canvas.addEventListener("mousedown", onMouseDown);

    // ── Renderer ─────────────────────────────────────────────────────────────
    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setClearColor(0x000000, 0);
    renderer.shadowMap.enabled = false;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.4;

    // ── Scene / Camera ────────────────────────────────────────────────────────
    const scene  = new THREE.Scene();
    const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 20);
    camera.position.set(0, 0, 5);
    camera.lookAt(0, 0, 0);

    // ── Lights ────────────────────────────────────────────────────────────────
    scene.add(new THREE.AmbientLight(0xffffff, 0.5));

    const key = new THREE.DirectionalLight(0xfff5e0, 2.0);
    key.position.set(2, 4, 3);
    key.castShadow = true;
    scene.add(key);

    const rim = new THREE.DirectionalLight(0x66aaff, 1.0);
    rim.position.set(-2, 1, -2);
    scene.add(rim);

    const fill = new THREE.DirectionalLight(0xffffff, 0.4);
    fill.position.set(0, -1, 2);
    scene.add(fill);

    // ── Iron Man ──────────────────────────────────────────────────────────────
    const parts = buildIronMan();
    const figure = new THREE.Group();
    figure.add(parts.root);
    scene.add(figure);

    // Centre figure
    const box = new THREE.Box3().setFromObject(parts.root);
    const centre = new THREE.Vector3();
    box.getCenter(centre);
    figure.position.sub(centre);
    const size = box.getSize(new THREE.Vector3());
    const halfHeight = Math.max(size.y / 2, size.x / (2 * width / height)) * 1.14;
    camera.top = halfHeight;
    camera.bottom = -halfHeight;
    camera.left = -halfHeight * width / height;
    camera.right = halfHeight * width / height;
    camera.updateProjectionMatrix();

    // Shadow receiver plane
    const shadowPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(2, 2),
      new THREE.ShadowMaterial({ opacity: 0.15 }),
    );
    shadowPlane.rotation.x = -Math.PI / 2;
    shadowPlane.position.y = box.min.y - centre.y;
    shadowPlane.receiveShadow = true;
    scene.add(shadowPlane);

    // ── Animator ──────────────────────────────────────────────────────────────
    const animator = new IronManAnimator(parts);
    const onPointerEnter = () => animator.greet();
    canvas.addEventListener("pointerenter", onPointerEnter);

    // ── Render loop ───────────────────────────────────────────────────────────
    let animId: number;
    let last = performance.now();
    function frame() {
      animId = requestAnimationFrame(frame);
      const now = performance.now();
      if (document.hidden) { last = now; return; }
      if (now - last < 1000 / 30) return;
      const dt  = Math.min((now - last) / 1000, 0.05);
      last = now;
      animator.setState(stateRef.current);
      animator.update(dt);
      renderer.render(scene, camera);
    }
    frame();

    return () => {
      cancelAnimationFrame(animId);
      canvas.removeEventListener("mousedown", onMouseDown);
      canvas.removeEventListener("pointerenter", onPointerEnter);
      const geometries = new Set<THREE.BufferGeometry>();
      const materials = new Set<THREE.Material>();
      scene.traverse((object) => {
        if (object instanceof THREE.Mesh) {
          geometries.add(object.geometry);
          const meshMaterials = Array.isArray(object.material) ? object.material : [object.material];
          meshMaterials.forEach((material) => materials.add(material));
        }
      });
      geometries.forEach((geometry) => geometry.dispose());
      materials.forEach((material) => material.dispose());
      renderer.dispose();
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [width, height]);

  return (
    <canvas
      ref={canvasRef}
      width={width}
      height={height}
      aria-label="Rony, a tiny animated Iron Man desktop toy"
      style={{ display: "block", background: "transparent", cursor: "grab" }}
    />
  );
}
