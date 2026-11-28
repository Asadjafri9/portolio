import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { destinations, projects } from './content.js';
import { ViewControls, crossedGate, gatePoint, findRoute, localGate } from './navigation.js';
import { createPortal, createRoom } from './spaces.js';
const TAU = Math.PI * 2;
const clamp = THREE.MathUtils.clamp;
export class Island {
  constructor(canvas, hooks) {
    this.canvas = canvas;
    this.hooks = hooks;
    this.mobile = matchMedia('(pointer: coarse)').matches || innerWidth < 760;
    this.reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#071c23');
    this.scene.fog = new THREE.FogExp2('#102833', .007);
    this.camera = new THREE.PerspectiveCamera(48, innerWidth / innerHeight, .1, 350);
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, this.mobile ? 1.5 : 2));
    this.renderer.setSize(innerWidth, innerHeight);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    const room = new RoomEnvironment();
    this.environment = pmrem.fromScene(room, .04);
    this.scene.environment = this.environment.texture;
    this.scene.environmentIntensity = .4;
    room.dispose();
    pmrem.dispose();
    this.materials = {};
    this.geometries = new Map();
    this.occluders = [];
    this.exterior = new THREE.Group();
    this.scene.add(this.exterior);
    this.root = this.exterior;
    this.obstacles = [];
    this.animated = [];
    this.rooms = new Map();
    this.zone = 'hub';
    this.travel = null;
    this.route = [];
    this.keys = new Set();
    this.stick = new THREE.Vector2();
    this.target = null;
    this.active = false;
    this.paused = false;
    this.yaw = .45;
    this.elevation = .34;
    this.distance = this.mobile ? 17 : 15;
    this.overviewDistance = this.mobile ? 77 : 67;
    this.manualCamera = false;
    this.manualUntil = 0;
    this.look = new THREE.Vector3(this.mobile ? -2 : -9, 0, 0);
    this.ray = new THREE.Raycaster();
    this.pointer = new THREE.Vector2();
    this.floorPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -.12);
    this.clock = new THREE.Clock();
    this.time = 0;
    this.gait = 0;
    this.nearest = null;
    this.currentExhibit = null;
    this.makeLighting();
    this.makeSurfaceMaterials();
    this.makeLandscape();
    this.makeArchitecture();
    this.makeGates();
    this.makeCoast();
    this.hubObstacles = this.obstacles;
    this.root = this.scene;
    this.makeCharacter();
    this.makeAtmosphere();
    this.makePostprocessing();
    this.bindInput();
    this.resize = () => this.onResize();
    addEventListener('resize', this.resize);
    this.renderer.setAnimationLoop(() => {
      try { this.update(); }
      catch (error) {
        this.renderer.setAnimationLoop(null);
        console.error('The 3D renderer stopped:', error);
        this.hooks.lost();
      }
    });
  }
  material(color, metalness = 0, roughness = .6, glow = 0) {
    const key = `${color}/${metalness}/${roughness}/${glow}`;
    if (!this.materials[key]) this.materials[key] = new THREE.MeshStandardMaterial({ color, metalness, roughness, emissive: color, emissiveIntensity: glow });
    return this.materials[key];
  }
  mesh(geometry, material, parent, x = 0, y = 0, z = 0) {
    const item = new THREE.Mesh(geometry, material);
    item.position.set(x, y, z);
    item.castShadow = true;
    item.receiveShadow = true;
    parent.add(item);
    return item;
  }
  box(parent, x, y, z, w, h, d, color, radius = .06) {
    const key = `box/${w}/${h}/${d}/${radius}`;
    if (!this.geometries.has(key)) this.geometries.set(key, new RoundedBoxGeometry(w, h, d, 2, Math.min(radius, w / 3, h / 3, d / 3)));
    return this.mesh(this.geometries.get(key), this.material(color), parent, x, y, z);
  }
  cylinder(parent, x, y, z, top, bottom, height, color, segments = 48) {
    const key = `cylinder/${top}/${bottom}/${height}/${segments}`;
    if (!this.geometries.has(key)) this.geometries.set(key, new THREE.CylinderGeometry(top, bottom, height, segments));
    return this.mesh(this.geometries.get(key), this.material(color), parent, x, y, z);
  }
  ring(parent, x, y, z, radius, tube, color, glow = 0) {
    const ring = this.mesh(new THREE.TorusGeometry(radius, tube, 12, 80), this.material(color, .3, .3, glow), parent, x, y, z);
    ring.rotation.x = -Math.PI / 2;
    return ring;
  }
  group(x, z) {
    const group = new THREE.Group();
    group.position.set(x, .12, z);
    this.root.add(group);
    return group;
  }
  obstacle(x, z, radius) { this.obstacles.push({ x, z, radius }); }
  makeLighting() {
    this.scene.add(new THREE.HemisphereLight('#8aafc2', '#173932', .8));
    const sun = new THREE.DirectionalLight('#ffe0ad', 3.1);
    sun.position.set(-24, 25, 12);
    sun.castShadow = true;
    sun.shadow.mapSize.set(this.mobile ? 1024 : 2048, this.mobile ? 1024 : 2048);
    Object.assign(sun.shadow.camera, { left: -22, right: 22, top: 22, bottom: -22, near: 1, far: 90 });
    sun.shadow.normalBias = .035;
    sun.shadow.bias = -.00006;
    sun.shadow.radius = 3;
    this.sun = sun;
    this.scene.add(sun, sun.target);
    const rim = new THREE.DirectionalLight('#7abbd9', 1.3);
    rim.position.set(12, 14, -26);
    this.scene.add(rim);
    this.gateLight = new THREE.PointLight('#83dcc5', 0, 13, 2);
    this.scene.add(this.gateLight);
  }
  makeSurfaceMaterials() {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 256;
    const ctx = canvas.getContext('2d');
    let seed = 19;
    const random = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    ctx.fillStyle = '#8d958c'; ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 14000; i++) {
      const tone = Math.floor(100 + random() * 90);
      ctx.fillStyle = `rgba(${tone},${tone},${tone},.24)`;
      ctx.fillRect(random() * 256, random() * 256, 1 + random() * 2, 1);
    }
    const noise = new THREE.CanvasTexture(canvas);
    noise.wrapS = noise.wrapT = THREE.RepeatWrapping;
    noise.repeat.set(9, 9);
    noise.colorSpace = THREE.SRGBColorSpace;
    noise.anisotropy = Math.min(8, this.renderer.capabilities.getMaxAnisotropy());
    this.stoneMaterial = new THREE.MeshStandardMaterial({ color: '#678078', map: noise, bumpMap: noise, bumpScale: .035, roughness: .38, metalness: .3 });
    this.grassMaterial = new THREE.MeshStandardMaterial({ color: '#315441', map: noise, bumpMap: noise, bumpScale: .06, roughness: .97 });
    this.sandMaterial = new THREE.MeshStandardMaterial({ color: '#b6a987', map: noise, roughness: 1 });
  }
  makeGates() {
    this.hubPortals = destinations.map(destination => {
      const [x, z] = destination.approach;
      const gate = createPortal(this, this.exterior, { ...destination, x, z, angle: Math.atan2(-x, 2 - z) });
      for (const side of [-1, 1]) this.obstacle(x + Math.cos(gate.angle) * side * 1.77, z - Math.sin(gate.angle) * side * 1.77, .3);
      return gate;
    });
    this.portals = this.hubPortals;
  }
  makeCoast() {
    let seed = 107;
    const random = () => { seed = seed * 16807 % 2147483647; return seed / 2147483647; };
    const transform = new THREE.Object3D();
    const rock = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), this.material('#345053', .15, .9), 100);
    for (let i = 0; i < 100; i++) {
      const a = i / 100 * TAU, distance = 27.7 + random() * 2.7;
      transform.position.set(Math.cos(a) * distance, -1.7 - random() * 1.5, Math.sin(a) * distance * .84);
      transform.scale.set(.5 + random() * 1.8, .5 + random() * 2, .7 + random() * 1.2);
      transform.rotation.set(random(), random() * TAU, random()); transform.updateMatrix(); rock.setMatrixAt(i, transform.matrix);
    }
    rock.castShadow = true; rock.receiveShadow = true; this.exterior.add(rock);
    const blades = new THREE.BufferGeometry();
    blades.setAttribute('position', new THREE.Float32BufferAttribute([-.035,0,0,.035,0,0,.015,.55,0,-.03,0,.06,.04,0,.06,-.06,.36,.06], 3));
    blades.computeVertexNormals();
    const foliage = this.material('#416a47', 0, 1); foliage.side = THREE.DoubleSide;
    this.foliageTime = { value: 0 };
    foliage.onBeforeCompile = shader => {
      shader.uniforms.uWind = this.foliageTime;
      shader.vertexShader = `uniform float uWind;\n${shader.vertexShader}`;
      shader.vertexShader = shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed.x += sin(uWind + instanceMatrix[3].x*.5 + instanceMatrix[3].z*.4) * position.y * .25;');
    };
    const grass = new THREE.InstancedMesh(blades, foliage, this.mobile ? 4500 : 8000);
    let count = 0;
    for (let attempt = 0; attempt < 60000 && count < grass.count; attempt++) {
      const x = (random() - .5) * 50, z = (random() - .5) * 42;
      if ((x / 25) ** 2 + (z / 20.5) ** 2 > 1 || Math.hypot(x, z - 2) < 6.6 || Math.sqrt((x / 24.4) ** 2 + (z / 20.5) ** 2) > .94) continue;
      if (destinations.some(d => Math.hypot(d.x - x, d.z - z) < 4.4)) continue;
      const onPath = destinations.some(d => {
        const [px, pz] = d.approach, dx = px, dz = pz - 2;
        const t = clamp((x * dx + (z - 2) * dz) / (dx * dx + dz * dz), 0, 1.2);
        return Math.hypot(x - dx * t, z - 2 - dz * t) < 2.2;
      });
      if (onPath) continue;
      transform.position.set(x, .035, z); transform.rotation.set(0, random() * TAU, 0);
      transform.scale.setScalar(.55 + random() * .8); transform.updateMatrix(); grass.setMatrixAt(count++, transform.matrix);
    }
    grass.count = count; grass.receiveShadow = true; this.exterior.add(grass);
    for (let i = 0; i < 8; i++) {
      const hill = this.mesh(new THREE.IcosahedronGeometry(1, 2), this.material('#1b3540', 0, 1), this.exterior, -95 + i * 28, -5, -85 - random() * 25);
      hill.scale.set(15 + random() * 12, 10 + random() * 10, 14 + random() * 20); hill.castShadow = false;
    }
    const boat = this.group(-12, 31);
    const hull = this.mesh(new THREE.SphereGeometry(1, 24, 12), this.material('#926541', .2, .65), boat, 0, -1.9, 0);
    hull.scale.set(1.2, .45, 3.1);
    this.box(boat, 0, -.1, 0, .06, 4, .06, '#b6b290', .01);
    const sail = new THREE.BufferGeometry();
    sail.setAttribute('position', new THREE.Float32BufferAttribute([.1,-1,0,.1,1.8,0,1.8,-1,0],3)); sail.computeVertexNormals();
    const sailMaterial = this.material('#c3c4ac', 0, .9); sailMaterial.side = THREE.DoubleSide;
    this.mesh(sail, sailMaterial, boat);
    this.animated.push({ object: boat, kind: 'boat' });
  }
  makeLandscape() {
    const island = this.group(0, 0);
    island.position.y = 0;
    const bedrock = this.cylinder(island, 0, -2.4, 0, 28.2, 24, 4.5, '#203c41', 96);
    bedrock.scale.z = .84;
    const beach = this.cylinder(island, 0, -1.1, 0, 27, 28.7, 1.5, '#a69c7b', 96);
    beach.scale.z = .84; beach.material = this.sandMaterial;
    const edge = this.cylinder(island, 0, -.2, 0, 26.8, 26.8, .35, '#405b54', 96);
    edge.scale.z = .84;
    const lawn = this.cylinder(island, 0, -.055, 0, 26.55, 26.55, .16, '#34534b', 96);
    lawn.scale.z = .84; lawn.material = this.grassMaterial;
    const plaza = this.cylinder(island, 0, .06, 2, 6, 6, .13, '#61746b');
    plaza.material = this.stoneMaterial;
    for (const radius of [4.7,5.5,5.8]) this.ring(island, 0, .14, 2, radius, .016, '#b4b395', .1);
    for (let i = 0; i < 40; i++) {
      const angle = i / 40 * TAU;
      const tick = this.box(island, Math.sin(angle) * 5.1, .14, 2 + Math.cos(angle) * 5.1, .026, .018, i % 5 === 0 ? .3 : .13, '#cfbd8e', .004);
      tick.rotation.y = angle;
    }
    for (const point of destinations) {
      const [x, z] = point.approach;
      const length = Math.hypot(x, z - 2);
      const path = this.box(island, x / 2, .045, (z + 2) / 2, 3.2, .12, length + 3, '#7b8d7e', .025);
      path.rotation.y = Math.atan2(x, z - 2); path.material = this.stoneMaterial;
      const landing = this.cylinder(island, x, .07, z, 2.9, 2.9, .14, '#60766b'); landing.material = this.stoneMaterial;
      for (let i = 3; i < length - 1; i += 2.3) {
        const t = i / length, a = Math.atan2(x, z - 2);
        for (const side of [-1,1]) {
          const px = x * t + Math.cos(a) * side * 1.8, pz = 2 + (z - 2) * t - Math.sin(a) * side * 1.8;
          this.box(island, px, .35, pz, .15, .7, .15, '#223d40');
          this.mesh(new THREE.SphereGeometry(.085, 8, 8), this.material(point.color, 0, .4, 2), island, px, .74, pz).castShadow = false;
        }
      }
    }
    const promenade = this.ring(island, 0, .03, 0, 24.4, .75, '#7b8f7c');
    promenade.scale.set(1, .84, .05); promenade.material = this.stoneMaterial;
    const curb = this.ring(island, 0, .07, 0, 26.1, .045, '#c6b582', .4); curb.scale.y = .84;
    for (let i = 0; i < 48; i++) {
      const a = i / 48 * TAU, x = Math.cos(a) * 26.1, z = Math.sin(a) * 21.9;
      this.cylinder(island, x, .5, z, .035, .05, .95, '#6d7d66', 8);
      this.mesh(new THREE.SphereGeometry(.055, 8, 6), this.material('#e9c48b', 0, .4, 1.5), island, x, 1, z).castShadow = false;
    }
    for (const [x,z,scale] of [[-21,-8,1],[-21,0,1.2],[-19,15,.9],[-10,18,1],[6,18,1.15],[21,0,1.1],[21,5,.9],[11,-18,1],[-9,-19,1.15],[-22,7,.8],[5,-20,.85]]) this.tree(x,z,scale);
    for (const [x,z,angle] of [[-7,14,-.3],[7,14,.3],[-20,-3,Math.PI/2],[20,-3,-Math.PI/2]]) {
      const bench = this.group(x,z); bench.rotation.y = angle;
      this.box(bench, 0, .42, 0, 3.5, .65, 1.1, '#344f4c', .14);
      for (let i = 0; i < 9; i++) this.box(bench, -1.55 + i * .39, .79, 0, .34, .13, 1, '#a57d52', .02);
      this.obstacle(x,z,1.55);
    }
    this.textSign(island, 'AFTER HOURS', 0, .16, 1, 6, 1, true);
    this.textSign(island, 'FIVE GATES. FIVE DIFFERENT WORLDS.', 0, .16, 2.3, 4.8, .45, true);
    const dock = this.group(0, 20);
    this.box(dock, 0, -.03, 0, 5.2, .25, 6, '#705438');
    for (let i = -9; i <= 9; i++) this.box(dock, 0, .12, i * .3, 5.1, .035, .018, '#392e23', .003);
    for (const x of [-2.4,2.4]) for (const z of [-2.6,2.6]) this.cylinder(dock, x, .15, z, .09, .11, 1.6, '#8b8062', 12);
  }
  tree(x, z, scale) {
    const tree = this.group(x, z);
    tree.scale.setScalar(scale);
    const trunk = new THREE.CatmullRomCurve3([new THREE.Vector3(0,0,0),new THREE.Vector3(.12,1.7,0),new THREE.Vector3(.42,3.5,.08),new THREE.Vector3(.55,5,.15)]);
    this.mesh(new THREE.TubeGeometry(trunk, 20, .16, 10, false), this.material('#776045', .1, .95), tree);
    for (let i = 0; i < 15; i++) {
      const point = trunk.getPoint(i / 15);
      this.ring(tree, point.x, point.y, point.z, .163, .014, '#554d3a');
    }
    if (!this.geometries.has('palm-frond')) {
      const vertices = [], indices = [];
      for (let i = 0; i <= 18; i++) {
        const t = i / 18, width = Math.sin(Math.PI * t) * .48;
        const y = Math.sin(t * Math.PI) * .7 - t * t * 1.25;
        vertices.push(t * 3.6, y, -width, t * 3.6, y + .1 * Math.sin(Math.PI * t), 0, t * 3.6, y, width);
        if (i < 18) { const a = i * 3; indices.push(a,a+3,a+1,a+1,a+3,a+4,a+1,a+4,a+2,a+2,a+4,a+5); }
      }
      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
      geometry.setIndex(indices); geometry.computeVertexNormals();
      this.geometries.set('palm-frond', geometry);
    }
    for (let i = 0; i < 10; i++) {
      const material = this.material(i % 2 ? '#315e47' : '#528059', 0, .85);
      material.side = THREE.DoubleSide;
      const leaf = this.mesh(this.geometries.get('palm-frond'), material, tree, .55, 5, .15);
      leaf.rotation.y = i / 10 * TAU;
      leaf.rotation.z = (i % 3) * .12;
    }
    this.occluders.push({ x, z, radius: 3.6 * scale, top: 5.4 * scale });
    this.obstacle(x, z, .45 * scale);
  }
  textSign(parent, text, x, y, z, width, height, floor = false) {
    const canvas = document.createElement('canvas');
    canvas.width = 1024; canvas.height = 192;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#c9daca';
    ctx.font = '500 90px sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(text, 512, 96);
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    const sign = this.mesh(new THREE.PlaneGeometry(width, height), new THREE.MeshBasicMaterial({ map: texture, transparent: true, depthWrite: false, side: THREE.DoubleSide }), parent, x, y, z);
    sign.castShadow = false;
    if (floor) sign.rotation.x = -Math.PI / 2;
    return sign;
  }
  makeArchitecture() {
    const cream = '#d6d3b9', dark = '#123b40', mint = '#83dcc5', copper = '#c7946c';
    const gallery = this.group(-9, -7);
    this.box(gallery, 0, .15, 0, 7.8, .3, 5.2, '#7e9388', .15);
    this.box(gallery, 0, 2.05, -1.6, 7.2, 3.8, .35, cream, .15);
    this.box(gallery, 0, 4.04, 0, 7.7, .4, 5, cream, .18);
    this.box(gallery, 0, 3.81, 0, 7.2, .08, 4.6, '#a97753', .02);
    for (const x of [-3.3, 3.3]) this.cylinder(gallery, x, 2, 1.8, .12, .12, 3.7, copper, 24);
    for (let i = 0; i < 12; i++) this.box(gallery, -3.3 + i * .6, 4.3, 0, .13, .18, 4.8, '#77958a');
    this.box(gallery, 0, 1.92, -.96, 6.7, 2.9, .19, dark);
    const loader = new THREE.TextureLoader();
    projects.forEach((project, i) => {
      const x = (i % 3 - 1) * 2.1, y = projects.length <= 3 ? 1.92 : (i < 3 ? 2.65 : 1.3);
      this.box(gallery, x, y, -.79, 1.98, 1.2, .15, '#789a8d');
      const screenMaterial = new THREE.MeshStandardMaterial({ color: '#cee9dc', emissive: '#cee9dc', emissiveIntensity: .22, roughness: .6 });
      const screen = this.mesh(new THREE.PlaneGeometry(1.82, 1.04), screenMaterial, gallery, x, y, -.7);
      screen.castShadow = false;
      loader.load(`../images/projects/${project.image}`, texture => {
        texture.colorSpace = THREE.SRGBColorSpace;
        texture.anisotropy = Math.min(4, this.renderer.capabilities.getMaxAnisotropy());
        screenMaterial.map = texture;
        screenMaterial.emissiveMap = texture;
        screenMaterial.needsUpdate = true;
      }, undefined, () => {});
    });
    this.textSign(gallery, '02 / SELECTED WORK', 0, 4.68, .2, 5.5, .7);
    this.obstacle(-9, -7.6, 3.1);
    const pavilion = this.group(1, -10);
    for (let i = 0; i < 3; i++) this.box(pavilion, 0, .12 + i * .14, .5 - i * .25, 5.5 - i * .35, .17, 3.8 - i * .3, '#84988a');
    for (const x of [-1.65, 1.65]) this.box(pavilion, x, 1.85, 0, .6, 3.2, 1.3, cream, .14);
    const arch = this.mesh(new THREE.TorusGeometry(1.65, .3, 16, 48, Math.PI), this.material(cream), pavilion, 0, 3.45, 0);
    arch.scale.z = 2.1;
    this.box(pavilion, 0, 2.6, -.6, 2.7, 3.4, .16, dark);
    for (let i = 0; i < 7; i++) this.box(pavilion, -1.1 + i * .37, 2.6, -.43, .07, 3.2, .08, '#4f7164', .02);
    this.textSign(pavilion, 'THE JOURNEY', 0, 3.08, .26, 2.75, .43);
    this.textSign(pavilion, '2025 — NOW', 0, 2.38, .27, 2.1, .32);
    this.ring(pavilion, 0, .53, 1.25, .52, .025, mint, 1.1);
    this.obstacle(1, -10, 2.3);
    const lab = this.group(10, -5);
    this.cylinder(lab, 0, .15, 0, 2.8, 3, .3, '#859e90');
    this.cylinder(lab, 0, .45, 0, 1.7, 2, .45, dark);
    this.ring(lab, 0, .7, 0, 1.65, .04, mint, 1.5);
    this.cylinder(lab, 0, 1.05, 0, .5, .8, .9, '#b5c6b1');
    const orbit = new THREE.Group();
    orbit.position.y = 2.8;
    lab.add(orbit);
    for (let i = 0; i < 3; i++) {
      const ring = this.ring(orbit, 0, 0, 0, 1.5 + i * .12, .065, i === 1 ? '#f3ac79' : '#a8d8c8', .5);
      ring.rotation.set(i * .9, i * .7, .4 + i * .6);
    }
    this.mesh(new THREE.IcosahedronGeometry(.6, 1), this.material('#83dcc5', .45, .15, .5), orbit);
    this.animated.push({ object: orbit, kind: 'orbit' });
    for (const x of [-2.5, 2.5]) this.box(lab, x, .9, 0, .2, 1.5, .2, cream);
    this.textSign(lab, 'IDEAS, IN MOTION', 0, .78, 1.6, 3, .35);
    this.obstacle(10, -5, 2);
    const beacon = this.group(10, 7);
    this.cylinder(beacon, 0, .12, 0, 2.3, 2.5, .25, '#85998a');
    this.cylinder(beacon, 0, 2.55, 0, .65, 1.2, 4.8, cream);
    for (let i = 0; i < 4; i++) this.ring(beacon, 0, 1 + i, 0, 1.05 - i * .12, .035, copper);
    this.cylinder(beacon, 0, 4.85, 0, 1.25, 1.25, .18, dark);
    this.cylinder(beacon, 0, 5.6, 0, 1.25, 1.25, .18, dark);
    this.cylinder(beacon, 0, 5.85, 0, .2, 1.45, .45, copper);
    for (let i = 0; i < 8; i++) {
      const a = i / 8 * TAU;
      this.cylinder(beacon, Math.cos(a), 5.2, Math.sin(a), .035, .035, .7, cream, 8);
    }
    this.mesh(new THREE.SphereGeometry(.47, 24, 16), this.material('#ffc891', 0, .3, 3), beacon, 0, 5.2, 0);
    const light = new THREE.PointLight('#ffc28c', 9, 11, 2);
    light.position.set(0, 5.1, 0);
    beacon.add(light);
    const halo = this.ring(beacon, 0, 5.2, 0, 1.55, .025, '#f3ac79', 1.5);
    this.animated.push({ object: halo, kind: 'signal' });
    this.textSign(beacon, 'SAY HELLO', 0, 2.1, 1.07, 1.6, .28);
    this.obstacle(10, 7, 1.5);
    const garden = this.makeTrophies();
    for (const [building, x, z, id] of [[gallery,-9,-7,'projects'],[pavilion,1,-10,'experience'],[lab,10,-5,'skills'],[beacon,10,7,'contact'],[garden,-10,6,'about']]) {
      const destination = destinations.find(item => item.id === id);
      building.position.set(destination.x, .12, destination.z);
      for (const obstacle of this.obstacles) if (Math.hypot(obstacle.x - x, obstacle.z - z) < 1) {
        obstacle.x += destination.x - x; obstacle.z += destination.z - z;
      }
    }
  }
  makeTrophies() {
    const garden = this.group(-10, 6);
    this.cylinder(garden, 0, .13, 0, 3.1, 3.3, .25, '#7d9585');
    this.ring(garden, 0, .3, 0, 2.9, .04, '#a8c4a4');
    for (let i = 0; i < 3; i++) {
      const x = (i - 1) * 1.65, height = i === 1 ? 1.6 : 1;
      this.box(garden, x, height / 2, 0, 1.1, height, 1.1, '#d2d0b4');
      this.box(garden, x, height + .06, 0, 1.15, .1, 1.15, '#3e6963');
      const gold = this.material('#d9a76b', .72, .22);
      this.mesh(new THREE.CylinderGeometry(.46, .14, .55, 32), gold, garden, x, height + .7, 0);
      this.mesh(new THREE.CylinderGeometry(.07, .1, .3, 16), gold, garden, x, height + .28, 0);
      for (const side of [-1, 1]) {
        const handle = this.mesh(new THREE.TorusGeometry(.23, .04, 8, 24), gold, garden, x + side * .38, height + .7, 0);
        handle.scale.y = 1.15;
      }
      this.textSign(garden, ['700+', 'ICPC', '3×'][i], x, height * .55, .57, .87, .24);
    }
    this.textSign(garden, 'A COMPETITIVE SPIRIT', 0, .36, 2.2, 3.8, .5, true);
    this.obstacle(-10, 6, 2.35);
    return garden;
  }
  makeCharacter() {
    this.player = this.group(0, 5);
    this.robot = new THREE.Group();
    this.player.add(this.robot);
    this.robot.rotation.y = .4;
    const ivory = this.material('#eee7d2', .24, .3);
    const joint = this.material('#19373e', .55, .28);
    const bronze = this.material('#bd8963', .6, .3);
    const visor = this.material('#092a34', .7, .1);
    const glow = this.material('#9aefd8', .2, .22, 2);
    this.mesh(new THREE.CapsuleGeometry(.32, .38, 8, 24), ivory, this.robot, 0, 1.18, 0);
    const belt = this.cylinder(this.robot, 0, .91, 0, .31, .3, .13, '#183a40');
    belt.material = joint;
    const chest = this.box(this.robot, 0, 1.26, .3, .31, .27, .07, '#19373e');
    chest.material = joint;
    for (let i = 0; i < 3; i++) this.mesh(new THREE.SphereGeometry(.023, 8, 6), glow, this.robot, -.085 + i * .085, 1.29, .345);
    this.textSign(this.robot, 'AJ', 0, 1.16, .345, .18, .08);
    this.mesh(new THREE.CylinderGeometry(.11, .13, .17, 20), joint, this.robot, 0, 1.65, 0);
    this.head = new THREE.Group();
    this.head.position.y = 1.93;
    this.robot.add(this.head);
    this.mesh(new THREE.SphereGeometry(.36, 32, 24), ivory, this.head);
    const face = this.mesh(new THREE.SphereGeometry(.318, 32, 24), visor, this.head, 0, .015, .13);
    face.scale.set(1, .7, .85);
    for (const side of [-1, 1]) {
      const eye = this.mesh(new THREE.CapsuleGeometry(.025, .065, 4, 8), glow, this.head, side * .115, .02, .39);
      eye.rotation.z = Math.PI / 2;
      const ear = this.mesh(new THREE.CylinderGeometry(.12, .12, .1, 24), bronze, this.head, side * .35, 0, 0);
      ear.rotation.z = Math.PI / 2;
    }
    this.mesh(new THREE.CylinderGeometry(.016, .016, .26, 8), joint, this.head, .21, .41, -.08);
    this.mesh(new THREE.SphereGeometry(.045, 12, 8), glow, this.head, .21, .55, -.08);
    this.box(this.robot, 0, 1.23, -.33, .43, .55, .21, '#a57352', .08);
    for (const x of [-.2,.2]) this.mesh(new THREE.CapsuleGeometry(.085, .28, 4, 12), bronze, this.robot, x, 1.22, -.4);
    this.limbs = [];
    for (const side of [-1, 1]) {
      const arm = new THREE.Group();
      arm.position.set(side * .44, 1.42, 0);
      this.robot.add(arm);
      this.mesh(new THREE.SphereGeometry(.13, 16, 12), bronze, arm);
      this.mesh(new THREE.CapsuleGeometry(.105, .17, 6, 16), ivory, arm, 0, -.22, 0);
      this.mesh(new THREE.SphereGeometry(.085, 12, 8), joint, arm, 0, -.4, 0);
      this.mesh(new THREE.CapsuleGeometry(.09, .15, 6, 16), ivory, arm, 0, -.54, .035);
      this.mesh(new THREE.SphereGeometry(.1, 16, 12), bronze, arm, 0, -.69, .05);
      const leg = new THREE.Group();
      leg.position.set(side * .185, .85, 0);
      this.robot.add(leg);
      this.mesh(new THREE.SphereGeometry(.115, 16, 12), joint, leg);
      this.mesh(new THREE.CapsuleGeometry(.115, .18, 6, 16), ivory, leg, 0, -.2, 0);
      const knee = new THREE.Group();
      knee.position.y = -.39;
      leg.add(knee);
      this.mesh(new THREE.SphereGeometry(.1, 16, 12), bronze, knee);
      this.mesh(new THREE.CapsuleGeometry(.105, .16, 6, 16), ivory, knee, 0, -.17, 0);
      const boot = this.box(knee, 0, -.34, .09, .25, .18, .39, '#23414a', .07);
      boot.material = joint;
      this.limbs.push({ arm, leg, knee, side });
    }
    this.player.scale.setScalar(1.16);
    const marker = this.ring(this.scene, 0, .15, 5, .68, .023, '#a0edd4', .8);
    this.playerMarker = marker;
    this.destinationMarker = this.ring(this.scene, 0, .16, 0, .35, .028, '#f3ac79', 1);
    this.destinationMarker.visible = false;
  }
  makeAtmosphere() {
    const skyMaterial = new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false,
      uniforms: { uHorizon: { value: new THREE.Color('#49616a') }, uZenith: { value: new THREE.Color('#081c2c') } },
      vertexShader: 'varying vec3 vDirection;void main(){vDirection=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `uniform vec3 uHorizon;uniform vec3 uZenith;varying vec3 vDirection;
        void main(){vec3 d=normalize(vDirection);float h=smoothstep(-.12,.65,d.y);vec3 c=mix(uHorizon,uZenith,h);
        float glow=pow(max(0.,dot(d,normalize(vec3(-.5,.16,-1.)))),18.);c+=vec3(.23,.15,.055)*glow;gl_FragColor=vec4(c,1.);}`
    });
    this.sky = this.mesh(new THREE.SphereGeometry(240, 32, 20), skyMaterial, this.scene);
    this.sky.castShadow = false; this.sky.receiveShadow = false;
    this.waterTime = { value: 0 };
    const waterMaterial = new THREE.MeshStandardMaterial({ color: '#1c4350', roughness: .25, metalness: .72 });
    waterMaterial.onBeforeCompile = shader => {
      shader.uniforms.uTime = this.waterTime;
      shader.vertexShader = `uniform float uTime;varying vec2 vSurface;\n${shader.vertexShader}`;
      shader.fragmentShader = `uniform float uTime;varying vec2 vSurface;\n${shader.fragmentShader}`;
      shader.vertexShader = shader.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
        vSurface=position.xy;transformed.z += sin(position.x * .42 + uTime * .65) * .17 + cos(position.y * .55 + uTime * .48) * .11;`);
      shader.vertexShader = shader.vertexShader.replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>
        objectNormal = normalize(vec3(-.0714 * cos(position.x * .42 + uTime * .65), .0605 * sin(position.y * .55 + uTime * .48), 1.));`);
      shader.fragmentShader = shader.fragmentShader.replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=clamp(.25+sin(vSurface.x*1.8+uTime)*sin(vSurface.y*1.5-uTime*.6)*.1,.15,.4);');
    };
    const water = this.mesh(new THREE.PlaneGeometry(440, 440, this.mobile ? 120 : 220, this.mobile ? 120 : 220), waterMaterial, this.scene, 0, -2.3, 0);
    water.rotation.x = -Math.PI / 2;
    water.castShadow = false;
    const moon = this.mesh(new THREE.SphereGeometry(5.2, 32, 24), this.material('#e8c194', 0, 1, .7), this.scene, -70, 21, -120);
    moon.castShadow = false;
    const particles = new Float32Array(240 * 3);
    let seed = 21;
    const random = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
    for (let i = 0; i < 240; i++) {
      particles[i * 3] = (random() - .5) * 85;
      particles[i * 3 + 1] = random() * 24 + 2;
      particles[i * 3 + 2] = (random() - .5) * 75;
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(particles, 3));
    this.fireflies = new THREE.Points(geometry, new THREE.PointsMaterial({ color: '#c1e2c0', size: .055, transparent: true, opacity: .55, depthWrite: false }));
    this.scene.add(this.fireflies);
    for (let i = 0; i < 5; i++) {
      const ripple = this.ring(this.scene, 0, -2.1, 0, 22 + i * 4, .022, '#376a6c');
      ripple.scale.y = .8;
      ripple.material = new THREE.MeshBasicMaterial({ color: '#376a6c', transparent: true, opacity: .25 - i * .035 });
    }
  }
  makePostprocessing() {
    const ratio = this.renderer.getPixelRatio();
    const target = new THREE.WebGLRenderTarget(innerWidth * ratio, innerHeight * ratio, { type: THREE.HalfFloatType, samples: this.mobile ? 2 : 4 });
    this.composer = new EffectComposer(this.renderer, target);
    this.composer.addPass(new RenderPass(this.scene, this.camera));
    this.bloom = new UnrealBloomPass(new THREE.Vector2(innerWidth, innerHeight), .5, .6, 1.15);
    this.composer.addPass(this.bloom);
    this.composer.addPass(new OutputPass());
    this.frameCount = 0;
    this.frameTime = 0;
    this.quality = 'auto';
  }
  setQuality(quality) {
    this.quality = quality;
    const low = quality === 'eco';
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, low ? 1 : this.mobile ? 1.5 : 2));
    this.bloom.enabled = !low;
    this.composer.setPixelRatio(this.renderer.getPixelRatio());
    this.onResize();
  }
  onResize() {
    this.camera.aspect = innerWidth / innerHeight;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(innerWidth, innerHeight);
    this.composer.setSize(innerWidth, innerHeight);
  }
  enter() {
    this.active = true;
    this.canvas.focus({ preventScroll: true });
  }
  resetCamera() {
    this.yaw = this.robot.rotation.y + Math.PI;
    this.elevation = .34;
    this.distance = this.mobile ? 17 : 15;
    this.manualUntil = 0;
  }
  navigate(id) {
    if (this.travel || !destinations.some(item => item.id === id)) return;
    if (this.zone !== 'hub') {
      if (this.zone === id) return;
      this.pendingVisit = id;
      this.walkThrough(this.portals[0]);
      return;
    }
    this.walkThrough(this.hubPortals.find(gate => gate.id === id));
  }
  walkThrough(gate) {
    if (!gate || this.paused || this.travel) return;
    const front = gatePoint(gate, 2.8), back = gatePoint(gate, -1.3);
    const approach = findRoute(this.player.position, front, point => this.walkable(point));
    const crossing = findRoute(front, back, point => this.walkable(point));
    if (!approach.length || !crossing.length) return;
    this.setRoute([...approach, ...crossing]);
  }
  setRoute(route) {
    this.keys.clear();
    this.route = route;
    this.target = this.route.shift() || null;
    const last = this.route.at(-1) || this.target;
    if (last) this.destinationMarker.position.set(last.x, .16, last.z);
    this.destinationMarker.visible = Boolean(last);
  }
  setPaused(paused) {
    this.paused = paused;
    this.keys.clear();
    this.stick.set(0, 0);
    this.controls?.reset();
    this.target = null;
    this.route = [];
    this.destinationMarker.visible = false;
  }
  bindInput() {
    const movementKeys = ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowLeft', 'ArrowDown', 'ArrowRight', 'ShiftLeft', 'ShiftRight'];
    addEventListener('keydown', event => {
      if (!this.active || this.paused || this.travel || event.target.closest?.('button, a, input, textarea, select')) return;
      if (movementKeys.includes(event.code)) { event.preventDefault(); this.keys.add(event.code); this.target = null; this.route = []; }
      if (event.code === 'KeyE' && !event.repeat && this.nearest) this.walkThrough(this.nearest);
      if (event.code === 'KeyR') this.resetCamera();
      if (event.code === 'Escape') { this.route = []; this.target = null; this.pendingVisit = null; }
    });
    addEventListener('keyup', event => this.keys.delete(event.code));
    const clear = () => { this.keys.clear(); this.stick.set(0, 0); this.controls?.reset(); this.clock.getDelta(); };
    addEventListener('blur', clear);
    document.addEventListener('visibilitychange', clear);
    this.controls = new ViewControls(this.canvas, {
      enabled: () => !this.paused && !this.travel,
      orbit: (x, y) => {
        this.manualCamera = true;
        this.manualUntil = performance.now() + 2600;
        this.yaw -= x;
        this.elevation = clamp(this.elevation + y * .6, .18, .95);
      },
      zoom: amount => {
        this.manualCamera = true;
        if (this.active) this.distance = clamp(this.distance + amount, 9, 42);
        else this.overviewDistance = clamp(this.overviewDistance + amount, 28, 95);
      },
      tap: (x, y) => {
        if (!this.active) return;
        const rect = this.canvas.getBoundingClientRect();
        this.pointer.set((x - rect.left) / rect.width * 2 - 1, -(y - rect.top) / rect.height * 2 + 1);
        this.ray.setFromCamera(this.pointer, this.camera);
        const hit = new THREE.Vector3();
        if (this.ray.ray.intersectPlane(this.floorPlane, hit)) {
          this.clampPosition(hit);
          this.setRoute(findRoute(this.player.position, hit, point => this.walkable(point)));
        }
      }
    });
    this.canvas.addEventListener('webglcontextlost', event => {
      event.preventDefault(); this.renderer.setAnimationLoop(null); this.hooks.lost();
    });
  }
  inside(position) {
    return this.zone === 'hub' ? (position.x / 25.6) ** 2 + (position.z / 21.4) ** 2 <= 1 : (position.x / 16) ** 2 + ((position.z + 1) / 17) ** 2 <= 1;
  }
  walkable(position) {
    return this.inside(position) && !this.obstacles.some(item => Math.hypot(position.x - item.x, position.z - item.z) < item.radius + .55);
  }
  clampPosition(position) {
    const center = this.zone === 'hub' ? 0 : -1;
    const radius = Math.sqrt((position.x / (this.zone === 'hub' ? 25.6 : 16)) ** 2 + ((position.z - center) / (this.zone === 'hub' ? 21.4 : 17)) ** 2);
    if (radius > 1) { position.x /= radius; position.z = center + (position.z - center) / radius; }
  }
  move(delta) {
    const dx = Number(this.keys.has('KeyD') || this.keys.has('ArrowRight')) - Number(this.keys.has('KeyA') || this.keys.has('ArrowLeft')) + this.stick.x;
    const dz = Number(this.keys.has('KeyS') || this.keys.has('ArrowDown')) - Number(this.keys.has('KeyW') || this.keys.has('ArrowUp')) + this.stick.y;
    const direction = new THREE.Vector3(dx * Math.cos(this.yaw) + dz * Math.sin(this.yaw), 0, -dx * Math.sin(this.yaw) + dz * Math.cos(this.yaw));
    if (direction.lengthSq() > .005) { this.target = null; this.route = []; this.pendingVisit = null; }
    else if (this.target) {
      if (Math.hypot(this.target.x - this.player.position.x, this.target.z - this.player.position.z) < .15) this.target = this.route.shift() || null;
      if (this.target) direction.set(this.target.x - this.player.position.x, 0, this.target.z - this.player.position.z);
    }
    const before = this.player.position.clone();
    if (direction.lengthSq() > .005) {
      const running = this.keys.has('ShiftLeft') || this.keys.has('ShiftRight');
      const speed = (running ? 8 : 5.4) * (this.target ? 1 : Math.min(1, direction.length()));
      const step = Math.min(speed * delta, this.target ? direction.length() : Infinity);
      direction.normalize(); this.player.position.addScaledVector(direction, step);
      this.clampPosition(this.player.position);
      for (const obstacle of this.obstacles) {
        const x = this.player.position.x - obstacle.x, z = this.player.position.z - obstacle.z;
        const distance = Math.hypot(x, z), limit = obstacle.radius + .4;
        if (distance < limit) {
          const angle = distance > .001 ? Math.atan2(z, x) : 0;
          this.player.position.x = obstacle.x + Math.cos(angle) * limit;
          this.player.position.z = obstacle.z + Math.sin(angle) * limit;
        }
      }
      this.clampPosition(this.player.position);
      const angle = Math.atan2(direction.x, direction.z);
      const difference = Math.atan2(Math.sin(angle - this.robot.rotation.y), Math.cos(angle - this.robot.rotation.y));
      this.robot.rotation.y += difference * Math.min(1, delta * 16);
      if (this.target && before.distanceTo(this.player.position) < delta * .1) { this.target = null; this.route = []; }
    }
    this.destinationMarker.visible = Boolean(this.target);
    return before.distanceToSquared(this.player.position) > .00001;
  }
  beginTravel(id) {
    if (this.travel || this.paused) return;
    this.travel = { id, elapsed: 0, switched: false };
    this.keys.clear(); this.stick.set(0, 0); this.controls.reset(); this.target = null; this.route = [];
    this.destinationMarker.visible = false;
    this.hooks.transition(0, id);
  }
  updateTravel(delta) {
    if (!this.travel) return;
    this.travel.elapsed += delta;
    const duration = this.reduced ? .35 : 1.5;
    const progress = Math.min(1, this.travel.elapsed / duration);
    this.hooks.transition(Math.sin(progress * Math.PI), this.travel.id);
    if (progress >= .5 && !this.travel.switched) {
      this.travel.switched = true;
      this.changeZone(this.travel.id);
    }
    if (progress >= 1) {
      this.travel = null;
      this.hooks.transition(0, null);
      if (this.pendingVisit && this.zone === 'hub') { const id = this.pendingVisit; this.pendingVisit = null; this.navigate(id); }
    }
  }
  changeZone(id) {
    if (id !== 'hub' && !this.rooms.has(id)) this.rooms.set(id, createRoom(this, id));
    const from = this.zone;
    this.zone = id;
    this.exterior.visible = id === 'hub';
    for (const [key, room] of this.rooms) room.root.visible = key === id;
    if (id === 'hub') {
      const gate = this.hubPortals.find(item => item.id === from);
      const arrival = gatePoint(gate, 3.4);
      this.player.position.set(arrival.x, .12, arrival.z);
      this.yaw = gate.angle;
      this.obstacles = this.hubObstacles;
      this.portals = this.hubPortals;
      this.scene.fog.color.set('#102833');
    } else {
      const room = this.rooms.get(id);
      this.player.position.set(0, .12, 2);
      this.yaw = 0;
      this.obstacles = room.obstacles;
      this.portals = room.portals;
      this.scene.fog.color.set(room.info.atmosphere);
    }
    this.robot.rotation.y = this.yaw + Math.PI;
    this.distance = this.mobile ? 23 : 20;
    this.elevation = .45;
    this.cameraCut = true;
    this.currentExhibit = null;
    this.hooks.exhibit(null);
    this.hooks.zone(id, id === 'hub' ? null : this.rooms.get(id).info);
  }
  updatePortals(delta, previous) {
    this.nearest = null;
    let best = 6;
    for (const gate of this.portals) {
      const distance = Math.hypot(gate.x - this.player.position.x, gate.z - this.player.position.z);
      if (distance < best) { best = distance; this.nearest = gate; }
      const target = clamp(1 - (distance - 1.5) / 6, 0, 1);
      gate.wake = THREE.MathUtils.lerp(gate.wake, target, 1 - Math.exp(-delta * 5));
      gate.uniforms.uTime.value = this.time;
      gate.uniforms.uWake.value = gate.wake;
      gate.glow.emissiveIntensity = 1.2 + gate.wake * 2.4;
      if (this.active && !this.paused && !this.travel && crossedGate(previous, this.player.position, gate)) this.beginTravel(gate.id);
    }
    this.gateLight.intensity = this.nearest ? 22 * this.nearest.wake : 0;
    if (this.nearest) { this.gateLight.position.set(this.nearest.x, 2.6, this.nearest.z); this.gateLight.color.set(this.nearest.color); }
    let exhibit = null;
    const displays = this.rooms.get(this.zone)?.displays || [];
    for (const display of displays) {
      const distance = Math.hypot(display.approach.x - this.player.position.x, display.approach.z - this.player.position.z);
      const near = distance < (this.currentExhibit?.id === display.id ? 3.2 : 2.5);
      display.marker.scale.setScalar(near ? 1.2 : 1);
      if (near && (!exhibit || distance < exhibit.distance)) exhibit = { ...display, distance };
    }
    if (!this.travel && exhibit?.id !== this.currentExhibit?.id) { this.currentExhibit = exhibit; this.hooks.exhibit(exhibit); }
  }
  update() {
    const rawDelta = this.clock.getDelta();
    if (document.hidden) return;
    const delta = Math.min(rawDelta, .05);
    if (!this.reduced && !this.paused) this.time += delta;
    this.updateTravel(delta);
    const previous = this.player.position.clone();
    const walking = this.active && !this.paused && !this.travel ? this.move(delta) : false;
    if (walking) {
      this.gait += delta * 10;
      if (performance.now() > this.manualUntil && !this.controls.pointers.size) {
        const behind = this.robot.rotation.y + Math.PI;
        const diff = Math.atan2(Math.sin(behind - this.yaw), Math.cos(behind - this.yaw));
        this.yaw += diff * (1 - Math.exp(-delta * 3.2));
      }
    }
    const blend = 1 - Math.exp(-delta * 12);
    for (const limb of this.limbs) {
      const phase = this.gait + (limb.side > 0 ? Math.PI : 0);
      limb.leg.rotation.x = THREE.MathUtils.lerp(limb.leg.rotation.x, walking ? Math.sin(phase) * .6 : 0, blend);
      limb.arm.rotation.x = THREE.MathUtils.lerp(limb.arm.rotation.x, walking ? -Math.sin(phase) * .5 : -.12, blend);
      limb.knee.rotation.x = THREE.MathUtils.lerp(limb.knee.rotation.x, walking ? Math.max(0, -Math.sin(phase)) * .7 : 0, blend);
    }
    this.robot.position.y = walking ? Math.abs(Math.sin(this.gait)) * .045 : Math.sin(this.time * 1.6) * .012;
    this.head.rotation.y = walking ? 0 : Math.sin(this.time * .5) * .18;
    this.playerMarker.position.x = this.player.position.x;
    this.playerMarker.position.z = this.player.position.z;
    this.waterTime.value = this.time;
    this.foliageTime.value = this.time;
    this.fireflies.rotation.y = this.time * .007;
    const animated = this.zone === 'hub' ? this.animated : this.rooms.get(this.zone).animated;
    for (const { object, kind } of animated) {
      if (kind === 'orbit') { object.rotation.y = this.time * .22; object.rotation.z = Math.sin(this.time * .3) * .16; }
      if (kind === 'signal') object.scale.setScalar(1 + Math.sin(this.time * 1.4) * .08);
      if (kind === 'boat') { object.rotation.z = Math.sin(this.time * .7) * .045; object.position.y = .12 + Math.sin(this.time * .8) * .09; }
    }
    const targetLook = this.active ? new THREE.Vector3(this.player.position.x, 1.2, this.player.position.z) : new THREE.Vector3(innerWidth < 760 ? -2 : -9, 0, 0);
    const cut = !this.hasFrame || this.reduced || this.cameraCut;
    this.look.lerp(targetLook, cut ? 1 : 1 - Math.exp(-delta * 7));
    const distance = this.active ? this.distance : this.overviewDistance;
    const yaw = this.yaw + (!this.active && !this.manualCamera && !this.reduced ? Math.sin(this.time * .055) * .05 : 0);
    const cameraPosition = new THREE.Vector3(Math.sin(yaw) * Math.cos(this.elevation) * distance, Math.sin(this.elevation) * distance, Math.cos(yaw) * Math.cos(this.elevation) * distance).add(this.look);
    if (this.active) {
      const toCamera = cameraPosition.clone().sub(this.look);
      const length = toCamera.length(); toCamera.normalize();
      let clear = length;
      for (const { x, z, radius, top } of this.occluders) {
        const px = x - this.look.x, pz = z - this.look.z;
        const along = px * toCamera.x + pz * toCamera.z;
        if (along < .8 || along > length) continue;
        const lateral = Math.hypot(px - toCamera.x * along, pz - toCamera.z * along);
        const height = this.look.y + toCamera.y * along;
        if (lateral < radius * .8 && height < top) clear = Math.min(clear, Math.max(6, along - radius * .9));
      }
      if (clear < length) cameraPosition.copy(this.look).addScaledVector(toCamera, clear);
    }
    this.camera.position.lerp(cameraPosition, cut || this.controls.pointers.size ? 1 : 1 - Math.exp(-delta * 16));
    this.cameraCut = false;
    this.camera.lookAt(this.look); this.camera.updateMatrixWorld();
    const sx = Math.round(this.player.position.x * 8) / 8, sz = Math.round(this.player.position.z * 8) / 8;
    this.sun.position.set(sx - 24, 25, sz + 12); this.sun.target.position.set(sx, 0, sz);
    this.updatePortals(delta, previous);
    const projected = this.portals.map(gate => {
      const point = new THREE.Vector3(gate.x, 6.5, gate.z).project(this.camera);
      const distance = Math.hypot(gate.x - this.player.position.x, gate.z - this.player.position.z);
      return { id: gate.id, title: gate.title, x: (point.x + 1) / 2 * innerWidth, y: (1 - point.y) / 2 * innerHeight, visible: !this.travel && distance < 24 && point.z > -1 && point.z < 1 && Math.abs(point.x) < .9 && Math.abs(point.y) < .7 };
    });
    this.hooks.frame({ points: projected, near: this.nearest, player: this.player.position, active: this.active, zone: this.zone, travelling: Boolean(this.travel), walking: Boolean(this.target) });
    this.composer.render();
    if (!this.hasFrame) { this.hasFrame = true; this.hooks.ready(); }
    if (this.active && !this.paused && !this.travel && this.quality === 'auto') {
      this.frameCount++; this.frameTime += rawDelta;
      if (this.frameCount >= 240) {
        if (this.frameTime / this.frameCount > .045) { this.setQuality('eco'); this.hooks.quality('eco'); }
        this.frameCount = 0; this.frameTime = 0;
      }
    }
  }
}
