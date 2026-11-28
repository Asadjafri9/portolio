import * as THREE from 'three';
import { destinations, exhibits } from './content.js';
export function createPortal(world, parent, config) {
  const root = new THREE.Group();
  root.position.set(config.x, .12, config.z);
  root.rotation.y = config.angle;
  parent.add(root);
  const accent = new THREE.Color(config.color);
  const glow = new THREE.MeshStandardMaterial({ color: accent, emissive: accent, emissiveIntensity: 1.3, metalness: .5, roughness: .24 });
  const trim = world.material('#b6a784', .7, .25);
  world.box(root, 0, .03, 0, 4.7, .18, 2.3, '#243b40', .1);
  for (const side of [-1, 1]) {
    world.box(root, side * 1.77, 1.87, 0, .48, 3.65, .72, '#314749', .1);
    world.box(root, side * 1.77, .32, 0, .8, .6, 1, '#182e35', .08);
    const strip = world.box(root, side * 1.5, 1.94, .08, .045, 3.5, .12, config.color, .01);
    strip.material = glow;
    for (let i = 0; i < 4; i++) world.box(root, side * 1.77, .85 + i * .7, .39, .43, .025, .02, '#baac84', .005);
  }
  const arch = world.mesh(new THREE.TorusGeometry(1.77, .24, 16, 64, Math.PI), world.material('#314749', .35, .45), root, 0, 3.69, 0);
  arch.scale.z = 1.5;
  world.mesh(new THREE.TorusGeometry(1.5, .036, 12, 64, Math.PI), glow, root, 0, 3.69, .08);
  world.mesh(new THREE.TorusGeometry(2.08, .025, 8, 64, Math.PI), trim, root, 0, 3.69, 0);
  const shape = new THREE.Shape();
  shape.moveTo(-1.46, .18); shape.lineTo(1.46, .18); shape.lineTo(1.46, 3.69);
  shape.absarc(0, 3.69, 1.46, 0, Math.PI, false); shape.lineTo(-1.46, .18);
  const uniforms = { uTime: { value: 0 }, uWake: { value: 0 }, uColor: { value: accent } };
  const veilMaterial = new THREE.ShaderMaterial({
    uniforms, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
    vertexShader: 'varying vec2 vUv; void main(){vUv=vec2(position.x/3.+.5,position.y/5.2);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `uniform float uTime; uniform float uWake; uniform vec3 uColor; varying vec2 vUv;
      void main(){float strands=pow(.5+.5*sin(vUv.x*42.+sin(vUv.y*9.-uTime*1.7)*2.),12.);
      float sweep=pow(.5+.5*sin(vUv.y*5.-uTime*1.2),10.);
      float edge=pow(abs(vUv.x-.5)*2.,5.); float a=(.035+strands*.12+sweep*.08+edge*.17)*(.4+uWake*1.8);
      gl_FragColor=vec4(uColor*(1.+uWake),a);}`
  });
  world.mesh(new THREE.ShapeGeometry(shape, 32), veilMaterial, root, 0, 0, 0).castShadow = false;
  const halo = world.ring(root, 0, .17, 0, 2.15, .023, config.color, 1.2);
  halo.material = glow;
  const frontSign = world.textSign(root, `${config.number || '00'} / ${config.title.toUpperCase()}`, 0, 5.9, .05, 4.8, .55);
  const backSign = world.textSign(root, `${config.number || '00'} / ${config.title.toUpperCase()}`, 0, 5.9, -.05, 4.8, .55);
  backSign.rotation.y = Math.PI;
  frontSign.material.side = backSign.material.side = THREE.FrontSide;
  const positions = new Float32Array(60 * 3);
  for (let i = 0; i < 60; i++) { positions[i * 3] = Math.sin(i * 13.7) * 1.7; positions[i * 3 + 1] = (i / 60) * 5.3; positions[i * 3 + 2] = Math.cos(i * 3.3) * .7; }
  const particleGeometry = new THREE.BufferGeometry();
  particleGeometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const particleMaterial = new THREE.ShaderMaterial({
    uniforms, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `uniform float uTime; uniform float uWake; void main(){vec3 p=position;p.y=mod(p.y+uTime*.45,5.3);p.x+=sin(p.y+uTime)*.12;
      vec4 mv=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*mv;gl_PointSize=min(10.,(25.+uWake*25.)/max(1.,-mv.z));}`,
    fragmentShader: 'uniform vec3 uColor;void main(){float a=1.-smoothstep(.1,.5,length(gl_PointCoord-.5));gl_FragColor=vec4(uColor*1.8,a*.8);}'
  });
  root.add(new THREE.Points(particleGeometry, particleMaterial));
  return { ...config, root, glow, uniforms, wake: 0, width: 1.42 };
}
function panelTexture(title, subtitle, description, accent) {
  const canvas = document.createElement('canvas');
  canvas.width = 1280; canvas.height = 800;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#102a32'; ctx.fillRect(0, 0, 1280, 800);
  ctx.fillStyle = accent; ctx.fillRect(62, 62, 65, 5);
  ctx.font = '500 25px sans-serif'; ctx.fillText(subtitle, 62, 130, 1150);
  ctx.fillStyle = '#f4eedc'; ctx.font = '500 76px sans-serif';
  ctx.fillText(title, 62, 250, 1150);
  ctx.font = '32px sans-serif'; ctx.fillStyle = '#abc5c0';
  let line = '', y = 350;
  for (const word of description.split(' ')) {
    if (ctx.measureText(`${line}${word}`).width > 1130) { ctx.fillText(line, 62, y); y += 53; line = ''; }
    line += `${word} `;
    if (y > 640) break;
  }
  ctx.fillText(line, 62, y);
  ctx.fillStyle = accent; ctx.font = '21px sans-serif'; ctx.fillText('STEP CLOSER TO EXPLORE  /  ASAD JAFRI', 62, 742);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}
export function createRoom(world, id) {
  const info = destinations.find(item => item.id === id);
  const root = new THREE.Group();
  world.scene.add(root);
  const color = info.color;
  const obstacles = [], displays = [], animated = [];
  const floor = world.cylinder(root, 0, -.08, -1, 17.4, 18, .35, '#284347', 96);
  floor.scale.z = 1.08;
  floor.material = world.stoneMaterial.clone();
  floor.material.color.set(id === 'about' ? '#8e8573' : id === 'experience' ? '#766c60' : id === 'skills' ? '#4b6878' : '#678078');
  world.ring(root, 0, .13, -1, 16.6, .025, color, .35).scale.y = 1.08;
  for (let i = -7; i <= 7; i++) {
    world.box(root, i * 2, .105, -1, .014, .012, 26, '#48605a', .001);
    world.box(root, 0, .105, i * 2 - 1, 26, .012, .014, '#48605a', .001);
  }
  const glass = new THREE.MeshPhysicalMaterial({ color: '#668e9b', metalness: .3, roughness: .16, transparent: true, opacity: .18, depthWrite: false, side: THREE.DoubleSide });
  for (let i = 0; i < 13; i++) {
    const angle = Math.PI + i / 12 * Math.PI;
    const x = Math.cos(angle) * 16, z = Math.sin(angle) * 16 - 1;
    const column = world.box(root, x, 4, z, .42, 8, .6, id === 'experience' ? '#4b514b' : '#879891', .08);
    column.rotation.y = -angle;
    obstacles.push({ x, z, radius: .4 });
    if (i < 12) {
      const a = angle + Math.PI / 24;
      const pane = world.mesh(new THREE.PlaneGeometry(4.1, 6.6), glass, root, Math.cos(a) * 15.9, 4.1, Math.sin(a) * 15.9 - 1);
      pane.rotation.y = Math.atan2(-Math.cos(a), -Math.sin(a)); pane.castShadow = false;
    }
  }
  const crown = world.mesh(new THREE.TorusGeometry(16, .12, 12, 96, Math.PI), world.material('#bca77c', .6, .35), root, 0, 8, -1);
  crown.rotation.x = -Math.PI / 2;
  if (id === 'projects' || id === 'experience') for (let i = 0; i < 7; i++) {
    world.box(root, (i - 3) * 3.2, 7.9, -11, .12, .22, 8, '#b2b09b');
    const strip = world.box(root, (i - 3) * 3.2, 7.76, -11, .035, .025, 6.5, color, .006);
    strip.material = world.material(color, .1, .5, 1.4);
  }
  world.textSign(root, info.place.toUpperCase(), 0, 7, -13, 12, 1.1);
  world.textSign(root, 'WALK CLOSER. EVERY EXHIBIT HAS A STORY.', 0, .13, 4, 7.2, .7, true);
  const positions = id === 'experience' ? [[-8,-1],[0,-10],[8,-1]] : [[-10,3],[10,3],[-10,-4],[10,-4],[-7,-11],[7,-11]];
  exhibits[id].forEach((data, index) => {
    const [x, z] = positions[index];
    const angle = Math.atan2(-x, -z);
    const stand = new THREE.Group();
    stand.position.set(x, .12, z); stand.rotation.y = angle; root.add(stand);
    world.box(stand, 0, .1, 0, 5.7, .25, 2, '#1e343b', .12);
    world.box(stand, 0, 2.35, 0, 5.4, 3.9, .28, '#536b66', .13);
    world.box(stand, 0, 2.36, .18, 5.05, 3.5, .08, '#0d242d', .06);
    const texture = panelTexture(data.title, data.subtitle, data.tags ? `${data.description} ${data.tags.join(' / ')}` : data.description, color);
    const surface = new THREE.MeshBasicMaterial({ map: texture });
    const screen = world.mesh(new THREE.PlaneGeometry(4.85, 3.16), surface, stand, 0, 2.36, .23);
    screen.castShadow = false;
    if (data.image) {
      new THREE.TextureLoader().load(data.image, image => {
        image.colorSpace = THREE.SRGBColorSpace;
        image.anisotropy = Math.min(8, world.renderer.capabilities.getMaxAnisotropy());
        surface.map = image; surface.needsUpdate = true; texture.dispose();
      }, undefined, () => {});
    }
    const rim = world.box(stand, 0, .52, .31, 4.5, .035, .045, color, .01);
    rim.material = world.material(color, .2, .4, 1.1);
    world.textSign(stand, `${String(index + 1).padStart(2, '0')} / ${data.title.toUpperCase()}`, 0, 4.8, 0, 5.7, .6);
    const approach = { x: x + Math.sin(angle) * 3.6, z: z + Math.cos(angle) * 3.6 };
    const marker = world.ring(root, approach.x, .14, approach.z, .65, .025, color, .65);
    obstacles.push({ x, z, radius: 1.65 });
    displays.push({ ...data, x, z, approach, marker, height: 5.2, index });
  });
  const exit = createPortal(world, root, { id: 'hub', title: 'Return to the coast', color, x: 0, z: 12.6, angle: Math.PI });
  for (const side of [-1, 1]) obstacles.push({ x: side * 1.77, z: 12.6, radius: .3 });
  decorateRoom(world, root, id, color, animated, obstacles);
  root.visible = false;
  return { root, info, obstacles, displays, portals: [exit], animated };
}
function decorateRoom(world, root, id, color, animated, obstacles) {
  const center = new THREE.Group();
  center.position.set(0, .12, -4);
  root.add(center);
  world.cylinder(center, 0, .23, 0, 2.2, 2.6, .45, '#213c42');
  world.ring(center, 0, .48, 0, 2.05, .03, color, 1.4);
  obstacles.push({ x: 0, z: -4, radius: 2.2 });
  if (id === 'skills' || id === 'contact') {
    const orb = new THREE.Group(); orb.position.y = 2.6; center.add(orb);
    const sphere = world.mesh(new THREE.IcosahedronGeometry(1, id === 'contact' ? 4 : 1), world.material(id === 'contact' ? '#2c5365' : color, .7, .2, .15), orb);
    if (id === 'skills') sphere.material = new THREE.MeshPhysicalMaterial({ color, metalness: .5, roughness: .14, clearcoat: 1, emissive: color, emissiveIntensity: .3 });
    for (let i = 0; i < 3; i++) {
      const ring = world.ring(orb, 0, 0, 0, 1.55 + i * .2, .055, i === 1 ? '#cfa66d' : color, .35);
      ring.rotation.set(i * .85, i * .7, .5 + i * .5);
    }
    animated.push({ object: orb, kind: 'orbit' });
    if (id === 'contact') {
      for (let i = 0; i < 72; i++) {
        const a = i / 72 * Math.PI * 2;
        const star = world.mesh(new THREE.SphereGeometry(.035, 8, 6), world.material('#edd4a1', 0, 1, 1.5), root, Math.cos(a) * (6 + i % 3), 8 + Math.sin(i * 7) * 2, Math.sin(a) * 8 - 4);
        star.castShadow = false;
      }
      for (let i = 0; i < 4; i++) world.ring(root, 0, .12, -4, 3.5 + i * .65, .015, '#8b9378');
    }
  } else if (id === 'about') {
    const gold = world.material('#d8a35a', .82, .22);
    const profile = [.12,.13,.18,.24,.4,.65,.95,1.07].map((r, i) => new THREE.Vector2(r, .7 + i * .24));
    world.mesh(new THREE.LatheGeometry(profile, 48), gold, center);
    world.cylinder(center, 0, .62, 0, .55, .65, .2, '#9b713e');
    for (const side of [-1, 1]) world.mesh(new THREE.TorusGeometry(.62, .075, 12, 40), gold, center, side * .8, 1.8, 0);
    world.textSign(center, 'THE COMPETITIVE SPIRIT', 0, .51, 1.4, 3, .35, true);
  } else if (id === 'experience') {
    for (let i = 0; i < 5; i++) {
      const height = .6 + i * .55;
      world.box(center, (i - 2) * .65, height / 2 + .45, 0, .43, height, .65, '#627b75');
      const cap = world.box(center, (i - 2) * .65, height + .48, 0, .4, .045, .62, color, .01);
      cap.material = world.material(color, .4, .25, .7);
    }
    const orbit = world.ring(center, 0, 3.5, 0, 1.8, .025, color, 1);
    orbit.rotation.x = .5;
    animated.push({ object: orbit, kind: 'orbit' });
    world.textSign(center, 'BUILD. LEARN. REPEAT.', 0, .51, 1.5, 3.1, .4, true);
  } else {
    const sculpture = new THREE.Group(); sculpture.position.y = 2.6; center.add(sculpture);
    const knot = world.mesh(new THREE.TorusKnotGeometry(1, .19, 160, 24, 2, 3), world.material('#b1ceb8', .75, .24), sculpture);
    knot.rotation.x = .4;
    animated.push({ object: sculpture, kind: 'orbit' });
    world.textSign(center, 'IDEAS BECOME THINGS.', 0, .51, 1.5, 3.2, .4, true);
  }
  for (const side of [-1, 1]) {
    const x = side * 6;
    world.box(root, x, .45, 8, 3.3, .6, 1.05, '#536b61', .2);
    world.box(root, x, .83, 8, 3.2, .15, 1, '#b99466', .08);
    for (let i = 0; i < 8; i++) world.box(root, x - 1.4 + i * .4, .92, 8, .025, .012, 1, '#655543', .001);
    obstacles.push({ x, z: 8, radius: 1.5 });
    const light = new THREE.PointLight(color, 18, 22, 2);
    light.position.set(side * 7, 6, -6); root.add(light);
    world.cylinder(root, side * 13, .5, 7, .65, .45, 1, '#51665a');
    for (let i = 0; i < 7; i++) {
      const leaf = world.mesh(new THREE.SphereGeometry(.4, 12, 8), world.material('#386855'), root, side * 13 + Math.sin(i * 3) * .4, 1.5 + (i % 3) * .4, 7 + Math.cos(i * 3) * .4);
      leaf.scale.set(.6, 1.5, .6);
    }
  }
}
