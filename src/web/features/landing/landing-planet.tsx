import { useEffect, useRef } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";

const PLANET_RADIUS = 1.15;
const RING_INNER = 1.45;
const RING_OUTER = 2.55;
const SATURN_TILT = THREE.MathUtils.degToRad(26.7);

function remapRingUVs(geometry: THREE.RingGeometry, inner: number, outer: number) {
  const position = geometry.getAttribute("position");
  const uv = geometry.getAttribute("uv");
  const vertex = new THREE.Vector3();
  for (let i = 0; i < position.count; i++) {
    vertex.fromBufferAttribute(position, i);
    const radius = vertex.length();
    uv.setXY(i, (radius - inner) / (outer - inner), 0.5);
  }
  uv.needsUpdate = true;
}

function createStarfield() {
  const count = 2800;
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const color = new THREE.Color();
  for (let i = 0; i < count; i++) {
    const radius = 18 + Math.random() * 42;
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(2 * Math.random() - 1);
    positions[i * 3] = radius * Math.sin(phi) * Math.cos(theta);
    positions[i * 3 + 1] = radius * Math.sin(phi) * Math.sin(theta);
    positions[i * 3 + 2] = radius * Math.cos(phi);
    const shade = 0.65 + Math.random() * 0.35;
    color.setHSL(0.6, 0.28 * Math.random() + 0.12, shade);
    colors[i * 3] = color.r;
    colors[i * 3 + 1] = color.g;
    colors[i * 3 + 2] = color.b;
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  const material = new THREE.PointsMaterial({
    size: 0.08,
    vertexColors: true,
    transparent: true,
    opacity: 0.9,
    depthWrite: false,
    sizeAttenuation: true,
  });
  return new THREE.Points(geometry, material);
}

function mixChannel(from: number, to: number, t: number) {
  return from + (to - from) * t;
}

function smoothstep(edge0: number, edge1: number, value: number) {
  const t = Math.min(1, Math.max(0, (value - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

function paintNeptuneMap(texture: THREE.Texture) {
  const image = texture.image as CanvasImageSource & { width: number; height: number };
  const canvas = document.createElement("canvas");
  canvas.width = image.width;
  canvas.height = image.height;
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!context) return;

  context.drawImage(image, 0, 0);
  const frame = context.getImageData(0, 0, canvas.width, canvas.height);
  const pixels = frame.data;
  const deep = [6, 24, 92];
  const mid = [14, 68, 172];
  const high = [32, 112, 206];
  const ice = [86, 164, 222];

  for (let i = 0; i < pixels.length; i += 4) {
    const luma = (0.2126 * pixels[i] + 0.7152 * pixels[i + 1] + 0.0722 * pixels[i + 2]) / 255;
    const body = smoothstep(0.18, 0.58, luma);
    const crest = smoothstep(0.52, 0.9, luma);
    pixels[i] = mixChannel(mixChannel(deep[0], mid[0], body), mixChannel(high[0], ice[0], crest), crest);
    pixels[i + 1] = mixChannel(mixChannel(deep[1], mid[1], body), mixChannel(high[1], ice[1], crest), crest);
    pixels[i + 2] = mixChannel(mixChannel(deep[2], mid[2], body), mixChannel(high[2], ice[2], crest), crest);
  }

  context.putImageData(frame, 0, 0);
  texture.image = canvas;
  texture.needsUpdate = true;
}

function createAtmosphere() {
  const material = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.BackSide,
    blending: THREE.AdditiveBlending,
    uniforms: {
      glowColor: { value: new THREE.Color("#2f78f0") },
    },
    vertexShader: `
      varying vec3 vNormal;
      void main() {
        vNormal = normalize(normalMatrix * normal);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 glowColor;
      varying vec3 vNormal;
      void main() {
        float intensity = pow(0.72 - dot(vNormal, vec3(0.0, 0.0, 1.0)), 2.4);
        gl_FragColor = vec4(glowColor, 1.0) * intensity;
      }
    `,
  });
  return new THREE.Mesh(new THREE.SphereGeometry(PLANET_RADIUS * 1.18, 64, 64), material);
}

export function LandingPlanet() {
  const hostRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 80);
    camera.position.set(0, 0.85, 6.4);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setClearColor(0x000000, 0);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.style.display = "block";
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";
    renderer.domElement.style.touchAction = "none";
    host.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.06;
    controls.enablePan = false;
    controls.enableZoom = false;
    controls.autoRotate = !reduceMotion;
    controls.autoRotateSpeed = 0.55;
    controls.minPolarAngle = Math.PI * 0.28;
    controls.maxPolarAngle = Math.PI * 0.72;
    controls.rotateSpeed = 0.7;

    scene.add(new THREE.AmbientLight(0x1a3d78, 0.42));
    const sun = new THREE.DirectionalLight(0xd4e6ff, 2.45);
    sun.position.set(-4.6, 2.4, 3.8);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.camera.near = 0.5;
    sun.shadow.camera.far = 16;
    sun.shadow.camera.left = -4;
    sun.shadow.camera.right = 4;
    sun.shadow.camera.top = 4;
    sun.shadow.camera.bottom = -4;
    scene.add(sun);
    scene.add(new THREE.HemisphereLight(0x6eafff, 0x06101f, 0.38));

    const stars = createStarfield();
    scene.add(stars);

    const planetGroup = new THREE.Group();
    planetGroup.rotation.z = SATURN_TILT;
    scene.add(planetGroup);

    const loader = new THREE.TextureLoader();
    const planetMap = loader.load("/planet/saturn.jpg", paintNeptuneMap);
    planetMap.colorSpace = THREE.SRGBColorSpace;
    planetMap.anisotropy = renderer.capabilities.getMaxAnisotropy();

    const ringMap = loader.load("/planet/saturn-ring.png");
    ringMap.colorSpace = THREE.SRGBColorSpace;
    ringMap.anisotropy = renderer.capabilities.getMaxAnisotropy();
    ringMap.wrapS = THREE.ClampToEdgeWrapping;
    ringMap.wrapT = THREE.ClampToEdgeWrapping;

    const planet = new THREE.Mesh(
      new THREE.SphereGeometry(PLANET_RADIUS, 96, 96),
      new THREE.MeshStandardMaterial({
        map: planetMap,
        color: new THREE.Color("#ffffff"),
        roughness: 0.72,
        metalness: 0.08,
      }),
    );
    planet.castShadow = true;
    planet.receiveShadow = true;
    planetGroup.add(planet);
    planetGroup.add(createAtmosphere());

    const ringGeometry = new THREE.RingGeometry(RING_INNER, RING_OUTER, 192, 8);
    remapRingUVs(ringGeometry, RING_INNER, RING_OUTER);
    const rings = new THREE.Mesh(
      ringGeometry,
      new THREE.MeshStandardMaterial({
        map: ringMap,
        color: new THREE.Color("#b7d4ff"),
        transparent: true,
        side: THREE.DoubleSide,
        roughness: 0.86,
        metalness: 0.06,
        depthWrite: false,
        alphaTest: 0.04,
      }),
    );
    rings.rotation.x = Math.PI / 2;
    rings.castShadow = true;
    rings.receiveShadow = true;
    planetGroup.add(rings);

    const placePlanet = (width: number) => {
      const wide = width >= 900;
      planetGroup.position.set(wide ? 1.85 : 0, wide ? 0.28 : 1.55, 0);
      planetGroup.scale.setScalar(wide ? 1 : 0.78);
      controls.target.set(wide ? 0.15 : 0, wide ? 0.05 : 0.85, 0);
      camera.position.set(wide ? -0.35 : 0, wide ? 0.95 : 0.55, wide ? 6.8 : 9.4);
      controls.update();
    };

    const resize = () => {
      const width = host.clientWidth;
      const height = host.clientHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      camera.aspect = width / Math.max(height, 1);
      camera.updateProjectionMatrix();
      renderer.setPixelRatio(dpr);
      renderer.setSize(width, height, false);
      placePlanet(width);
    };

    let frame = 0;
    const tick = () => {
      if (!reduceMotion) {
        planet.rotation.y += 0.0018;
        rings.rotation.z += 0.0007;
        stars.rotation.y += 0.00015;
      }
      controls.update();
      renderer.render(scene, camera);
      frame = requestAnimationFrame(tick);
    };

    resize();
    tick();
    const observer = new ResizeObserver(resize);
    observer.observe(host);

    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      controls.dispose();
      scene.traverse((object) => {
        if (object instanceof THREE.Mesh || object instanceof THREE.Points) {
          object.geometry.dispose();
          const materials = Array.isArray(object.material) ? object.material : [object.material];
          for (const material of materials) material.dispose();
        }
      });
      planetMap.dispose();
      ringMap.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, []);

  return (
    <div
      ref={hostRef}
      role="img"
      aria-label="Blue planet with rings. Drag to rotate."
      className="absolute inset-0 h-full w-full cursor-grab active:cursor-grabbing"
    />
  );
}
