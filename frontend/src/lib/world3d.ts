import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { AgeId } from '../models/ageConfig';

/**
 * The 3D world behind the game, built from the motifs of the cover art: people leaving a cave,
 * a glowing city, the ring station, the Earth, and ships on a stream of light.
 * Everything is generated here; there are no model or image files.
 */
export interface WorldView {
  age: AgeId;
  /** Buildings in the settlement. */
  buildings: number;
  /** 0 = only huts, 1 = the tallest towers. */
  tallness: number;
  /** People walking at the same time without any clicks. */
  crowd: number;
  /** An ark is ready to leave. */
  hasArk: boolean;
}

interface Look {
  sky: [string, string, string];
  glow: string;
  ground: string;
  mountains: string;
  station: { scale: number; x: number; y: number } | null;
  planet: { radius: number; x: number; y: number; isMoon: boolean };
  ships: number;
  /** Strength of the coloured clouds in the sky. */
  nebula?: number;
  isAlien?: boolean;
  /** A ringworld arches over the horizon. */
  hasArch?: boolean;
  /** A black hole takes the place of the planet. */
  hasBlackHole?: boolean;
}

const looks: Record<AgeId, Look> = {
  dawn: {
    sky: ['#040a1c', '#10356f', '#5c9fe6'],
    glow: '#ffb273',
    ground: '#12294d',
    mountains: '#1f4a86',
    station: null,
    planet: { radius: 3.2, x: 15, y: 13, isMoon: true },
    ships: 0,
  },
  city: {
    sky: ['#030716', '#13296b', '#6673d8'],
    glow: '#ffa27a',
    ground: '#0c1a3a',
    mountains: '#203a7c',
    station: { scale: 0.8, x: -9, y: 14 },
    planet: { radius: 3.4, x: 21, y: 14, isMoon: true },
    ships: 2,
  },
  frontier: {
    sky: ['#020c1c', '#0b3f74', '#56bdee'],
    glow: '#bdf0ff',
    ground: '#0d2b47',
    mountains: '#2f6ea6',
    station: { scale: 0.95, x: -6, y: 13 },
    planet: { radius: 4, x: 21, y: 13, isMoon: true },
    ships: 3,
  },
  space: {
    sky: ['#010208', '#050d2b', '#153a93'],
    glow: '#4d8dff',
    ground: '#1c2748',
    mountains: '#283a70',
    station: { scale: 1.25, x: -10, y: 13 },
    planet: { radius: 9, x: 20, y: 11, isMoon: false },
    ships: 5,
  },
  stars: {
    sky: ['#02051a', '#0a2360', '#2b7fd0'],
    glow: '#8fe0ff',
    ground: '#14304f',
    mountains: '#24588a',
    station: { scale: 0.9, x: -13, y: 15 },
    planet: { radius: 7, x: 21, y: 13, isMoon: false },
    ships: 6,
    nebula: 0.55,
    isAlien: true,
    hasArch: true,
  },
  beyond: {
    sky: ['#020210', '#0d0f45', '#3a3cc0'],
    glow: '#8a7dff',
    ground: '#171c4c',
    mountains: '#2c3288',
    station: { scale: 1, x: -11, y: 14 },
    planet: { radius: 9, x: 9, y: 16, isMoon: false },
    ships: 7,
    nebula: 1,
    hasBlackHole: true,
  },
};

const firstWorldAges: AgeId[] = ['dawn', 'city', 'frontier'];

/* Launch timeline in seconds; `LaunchOverlay` ends the flight at 7.6. */
const IGNITION = 1.3;
const WARP = 4.7;
const ARK_HOME = new THREE.Vector3(-2.6, 0, -4.5);

const MAX_WALKERS = 40;
const WALK_START = -8.4;
const CAMERA_HOME = new THREE.Vector3(0, 2.7, 13);
const CAMERA_TARGET = new THREE.Vector3(0.4, 3.7, -8);

/** Stable pseudo-random number in [0, 1), so the same settlement always looks the same. */
const hash = (n: number): number => {
  const x = Math.sin(n * 127.1 + 11.7) * 43758.5453;
  return x - Math.floor(x);
};

const paintCanvas = (
  width: number,
  height: number,
  paint: (ctx: CanvasRenderingContext2D) => void,
): THREE.CanvasTexture => {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    paint(ctx);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
};

const createGlowTexture = () =>
  paintCanvas(128, 128, (ctx) => {
    const glow = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
    glow.addColorStop(0, 'rgba(255,255,255,1)');
    glow.addColorStop(0.25, 'rgba(255,255,255,0.45)');
    glow.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, 128, 128);
  });

/** One tile covers 2 x 4 world units of facade. */
const createWindowTexture = () => {
  const texture = paintCanvas(128, 256, (ctx) => {
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, 128, 256);
    for (let row = 0; row < 16; row++) {
      for (let column = 0; column < 8; column++) {
        const n = row * 8 + column;
        if (hash(n) > 0.5) {
          ctx.fillStyle = hash(n + 200) > 0.62 ? '#ffd9a0' : '#8fd0ff';
          ctx.globalAlpha = 0.35 + hash(n + 400) * 0.65;
          ctx.fillRect(column * 16 + 4, row * 16 + 4, 7, 9);
        }
      }
    }
  });
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.anisotropy = 4;
  return texture;
};

const NOISE_GLSL = /* glsl */ `
  float hash3(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
  float noise(vec3 p) {
    vec3 i = floor(p);
    vec3 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(mix(hash3(i), hash3(i + vec3(1,0,0)), f.x),
          mix(hash3(i + vec3(0,1,0)), hash3(i + vec3(1,1,0)), f.x), f.y),
      mix(mix(hash3(i + vec3(0,0,1)), hash3(i + vec3(1,0,1)), f.x),
          mix(hash3(i + vec3(0,1,1)), hash3(i + vec3(1,1,1)), f.x), f.y), f.z);
  }
  float fbm(vec3 p) {
    return noise(p) * 0.5 + noise(p * 2.1) * 0.25 + noise(p * 4.3) * 0.13 + noise(p * 9.0) * 0.07;
  }
`;

const createSky = () =>
  new THREE.Mesh(
    new THREE.SphereGeometry(95, 24, 16),
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: {
        top: { value: new THREE.Color() },
        middle: { value: new THREE.Color() },
        horizon: { value: new THREE.Color() },
        nebula: { value: 0 },
        time: { value: 0 },
      },
      vertexShader: /* glsl */ `
        varying float height;
        varying vec3 direction;
        void main() {
          direction = normalize(position);
          height = direction.y;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }`,
      fragmentShader: /* glsl */ `
        uniform vec3 top;
        uniform vec3 middle;
        uniform vec3 horizon;
        uniform float nebula;
        uniform float time;
        varying float height;
        varying vec3 direction;
        ${NOISE_GLSL}
        void main() {
          vec3 color = mix(horizon, middle, smoothstep(0.0, 0.16, height));
          color = mix(color, top, smoothstep(0.12, 0.42, height));
          if (nebula > 0.0) {
            vec3 p = direction * 3.2 + vec3(time * 0.006, 0.0, 0.0);
            float cloud = fbm(p + fbm(p * 1.7) * 1.4);
            float wisp = smoothstep(0.42, 0.8, cloud) * smoothstep(0.02, 0.2, height);
            vec3 tint = mix(vec3(0.1, 0.42, 1.0), vec3(0.62, 0.25, 0.95), fbm(p * 0.8 + 7.0) * 1.3);
            color += tint * wisp * nebula * 0.75;
          }
          gl_FragColor = vec4(color, 1.0);
          #include <colorspace_fragment>
        }`,
    }),
  );

const createPlanet = () =>
  new THREE.Mesh(
    new THREE.SphereGeometry(1, 48, 32),
    new THREE.ShaderMaterial({
      uniforms: { moon: { value: 0 }, alien: { value: 0 } },
      vertexShader: /* glsl */ `
        varying vec3 surface;
        varying vec3 viewNormal;
        varying vec3 worldNormal;
        void main() {
          surface = position;
          viewNormal = normalize(normalMatrix * normal);
          worldNormal = normalize(mat3(modelMatrix) * normal);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }`,
      fragmentShader: /* glsl */ `
        uniform float moon;
        uniform float alien;
        varying vec3 surface;
        varying vec3 viewNormal;
        varying vec3 worldNormal;
        ${NOISE_GLSL}
        void main() {
          float light = smoothstep(-0.25, 0.8, dot(worldNormal, normalize(vec3(-0.75, 0.45, 0.55))));
          float land = smoothstep(0.47, 0.52, fbm(surface * 2.2 + 4.0));
          float clouds = smoothstep(0.5, 0.68, fbm(surface * vec3(3.0, 6.0, 3.0) + 9.0));
          vec3 earth = mix(vec3(0.02, 0.13, 0.42), vec3(0.09, 0.27, 0.2), land);
          vec3 eden = mix(vec3(0.03, 0.3, 0.42), vec3(0.42, 0.2, 0.55), land);
          earth = mix(earth, eden, alien);
          earth = mix(earth, vec3(0.75, 0.87, 1.0), clouds * 0.75);
          float cities = land * step(0.8, noise(surface * 46.0)) * (1.0 - light);
          vec3 color = earth * (light * 1.5 + 0.03) + vec3(1.0, 0.68, 0.3) * cities * 0.8;
          float craters = fbm(surface * 5.0);
          vec3 lunar = mix(vec3(0.3, 0.42, 0.62), vec3(0.75, 0.86, 1.0), craters) * (light + 0.05);
          color = mix(color, lunar, moon);
          float rim = pow(1.0 - max(viewNormal.z, 0.0), 2.6);
          color += vec3(0.2, 0.55, 1.0) * rim * (light + 0.2) * mix(1.7, 0.35, moon);
          gl_FragColor = vec4(color, 1.0);
          #include <colorspace_fragment>
        }`,
    }),
  );

/** A low-poly mountain range; several of them at different depths give the parallax. */
const createRange = (seed: number, height: number, z: number): THREE.Mesh => {
  const geometry = new THREE.PlaneGeometry(120, 12, 70, 5);
  geometry.rotateX(-Math.PI / 2);
  const position = geometry.attributes.position;
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i);
    const depth = position.getZ(i);
    const crest = 1 - Math.min(1, Math.abs(depth) / 6);
    const wave = 0.5 + 0.3 * Math.sin(x * 0.17 + seed) + 0.2 * Math.sin(x * 0.43 + seed * 3);
    position.setY(i, crest * height * (wave * 0.75 + hash(i + seed * 100) * 0.35) - 0.3);
  }
  geometry.computeVertexNormals();
  const mesh = new THREE.Mesh(
    geometry,
    new THREE.MeshStandardMaterial({ flatShading: true, roughness: 1 }),
  );
  mesh.position.z = z;
  return mesh;
};

const createGround = (): THREE.Mesh => {
  const geometry = new THREE.PlaneGeometry(130, 60, 80, 40);
  geometry.rotateX(-Math.PI / 2);
  const position = geometry.attributes.position;
  for (let i = 0; i < position.count; i++) {
    position.setY(i, (hash(i) - 0.5) * 0.22 - 0.08);
  }
  geometry.computeVertexNormals();
  const mesh = new THREE.Mesh(
    geometry,
    new THREE.MeshStandardMaterial({ flatShading: true, roughness: 0.9 }),
  );
  mesh.position.z = -14;
  return mesh;
};

const createRock = (seed: number, size: number): THREE.BufferGeometry => {
  const geometry = new THREE.IcosahedronGeometry(size, 1);
  const position = geometry.attributes.position;
  const vertex = new THREE.Vector3();
  for (let i = 0; i < position.count; i++) {
    vertex.fromBufferAttribute(position, i);
    // vertices at the same place must move together, or the rock tears open
    const key = Math.round(vertex.x * 50) + Math.round(vertex.y * 50) * 7 + vertex.z * 13;
    vertex.multiplyScalar(0.78 + hash(Math.round(key) + seed * 31) * 0.44);
    position.setXYZ(i, vertex.x, vertex.y, vertex.z);
  }
  geometry.computeVertexNormals();
  return geometry;
};

/** The cave from the first chapter of the story, with firelight inside. */
const createCave = (glow: THREE.Texture): THREE.Group => {
  const cave = new THREE.Group();
  const rocks: THREE.BufferGeometry[] = [];
  for (let i = 0; i <= 10; i++) {
    const angle = (i / 10) * Math.PI;
    const rock = createRock(i + 1, 0.95 + hash(i + 40) * 0.6);
    rock.translate(Math.cos(angle) * 2.3, Math.sin(angle) * 2.7, hash(i + 60) * 0.5);
    rocks.push(rock);
  }
  for (let i = 0; i < 12; i++) {
    const rock = createRock(i + 20, 1.6 + hash(i + 80) * 1.4);
    rock.translate(-1 - hash(i + 90) * 7, hash(i + 100) * 4.4, -2 - hash(i + 110) * 3);
    rocks.push(rock);
  }
  const stone = new THREE.MeshStandardMaterial({
    color: '#35558c',
    flatShading: true,
    roughness: 1,
  });
  const mouth = new THREE.Mesh(
    new THREE.CircleGeometry(2.4, 24),
    new THREE.MeshBasicMaterial({ color: '#1a0d08' }),
  );
  mouth.position.set(0, 0.3, -0.5);
  const fire = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: glow,
      color: '#ff9a4a',
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  fire.position.set(0.1, 0.8, 0);
  fire.scale.setScalar(4.6);
  const light = new THREE.PointLight('#ff9a52', 26, 11);
  light.position.set(0.6, 1.3, 1.6);
  cave.add(new THREE.Mesh(mergeGeometries(rocks), stone), mouth, fire, light);
  cave.position.set(-9, 0, -1.6);
  cave.rotation.y = 0.45;
  return cave;
};

/** The rotating ring station: a segmented rim, spokes and a hub, with rows of lit windows. */
const createStation = (): THREE.Group => {
  const hull: THREE.BufferGeometry[] = [];
  const lights: THREE.BufferGeometry[] = [];
  const place = (geometry: THREE.BufferGeometry, angle: number, radius: number) => {
    geometry.translate(0, radius, 0);
    geometry.rotateZ(angle);
    return geometry;
  };
  const segments = 40;
  for (let i = 0; i < segments; i++) {
    const angle = (i / segments) * Math.PI * 2;
    const isWide = i % 5 === 0;
    hull.push(
      place(new THREE.BoxGeometry(0.84, isWide ? 0.95 : 0.66, isWide ? 1.7 : 1.3), angle, 5),
    );
    lights.push(place(new THREE.BoxGeometry(0.6, 0.06, 1.36), angle, 4.72));
    lights.push(place(new THREE.BoxGeometry(0.42, 0.1, 1.36), angle, 5.08));
  }
  for (let i = 0; i < 4; i++) {
    const angle = (i / 4) * Math.PI * 2 + 0.3;
    hull.push(place(new THREE.CylinderGeometry(0.16, 0.24, 4.4, 8), angle, 2.5));
    lights.push(place(new THREE.BoxGeometry(0.06, 3.4, 0.5), angle, 2.6));
  }
  const hub = [
    new THREE.CylinderGeometry(0.95, 0.95, 2.6, 16),
    new THREE.CylinderGeometry(0.6, 0.35, 2.2, 12).translate(0, 2.2, 0),
    new THREE.CylinderGeometry(0.4, 0.6, 1.6, 12).translate(0, -2, 0),
  ];
  hub.forEach((part) => hull.push(part.rotateX(Math.PI / 2)));

  const ring = new THREE.Group();
  ring.name = 'ring';
  ring.add(
    new THREE.Mesh(
      mergeGeometries(hull),
      new THREE.MeshStandardMaterial({
        color: '#7f9ccc',
        metalness: 0.55,
        roughness: 0.45,
        flatShading: true,
        fog: false,
      }),
    ),
    new THREE.Mesh(
      mergeGeometries(lights),
      new THREE.MeshBasicMaterial({ color: '#8fdcff', fog: false }),
    ),
  );
  const station = new THREE.Group();
  station.add(ring);
  station.rotation.set(0.25, -0.75, 0.12);
  station.position.z = -34;
  return station;
};

const createShip = (glow: THREE.Texture): THREE.Group => {
  const body = mergeGeometries([
    new THREE.BoxGeometry(0.34, 0.24, 1.3),
    new THREE.ConeGeometry(0.2, 0.7, 4).rotateX(Math.PI / 2).translate(0, 0, 0.95),
    new THREE.BoxGeometry(1.15, 0.06, 0.5).translate(0, 0, -0.3),
    new THREE.BoxGeometry(0.08, 0.36, 0.4).translate(0, 0.22, -0.4),
  ]);
  const engine = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: glow,
      color: '#5ab4ff',
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
    }),
  );
  engine.position.z = -0.85;
  engine.scale.setScalar(1.5);
  const ship = new THREE.Group();
  ship.add(
    new THREE.Mesh(
      body,
      new THREE.MeshStandardMaterial({
        color: '#b7cbed',
        metalness: 0.4,
        roughness: 0.5,
        flatShading: true,
      }),
    ),
    engine,
  );
  return ship;
};

/** A ringworld: we stand on one side and see the rest of it rise over the horizon. */
const createArch = (): THREE.Mesh<THREE.CylinderGeometry, THREE.ShaderMaterial> => {
  const arch = new THREE.Mesh(
    new THREE.CylinderGeometry(36, 36, 5, 160, 1, true).rotateX(Math.PI / 2),
    new THREE.ShaderMaterial({
      side: THREE.DoubleSide,
      vertexShader: /* glsl */ `
        varying vec2 place;
        varying vec3 surface;
        void main() {
          place = uv;
          surface = position;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }`,
      fragmentShader: /* glsl */ `
        varying vec2 place;
        varying vec3 surface;
        ${NOISE_GLSL}
        void main() {
          float land = smoothstep(0.46, 0.52, fbm(surface * 0.28));
          float clouds = smoothstep(0.5, 0.7, fbm(surface * 0.5 + 20.0));
          vec3 color = mix(vec3(0.05, 0.24, 0.6), vec3(0.16, 0.42, 0.34), land);
          color = mix(color, vec3(0.8, 0.9, 1.0), clouds * 0.7);
          float day = 0.45 + 0.55 * smoothstep(-0.3, 0.6, sin(place.x * 25.1 + 1.0));
          float wall = smoothstep(0.42, 0.47, abs(place.y - 0.5));
          color = mix(color * day, vec3(0.55, 0.85, 1.0), wall);
          gl_FragColor = vec4(color, 1.0);
          #include <colorspace_fragment>
        }`,
    }),
  );
  arch.position.set(-4, -8, -52);
  arch.rotation.y = 0.62;
  return arch;
};

/** The black hole at the galactic core: a shadow, its light ring and the bent, glowing disc. */
const createBlackHole = () => {
  const hole = new THREE.Mesh(
    new THREE.PlaneGeometry(2, 2),
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { time: { value: 0 } },
      vertexShader: /* glsl */ `
        varying vec2 p;
        void main() {
          p = position.xy;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }`,
      fragmentShader: /* glsl */ `
        uniform float time;
        varying vec2 p;
        ${NOISE_GLSL}
        float streaks(vec2 q, float r) {
          float turn = time * 0.5 / (0.3 + r);
          vec2 spun = mat2(cos(turn), -sin(turn), sin(turn), cos(turn)) * q / r;
          return 0.45 + 0.9 * noise(vec3(spun * 2.5, r * 16.0));
        }
        void main() {
          vec2 q = mat2(0.96, -0.28, 0.28, 0.96) * p;
          float r = length(q);
          float shadow = 1.0 - smoothstep(0.27, 0.285, r);
          float ring = exp(-abs(r - 0.295) * 70.0) * 1.6;
          // light from behind the hole, bent over and under it
          float halo = smoothstep(0.28, 0.33, r) * (1.0 - smoothstep(0.36, 0.56, r)) * streaks(q, r);
          // the near side of the disc passes in front of the shadow
          vec2 flat_ = vec2(q.x, q.y * 8.0);
          float d = length(flat_);
          float disc = smoothstep(0.34, 0.42, d) * (1.0 - smoothstep(0.55, 0.98, d)) * streaks(flat_, d);
          disc *= q.y > 0.0 ? 1.0 - shadow : 1.0;
          float doppler = 1.0 - q.x * 0.6;
          float light = (ring + halo * 0.8 + disc * 1.5) * doppler;
          vec3 hot = mix(vec3(0.2, 0.35, 1.0), vec3(1.0, 0.74, 0.45), smoothstep(0.75, 0.3, min(r, d)));
          gl_FragColor = vec4(hot * min(light, 1.25), clamp(shadow + light, 0.0, 1.0));
          #include <colorspace_fragment>
        }`,
    }),
  );
  hole.renderOrder = 1;
  return hole;
};

/** The ark: a tall ship that waits beside the settlement until the player leaves. */
const createArk = (glow: THREE.Texture) => {
  const ark = new THREE.Group();
  const hull = mergeGeometries([
    new THREE.CylinderGeometry(0.62, 0.78, 3.4, 12).translate(0, 2.5, 0),
    new THREE.CylinderGeometry(0.04, 0.62, 1.8, 12).translate(0, 5.1, 0),
    new THREE.CylinderGeometry(0.78, 0.5, 0.5, 12).translate(0, 0.55, 0),
    ...[0, 1, 2, 3].flatMap((i) => [
      new THREE.CylinderGeometry(0.2, 0.26, 2, 8)
        .translate(0.98, 1.3, 0)
        .rotateY((i * Math.PI) / 2 + 0.4),
      new THREE.ConeGeometry(0.2, 0.6, 8).translate(0.98, 2.6, 0).rotateY((i * Math.PI) / 2 + 0.4),
    ]),
  ]);
  const lights = mergeGeometries(
    [1.6, 2.2, 2.8, 3.4, 4].map((y) =>
      new THREE.CylinderGeometry(0.72 - y * 0.02, 0.74 - y * 0.02, 0.09, 12).translate(0, y, 0),
    ),
  );
  const flame = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: glow,
      color: '#8fc8ff',
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
    }),
  );
  flame.position.y = -0.6;
  const light = new THREE.PointLight('#8fc8ff', 0, 30);
  light.position.y = -0.4;
  ark.add(
    new THREE.Mesh(
      hull,
      new THREE.MeshStandardMaterial({
        color: '#dbe8ff',
        metalness: 0.35,
        roughness: 0.4,
        flatShading: true,
        fog: false,
      }),
    ),
    new THREE.Mesh(lights, new THREE.MeshBasicMaterial({ color: '#ffd873', fog: false })),
    flame,
    light,
  );
  ark.position.copy(ARK_HOME);
  return { ark, flame, light };
};

/** Exhaust that rolls outwards over the ground during lift-off. */
const createSmoke = (glow: THREE.Texture) => {
  const count = 220;
  const seeds = new Float32Array(count * 3);
  for (let i = 0; i < seeds.length; i++) {
    seeds[i] = hash(i + 3000);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(seeds, 3));
  const smoke = new THREE.Points(
    geometry,
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { time: { value: 0 }, map: { value: glow } },
      vertexShader: /* glsl */ `
        uniform float time;
        varying float fade;
        void main() {
          float age = time - position.x * 2.6;
          float life = clamp(age / 2.8, 0.0, 1.0);
          float angle = position.y * 6.2832;
          float reach = (1.0 - pow(1.0 - life, 2.5)) * (2.0 + position.z * 6.0);
          vec3 spot = vec3(cos(angle) * reach, 0.3 + life * (0.6 + position.z * 1.6), sin(angle) * reach * 0.6);
          fade = age > 0.0 ? smoothstep(0.0, 0.1, life) * (1.0 - life) : 0.0;
          vec4 view = modelViewMatrix * vec4(spot, 1.0);
          gl_Position = projectionMatrix * view;
          gl_PointSize = (700.0 + 1500.0 * life) / -view.z;
        }`,
      fragmentShader: /* glsl */ `
        uniform sampler2D map;
        varying float fade;
        void main() {
          gl_FragColor = vec4(vec3(0.62, 0.78, 1.0), texture2D(map, gl_PointCoord).r * fade * 0.4);
        }`,
    }),
  );
  smoke.position.copy(ARK_HOME);
  smoke.frustumCulled = false;
  return smoke;
};

/** Stars that stretch into lines at light speed; lives in front of the camera. */
const createWarp = () => {
  const count = 900;
  const positions = new Float32Array(count * 6);
  const tails = new Float32Array(count * 2);
  for (let i = 0; i < count; i++) {
    const angle = hash(i + 5000) * Math.PI * 2;
    const radius = 1 + hash(i + 6000) * 22;
    for (let end = 0; end < 2; end++) {
      positions[i * 6 + end * 3] = Math.cos(angle) * radius;
      positions[i * 6 + end * 3 + 1] = Math.sin(angle) * radius;
      positions[i * 6 + end * 3 + 2] = hash(i + 7000) * 90;
      tails[i * 2 + end] = end;
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('tail', new THREE.BufferAttribute(tails, 1));
  const warp = new THREE.LineSegments(
    geometry,
    new THREE.ShaderMaterial({
      transparent: true,
      depthTest: false,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: { time: { value: 0 } },
      vertexShader: /* glsl */ `
        uniform float time;
        attribute float tail;
        varying float shine;
        varying float tone;
        void main() {
          float travelled = 14.0 * time + 18.0 * time * time;
          float z = mod(position.z + travelled, 90.0) - 90.0;
          float stretch = 0.3 + min(time, 2.5) * 9.0;
          shine = (1.0 - tail) * smoothstep(-90.0, -50.0, z) * min(1.0, time * 2.0);
          tone = fract(position.z * 0.7);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position.xy, z - tail * stretch, 1.0);
        }`,
      fragmentShader: /* glsl */ `
        varying float shine;
        varying float tone;
        void main() {
          gl_FragColor = vec4(mix(vec3(0.35, 0.65, 1.0), vec3(0.85, 0.93, 1.0), tone) * shine, 1.0);
        }`,
    }),
  );
  warp.frustumCulled = false;
  warp.renderOrder = 10;
  return warp;
};

/** From the cave mouth, past the city and up to the planet: the line that runs through the cover. */
const streamPath = new THREE.CatmullRomCurve3([
  new THREE.Vector3(-15, -0.6, 4),
  new THREE.Vector3(-4, 0.5, 2.4),
  new THREE.Vector3(5, 1.5, -1),
  new THREE.Vector3(12, 4.4, -9),
  new THREE.Vector3(13, 8.5, -22),
  new THREE.Vector3(19, 11, -46),
]);

const createStream = (): { mesh: THREE.Group; time: THREE.IUniform<number> } => {
  const time = { value: 0 };
  const mesh = new THREE.Group();
  for (let strand = 0; strand < 6; strand++) {
    const points = streamPath.getPoints(40).map((point, i) => {
      const spread = 0.12 + Math.sin((i / 40) * Math.PI) * 0.5;
      point.y += Math.sin(i * 0.33 + strand * 1.7) * spread * 0.6;
      point.x += Math.cos(i * 0.27 + strand * 2.1) * spread * 0.6;
      return point;
    });
    const material = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: { time, seed: { value: hash(strand + 5) } },
      vertexShader: /* glsl */ `
        varying float along;
        void main() {
          along = uv.x;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }`,
      fragmentShader: /* glsl */ `
        uniform float time;
        uniform float seed;
        varying float along;
        void main() {
          float pulse = pow(fract(along * 2.5 - time * 0.22 + seed), 5.0);
          vec3 color = mix(vec3(0.12, 0.5, 1.0), vec3(0.5, 0.24, 1.0), fract(seed * 7.0) * 0.8);
          float ends = smoothstep(0.0, 0.12, along) * smoothstep(1.0, 0.85, along);
          gl_FragColor = vec4(color * (0.45 + pulse * 1.8) * ends, 1.0);
        }`,
    });
    const tube = new THREE.TubeGeometry(
      new THREE.CatmullRomCurve3(points),
      110,
      strand % 2 === 0 ? 0.035 : 0.018,
      5,
    );
    mesh.add(new THREE.Mesh(tube, material));
  }
  return { mesh, time };
};

const createStars = (): THREE.Points => {
  const count = 700;
  const positions = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const angle = (hash(i) - 0.5) * Math.PI * 1.1;
    const height = 0.1 + hash(i + 1000) * 0.8;
    const distance = 60 + hash(i + 2000) * 28;
    positions[i * 3] = Math.sin(angle) * distance;
    positions[i * 3 + 1] = height * distance * 0.7;
    positions[i * 3 + 2] = -Math.cos(angle) * distance;
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  return new THREE.Points(
    geometry,
    new THREE.PointsMaterial({ color: '#cfe4ff', size: 0.22, transparent: true, fog: false }),
  );
};

const createTower = (width: number, height: number, depth: number): THREE.BufferGeometry => {
  const tower = new THREE.BoxGeometry(width, height, depth);
  const { uv } = tower.attributes;
  for (let i = 0; i < uv.count; i++) {
    const isRoof = i >= 8 && i < 16; // BoxGeometry stores top and bottom as faces 3 and 4
    uv.setXY(i, isRoof ? 0 : (uv.getX(i) * width) / 2, isRoof ? 0 : (uv.getY(i) * height) / 4);
  }
  return tower;
};

/** Free GPU memory of everything below `root`. */
const disposeTree = (root: THREE.Object3D) => {
  root.traverse((object) => {
    if (object instanceof THREE.Mesh || object instanceof THREE.Points) {
      object.geometry.dispose();
    }
    const { material } = object as THREE.Mesh;
    [material].flat().forEach((m) => m?.dispose());
  });
};

interface Walker {
  x: number;
  z: number;
  home: number;
  speed: number;
  size: number;
  phase: number;
}

export class World3D {
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera = new THREE.PerspectiveCamera(42, 1, 0.1, 200);
  private glow = createGlowTexture();
  private windows = createWindowTexture();
  private sky = createSky();
  private planet = createPlanet();
  private station = createStation();
  private stream = createStream();
  private stars = createStars();
  private arch = createArch();
  private blackHole = createBlackHole();
  private ark = createArk(this.glow);
  private smoke: ReturnType<typeof createSmoke> | null = null;
  private warp: ReturnType<typeof createWarp> | null = null;
  private cave = createCave(this.glow);
  private ground = createGround();
  private ranges = [createRange(1.3, 9, -46), createRange(4.1, 6.5, -34), createRange(7.7, 4, -25)];
  private halo: THREE.Sprite;
  private cityGlow: THREE.Sprite;
  private settlement = new THREE.Group();
  private ships: THREE.Group[] = [];
  private walkers: Walker[] = [];
  private people: Record<'body' | 'head' | 'legA' | 'legB', THREE.InstancedMesh>;
  private view: WorldView | null = null;
  private pointer = new THREE.Vector2();
  private look = new THREE.Vector2();
  private elapsed = 0;

  /** Throws when the browser has no WebGL. */
  constructor(
    canvas: HTMLCanvasElement,
    private options: { isStill: boolean; isCinematic: boolean; isLaunch?: boolean },
  ) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.25;

    this.halo = this.createGlow(26);
    this.halo.position.set(7, 3, -52);
    this.cityGlow = this.createGlow(20);
    this.cityGlow.position.set(4.5, 1, -15);
    this.cityGlow.scale.set(26, 9, 1);

    const personMaterial = new THREE.MeshStandardMaterial({
      color: '#d7e9ff',
      emissive: '#7db9ff',
      emissiveIntensity: 0.55,
      roughness: 0.8,
    });
    const leg = new THREE.CapsuleGeometry(0.055, 0.3, 2, 6).translate(0, -0.18, 0);
    this.people = {
      body: this.createCrowd(
        new THREE.CapsuleGeometry(0.1, 0.3, 3, 8).scale(1, 1, 1.35),
        personMaterial,
      ),
      head: this.createCrowd(new THREE.SphereGeometry(0.1, 10, 8), personMaterial),
      legA: this.createCrowd(leg, personMaterial),
      legB: this.createCrowd(leg, personMaterial),
    };

    const sun = new THREE.DirectionalLight('#a9ccff', 2.1);
    sun.position.set(-9, 12, 9);
    const back = new THREE.DirectionalLight('#4a8dff', 1.5);
    back.position.set(9, 6, -14);
    this.scene.add(
      new THREE.HemisphereLight('#7fb2ff', '#0a1530', 1.3),
      sun,
      back,
      this.sky,
      this.stars,
      this.halo,
      this.planet,
      this.arch,
      this.blackHole,
      this.ark.ark,
      this.station,
      ...this.ranges,
      this.ground,
      this.cityGlow,
      this.settlement,
      this.cave,
      this.stream.mesh,
      ...Object.values(this.people),
    );
    this.scene.fog = new THREE.Fog('#000', 14, 75);
    if (this.options.isLaunch) {
      this.smoke = createSmoke(this.glow);
      this.warp = createWarp();
      this.warp.visible = false;
      this.camera.add(this.warp);
      this.scene.add(this.smoke, this.camera);
    }
  }

  setView(view: WorldView): void {
    const previous = this.view;
    this.view = view;
    this.ark.ark.visible = view.hasArk;
    if (previous?.age !== view.age) {
      this.applyLook(looks[view.age], view.age);
    }
    if (
      previous?.age !== view.age ||
      previous.buildings !== view.buildings ||
      previous.tallness !== view.tallness
    ) {
      this.buildSettlement(view);
    }
    if (this.options.isStill || this.walkers.length === 0) {
      // start with people already on their way
      this.walkers = Array.from({ length: view.crowd }, (_, i) => ({
        ...this.createWalker(false),
        x: WALK_START + 1 + (i / view.crowd) * 11,
        home: 9,
      }));
    }
    if (this.options.isStill) {
      this.render(0);
    }
  }

  resize(width: number, height: number): void {
    this.renderer.setSize(width, height, false);
    this.camera.aspect = width / height;
    // a tall phone screen needs a wider view to keep the city and the sky in the picture
    this.camera.fov = this.camera.aspect < 1 ? 58 : 42;
    this.camera.updateProjectionMatrix();
    if (this.options.isStill) {
      this.render(0);
    }
  }

  /** Where the player looks, from -1 to 1 on both axes. */
  lookAt(x: number, y: number): void {
    this.pointer.set(THREE.MathUtils.clamp(x, -1, 1), THREE.MathUtils.clamp(y, -1, 1));
  }

  addArrival(): void {
    if (this.walkers.length < MAX_WALKERS) {
      this.walkers.push(this.createWalker(true));
    }
  }

  render(seconds: number): void {
    this.elapsed += seconds;
    this.moveCamera(seconds);
    this.moveArk();
    this.sky.material.uniforms.time.value = this.elapsed;
    this.blackHole.material.uniforms.time.value = this.elapsed;
    this.stream.time.value = this.elapsed;
    const ring = this.station.getObjectByName('ring');
    if (ring) {
      ring.rotation.z = this.elapsed * 0.09;
    }
    this.planet.rotation.y = this.elapsed * 0.02;
    this.moveShips();
    this.moveWalkers(seconds);
    this.renderer.render(this.scene, this.camera);
  }

  dispose(): void {
    disposeTree(this.scene);
    Object.values(this.people).forEach((crowd) => crowd.dispose());
    this.glow.dispose();
    this.windows.dispose();
    this.renderer.dispose();
  }

  private createGlow(size: number): THREE.Sprite {
    const sprite = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: this.glow,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        transparent: true,
        fog: false,
      }),
    );
    sprite.scale.setScalar(size);
    return sprite;
  }

  private createCrowd(geometry: THREE.BufferGeometry, material: THREE.Material) {
    const crowd = new THREE.InstancedMesh(geometry, material, MAX_WALKERS);
    crowd.frustumCulled = false; // its bounds are those of a single person
    crowd.count = 0;
    return crowd;
  }

  private applyLook(look: Look, age: AgeId): void {
    const sky = this.sky.material.uniforms;
    sky.top.value.set(look.sky[0]);
    sky.middle.value.set(look.sky[1]);
    sky.horizon.value.set(look.sky[2]);
    // distant hills fade into the sky behind them
    this.scene.fog?.color.set(look.sky[1]);
    this.halo.material.color.set(look.glow);
    this.cityGlow.material.color.set('#2f8dff');
    this.cityGlow.material.opacity = age === 'dawn' ? 0.12 : 0.5;
    (this.ground.material as THREE.MeshStandardMaterial).color.set(look.ground);
    this.ranges.forEach((range) =>
      (range.material as THREE.MeshStandardMaterial).color.set(look.mountains),
    );
    (this.stars.material as THREE.PointsMaterial).opacity = firstWorldAges.includes(age) ? 0.6 : 1;
    sky.nebula.value = look.nebula ?? 0;
    this.arch.visible = Boolean(look.hasArch);
    this.blackHole.visible = Boolean(look.hasBlackHole);
    this.planet.visible = !look.hasBlackHole;
    this.blackHole.position.set(look.planet.x, look.planet.y, -50);
    this.blackHole.scale.setScalar(look.planet.radius * 1.9);

    this.planet.position.set(look.planet.x, look.planet.y, -50);
    this.planet.scale.setScalar(look.planet.radius);
    this.planet.material.uniforms.moon.value = look.planet.isMoon ? 1 : 0;
    this.planet.material.uniforms.alien.value = look.isAlien ? 1 : 0;

    this.station.visible = look.station !== null;
    if (look.station) {
      this.station.scale.setScalar(look.station.scale);
      this.station.position.x = look.station.x;
      this.station.position.y = look.station.y;
    }

    this.stream.mesh.visible = age !== 'dawn';
    this.cave.visible = firstWorldAges.includes(age);
    this.ships.forEach((ship) => {
      this.scene.remove(ship);
      disposeTree(ship);
    });
    this.ships = Array.from({ length: look.ships }, () => createShip(this.glow));
    if (look.ships > 0) {
      this.scene.add(...this.ships);
    }
  }

  private buildSettlement({ age, buildings, tallness }: WorldView): void {
    disposeTree(this.settlement);
    this.settlement.clear();
    const towers: THREE.BufferGeometry[] = [];
    const huts: THREE.BufferGeometry[] = [];
    const doors: THREE.BufferGeometry[] = [];
    const domes: THREE.BufferGeometry[] = [];

    for (let i = 0; i < buildings; i++) {
      const spread = 2.4 + 8 * Math.sqrt(i / 64);
      const x = 4.2 + (hash(i + 1) - 0.5) * 2 * spread;
      const z = -4.5 - hash(i + 100) * (3 + spread);
      const roll = hash(i + 500);
      if (!firstWorldAges.includes(age) && roll > 0.72) {
        const radius = 0.7 + hash(i + 600) * 0.9;
        domes.push(
          new THREE.SphereGeometry(radius, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2).translate(
            x,
            0,
            z,
          ),
        );
        towers.push(createTower(0.4, radius * 0.7, 0.4).translate(x, radius * 0.35, z));
      } else if (roll > tallness * 1.6) {
        const size = 0.5 + hash(i + 700) * 0.3;
        const turn = hash(i + 750) * 0.8 - 0.4;
        const wall = new THREE.BoxGeometry(size * 1.5, size, size * 1.3).translate(0, size / 2, 0);
        const roof = new THREE.ConeGeometry(size * 1.35, size * 0.95, 4)
          .rotateY(Math.PI / 4)
          .translate(0, size * 1.45, 0);
        const door = new THREE.PlaneGeometry(size * 0.38, size * 0.62).translate(
          0,
          size * 0.32,
          size * 0.66,
        );
        huts.push(wall.rotateY(turn).translate(x, 0, z), roof.rotateY(turn).translate(x, 0, z));
        doors.push(door.rotateY(turn).translate(x, 0, z));
      } else {
        const width = 0.6 + hash(i + 800) * 0.7;
        const height = 1 + hash(i + 900) ** 1.5 * 5.6 * tallness;
        towers.push(createTower(width, height, width).translate(x, height / 2, z));
        if (height > 3.2) {
          towers.push(
            createTower(width * 0.6, height * 0.2, width * 0.6).translate(x, height * 1.1, z),
            createTower(0.05, 1.1, 0.05).translate(x, height * 1.2 + 0.5, z),
          );
        }
      }
    }

    const add = (parts: THREE.BufferGeometry[], material: THREE.Material) => {
      if (parts.length > 0) {
        this.settlement.add(new THREE.Mesh(mergeGeometries(parts), material));
        parts.forEach((part) => part.dispose());
      } else {
        material.dispose();
      }
    };
    add(
      towers,
      new THREE.MeshStandardMaterial({
        color: '#2c4f96',
        roughness: 0.5,
        metalness: 0.3,
        emissive: '#ffffff',
        emissiveMap: this.windows,
        emissiveIntensity: 1.1,
      }),
    );
    add(
      huts,
      new THREE.MeshStandardMaterial({ color: '#3f5f97', flatShading: true, roughness: 1 }),
    );
    add(doors, new THREE.MeshBasicMaterial({ color: '#ffc27a', side: THREE.DoubleSide }));
    add(
      domes,
      new THREE.MeshStandardMaterial({
        color: '#8fd4ff',
        emissive: '#2a7fd0',
        emissiveIntensity: 0.35,
        transparent: true,
        opacity: 0.32,
        roughness: 0.1,
        depthWrite: false,
      }),
    );
  }

  private moveCamera(seconds: number): void {
    const ease = 1 - Math.exp(-seconds * 3.5);
    this.look.lerp(this.pointer, ease);
    const isMoving = !this.options.isStill;
    const drift = isMoving ? Math.sin(this.elapsed * 0.12) * 0.5 : 0;
    // age screens fly in towards the city
    const push = this.options.isCinematic ? 9 * Math.exp(-this.elapsed * 0.42) : 0;
    this.camera.position.set(
      CAMERA_HOME.x + this.look.x * 2.4 + drift - push * 0.35,
      CAMERA_HOME.y - this.look.y * 1.1 + push * 0.35,
      CAMERA_HOME.z + push,
    );
    if (this.options.isLaunch) {
      // look up after the ark, with a shake while the engines are close
      const height = this.ark.ark.position.y;
      const shake = this.elapsed > 0.5 ? 0.07 * Math.exp(-height * 0.08) : 0;
      this.camera.position.x += (Math.random() - 0.5) * shake;
      this.camera.position.y += (Math.random() - 0.5) * shake + height * 0.25;
      this.camera.lookAt(-1.8, 3.4 + height * 0.92, -6);
      return;
    }
    this.camera.lookAt(CAMERA_TARGET);
  }

  /** Ignition, lift-off and the jump to light speed; outside a launch the ark just waits. */
  private moveArk(): void {
    const { ark, flame, light } = this.ark;
    if (!this.options.isLaunch) {
      flame.scale.setScalar(1.6 + Math.sin(this.elapsed * 2) * 0.15);
      light.intensity = 3;
      return;
    }
    const power = THREE.MathUtils.clamp(this.elapsed / IGNITION, 0, 1);
    const flight = Math.max(0, this.elapsed - IGNITION);
    ark.position.y = 1.1 * flight ** 2.5;
    ark.position.x = ARK_HOME.x + (power < 1 ? (Math.random() - 0.5) * 0.04 : 0);
    const flicker = 0.9 + Math.random() * 0.2;
    flame.scale.set(3.4 * power * flicker, (4 + flight * 2.5) * power * flicker, 1);
    flame.position.y = -0.4 - flight * 0.6;
    light.intensity = 160 * power * flicker;
    if (this.smoke) {
      this.smoke.material.uniforms.time.value = this.elapsed - 0.3;
    }
    if (this.warp && this.elapsed > WARP && !this.warp.visible) {
      this.scene.children.forEach((child) => {
        child.visible = child === this.camera;
      });
      this.warp.visible = true;
      this.scene.background = new THREE.Color('#01030d');
    }
    if (this.warp) {
      this.warp.material.uniforms.time.value = Math.max(0, this.elapsed - WARP);
    }
  }

  private moveShips(): void {
    this.ships.forEach((ship, i) => {
      const progress = (0.18 + i / this.ships.length + this.elapsed * 0.028) % 1;
      streamPath.getPointAt(progress, ship.position);
      ship.position.y += 0.35 + hash(i + 3) * 0.6;
      const ahead = streamPath.getPointAt(Math.min(1, progress + 0.01));
      ahead.y += ship.position.y - streamPath.getPointAt(progress).y;
      ship.lookAt(ahead);
      // ships grow in from the start of the stream and shrink away at its end
      ship.scale.setScalar(Math.min(1, progress * 12, (1 - progress) * 12) * 0.8 + 0.001);
    });
  }

  private createWalker(isArrival: boolean): Walker {
    return {
      x: WALK_START,
      z: 0.6 + Math.random() * 3,
      home: 1 + Math.random() * 8,
      speed: (isArrival ? 2.3 : 1.05) + Math.random() * 0.5,
      size: 0.62 + Math.random() * 0.3,
      phase: Math.random() * 6,
    };
  }

  private moveWalkers(seconds: number): void {
    this.walkers.forEach((walker) => {
      walker.x += walker.speed * seconds;
      walker.phase += walker.speed * seconds * 5;
    });
    if (!this.options.isStill) {
      this.walkers = this.walkers.filter((walker) => walker.x < walker.home);
      if (this.walkers.length < (this.view?.crowd ?? 0) && Math.random() < seconds * 1.4) {
        this.walkers.push(this.createWalker(false));
      }
    }

    const dummy = new THREE.Object3D();
    const put = (part: keyof World3D['people'], index: number) => {
      dummy.updateMatrix();
      this.people[part].setMatrixAt(index, dummy.matrix);
    };
    this.walkers.forEach((walker, i) => {
      // people shrink into the distance as they reach their new home
      const size = walker.size * Math.min(1, (walker.home - walker.x) * 1.2 + 0.01);
      const hip = 0.42 * size + Math.abs(Math.cos(walker.phase)) * 0.03;
      const swing = Math.sin(walker.phase) * 0.6;
      dummy.scale.setScalar(size);
      dummy.rotation.set(0, 0, -0.08);
      dummy.position.set(walker.x, hip + 0.22 * size, walker.z);
      put('body', i);
      dummy.position.set(walker.x + 0.04 * size, hip + 0.55 * size, walker.z);
      put('head', i);
      dummy.position.set(walker.x, hip, walker.z + 0.05);
      dummy.rotation.z = swing;
      put('legA', i);
      dummy.position.z = walker.z - 0.05;
      dummy.rotation.z = -swing;
      put('legB', i);
    });
    Object.values(this.people).forEach((crowd) => {
      crowd.count = this.walkers.length;
      crowd.instanceMatrix.needsUpdate = true;
    });
  }
}
