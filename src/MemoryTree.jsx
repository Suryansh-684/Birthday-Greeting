import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { ContactShadows, Environment, Lightformer, Sparkles } from "@react-three/drei";
import { EffectComposer, Bloom, N8AO, ToneMapping, Vignette } from "@react-three/postprocessing";
import { ToneMappingMode } from "postprocessing";
import { AnimatePresence, motion } from "framer-motion";
import * as THREE from "three";
import { createPortal } from "react-dom";

// One entry per fruit: position, colour and its own sway rhythm.
const XY = [[-3,3.5],[-2.3,4.5],[-1.3,5.25],[0,5.6],[1.3,5.3],[2.35,4.55],[3.05,3.55],[-2.25,2.75],[-1.35,3.6],[-.45,4.45],
  [.75,4.3],[1.6,3.5],[2.3,2.65],[-3.05,1.95],[-1.45,2.1],[-.5,3.05],[.6,2.8],[1.45,1.9],[3,1.85],[.05,1.85]];
const TINTS = ["#ff7fae", "#ffa37a", "#ffc24d"];
const FRUITS = XY.map(([x, y], i) => ({ id: i + 1, src: `/photos/photo-${i + 1}.jpg`, pos: [x, y, .95 + (i % 4) * .14], tint: TINTS[i % 3], speed: .8 + (i % 7) * .09, phase: i * 1.7 }));

const rand = (seed) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const V = (a) => new THREE.Vector3(...a);
const ease = (t) => (t < .5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);

function canvasTexture(size, draw) {
  const c = document.createElement("canvas"); c.width = c.height = size; draw(c.getContext("2d"), size);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

// A curved tube that narrows from r0 to r1.
function limb(points, r0, r1) {
  const curve = new THREE.CatmullRomCurve3(points.map(V)), seg = 24, sides = 12;
  const g = new THREE.TubeGeometry(curve, seg, 1, sides), p = g.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i <= seg; i++) {
    const c = curve.getPointAt(i / seg), r = THREE.MathUtils.lerp(r0, r1, i / seg);
    for (let j = 0; j <= sides; j++) { const k = i * (sides + 1) + j; v.fromBufferAttribute(p, k).sub(c).multiplyScalar(r * (1 + .08 * Math.sin(j * 5 + i))).add(c); p.setXYZ(k, v.x, v.y, v.z); }
  }
  g.computeVertexNormals(); return g;
}

const LIMBS = [
  [[[0,-.1,0],[.12,1,.05],[-.08,2,0],[.05,3,-.1]], .62, .25],
  [[[0,1.6,0],[-1,2.5,.2],[-2.1,2.8,.3],[-3.2,3.4,.2]], .27, .04],
  [[[0,1.8,0],[1,2.4,.2],[2,2.7,.3],[3.2,3.3,.1]], .25, .04],
  [[[0,2.5,0],[-.8,3.6,0],[-1.6,4.4,.2],[-2.4,5,0]], .22, .03],
  [[[0,2.6,0],[.9,3.6,0],[1.5,4.6,.2],[2.4,5.1,0]], .21, .03],
  [[[0,2.9,-.1],[-.2,4,.1],[.1,4.9,0],[0,6,0]], .2, .03],
  ...[-1, 1].flatMap((s) => [
    [[[0,.35,0],[s*.55,.05,.3],[s*1.4,-.1,.5]], .28, .03],
    [[[s*1.6,2.7,.25],[s*2.2,2.1,.5],[s*3,1.9,.6]], .09, .02],
    [[[s*.9,3.7,.05],[s*.4,4.3,.4],[s*.7,4.9,.5]], .08, .02],
  ]),
];

function Wood() {
  const geos = useMemo(() => LIMBS.map((l) => limb(...l)), []);
  const bark = useMemo(() => {
    const t = canvasTexture(256, (x, s) => { const r = rand(7); x.fillStyle = "#7a5248"; x.fillRect(0, 0, s, s);
      for (let i = 0; i < 900; i++) { x.fillStyle = r() > .5 ? "#4a2e2c99" : "#a87c6777"; x.fillRect(r() * s, r() * s, 10 + r() * 40, 1 + r() * 4); } });
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(3, 1); return t;
  }, []);
  return geos.map((g, i) => <mesh key={i} geometry={g} castShadow receiveShadow><meshStandardMaterial map={bark} bumpMap={bark} bumpScale={3} roughness={.92} /></mesh>);
}

// Hundreds of leaves in one draw call, each fluttering in the wind.
function Leaves({ count }) {
  const ref = useRef(), time = useRef({ value: 0 });
  const geo = useMemo(() => { const s = new THREE.Shape(); s.moveTo(0, -.17); s.quadraticCurveTo(.13, 0, 0, .19); s.quadraticCurveTo(-.13, 0, 0, -.17); return new THREE.ShapeGeometry(s, 6); }, []);
  useLayoutEffect(() => {
    const r = rand(42), o = new THREE.Object3D(), c = new THREE.Color(), tones = ["#3f6b55", "#5d8a63", "#7b9a6a", "#73557f", "#a8688f"];
    const clumps = [...XY, [-2,3.9],[2,3.9],[-.9,4.9],[.9,5],[0,3.8],[-2.9,2.7],[2.9,2.7]];
    for (let i = 0; i < count; i++) {
      const [x, y] = clumps[i % clumps.length], a = r() * 6.28, d = Math.sqrt(r()) * .85;
      o.position.set(x + Math.cos(a) * d, y + .15 + Math.sin(a) * d * .75, -.9 + r() * 1.5);
      o.rotation.set((r() - .5) * 1.4, (r() - .5) * 1.4, r() * 6.28); o.scale.setScalar(.8 + r() * .7); o.updateMatrix();
      ref.current.setMatrixAt(i, o.matrix); ref.current.setColorAt(i, c.set(tones[Math.floor(r() * tones.length)]));
    }
    ref.current.instanceMatrix.needsUpdate = ref.current.instanceColor.needsUpdate = true;
  }, [count]);
  useFrame(({ clock }) => { time.current.value = clock.elapsedTime; });
  const wind = (s) => { s.uniforms.uTime = time.current; s.vertexShader = "uniform float uTime;\n" + s.vertexShader.replace("#include <begin_vertex>",
    "#include <begin_vertex>\nfloat w = uTime*1.6 + instanceMatrix[3].x*2.1 + instanceMatrix[3].y*1.3;\ntransformed.z += sin(w)*.06*(position.y+.17)*3.; transformed.x += sin(w*.7)*.025;"); };
  return <instancedMesh ref={ref} args={[geo, null, count]} receiveShadow><meshStandardMaterial side={THREE.DoubleSide} roughness={.7} onBeforeCompile={wind} /></instancedMesh>;
}

// Fresnel rim plus a warm core glow, a cheap stand-in for subsurface scattering.
const skin = (s) => { s.fragmentShader = s.fragmentShader.replace("#include <emissivemap_fragment>",
  "#include <emissivemap_fragment>\nfloat f = pow(1.0-abs(dot(normalize(vViewPosition), normal)), 2.5);\ntotalEmissiveRadiance += vec3(1.0,.62,.5)*f*.75 + diffuseColor.rgb*(1.0-f)*.12;"); };

function Fruit({ data, halo, selected, found, onPick, onArrive }) {
  const root = useRef(), swing = useRef(), mat = useRef(), glow = useRef(), p = useRef(0), arrived = useRef(false);
  const [hover, setHover] = useState(false);
  const home = useMemo(() => V(data.pos), [data]), goal = useMemo(() => new THREE.Vector3(), []);
  const body = useMemo(() => new THREE.LatheGeometry([[0,-.25],[.11,-.24],[.21,-.13],[.23,.02],[.18,.16],[.08,.2],[0,.17]].map(([x, y]) => new THREE.Vector2(x, y)), 32), []);
  useFrame(({ clock, camera }, dt) => {
    const t = clock.elapsedTime * data.speed + data.phase;
    p.current = THREE.MathUtils.clamp(p.current + (selected ? dt / 1.5 : -dt / 1.2), 0, 1);
    const k = p.current, fly = ease(Math.max(0, (k - .22) / .78));
    // Tension: the fruit is pulled down and trembles on its stem before it snaps free.
    const tug = k < .22 ? Math.sin((k / .22) * Math.PI / 2) : Math.max(0, 1 - (k - .22) * 5);
    camera.getWorldDirection(goal).multiplyScalar(3.2).add(camera.position);
    root.current.position.lerpVectors(home, goal, fly);
    root.current.position.y += -.16 * tug + Math.sin(fly * Math.PI) * .5 + Math.sin(t * 1.3) * .025 * (1 - fly);
    root.current.position.x += selected && k < .22 ? Math.sin(k * 300) * .015 : 0;
    swing.current.rotation.z = Math.sin(t) * .11 * (1 - fly);
    swing.current.rotation.y = fly * Math.PI * 2;
    const s = THREE.MathUtils.damp(root.current.scale.x, hover && !selected ? 1.16 : 1, 8, dt); root.current.scale.setScalar(s);
    mat.current.emissiveIntensity = THREE.MathUtils.damp(mat.current.emissiveIntensity, selected ? .9 : hover ? .55 : .22, 6, dt);
    glow.current.material.opacity = (selected ? .8 : hover ? .6 : .3 + .08 * Math.sin(t * 2)) * (1 - fly * .5);
    if (k === 1 && !arrived.current) { arrived.current = true; onArrive(); }
    if (k < 1) arrived.current = false;
  });
  const hoverOn = (v) => (e) => { e.stopPropagation(); setHover(v); document.body.style.cursor = v ? "pointer" : ""; };
  return <group ref={root} position={data.pos}>
    <group position={[0, .42, 0]} ref={swing}>
      <mesh position={[0, -.13, 0]}><cylinderGeometry args={[.012, .018, .24, 6]} /><meshStandardMaterial color="#6b4a30" /></mesh>
      <mesh position={[.09, -.14, 0]} rotation={[0, 0, -1]} scale={[1, .4, .15]}><sphereGeometry args={[.11, 12, 8]} /><meshStandardMaterial color="#7fae6c" /></mesh>
      <mesh geometry={body} position={[0, -.42, 0]} castShadow>
        <meshPhysicalMaterial ref={mat} color={data.tint} emissive={data.tint} emissiveIntensity={.22} roughness={.32} clearcoat={.7} clearcoatRoughness={.25} sheen={.5} sheenColor="#fff0d0" onBeforeCompile={skin} />
      </mesh>
      <sprite ref={glow} position={[0, -.42, -.05]} scale={1.05} raycast={() => null}><spriteMaterial map={halo} color={found ? "#fff3b8" : data.tint} transparent depthWrite={false} blending={THREE.AdditiveBlending} /></sprite>
    </group>
    <mesh onClick={(e) => { e.stopPropagation(); onPick(data.id); }} onPointerOver={hoverOn(true)} onPointerOut={hoverOn(false)}>
      <sphereGeometry args={[.4, 8, 8]} /><meshBasicMaterial transparent opacity={0} depthWrite={false} />
    </mesh>
  </group>;
}

function FairyLights() {
  const bulbs = useMemo(() => [[[-3.6,4],[0,3.4],[3.6,4.2]], [[-3.3,2.6],[-.5,1.5],[3.4,2.7]], [[-2.6,5.3],[0,4.7],[2.7,5.4]]]
    .flatMap((s) => new THREE.QuadraticBezierCurve3(...s.map(([x, y]) => V([x, y, .8]))).getPoints(18)), []);
  const group = useRef();
  useFrame(({ clock }) => group.current.children.forEach((b, i) => b.scale.setScalar(.8 + .35 * Math.sin(clock.elapsedTime * 2 + i * 2.3))));
  return <group ref={group}>{bulbs.map((v, i) => <mesh key={i} position={v}><sphereGeometry args={[.028, 8, 8]} /><meshBasicMaterial color={[3, 2, 1]} toneMapped={false} /></mesh>)}</group>;
}

// Keeps the whole tree in frame on any screen, with a slow handheld drift.
function Rig({ still }) {
  const { size } = useThree();
  useFrame(({ camera, clock }, dt) => {
    const half = Math.tan(THREE.MathUtils.degToRad(20)), dist = Math.max(3.5 / half, 3.6 / (half * size.width / size.height)) + 1;
    const x = still ? 0 : Math.sin(clock.elapsedTime * .18) * .35;
    camera.position.x = THREE.MathUtils.damp(camera.position.x, x, 2, dt);
    camera.position.z = THREE.MathUtils.damp(camera.position.z, dist, 2, dt);
    camera.position.y = 3.1; camera.lookAt(0, 2.95, 0);
  });
  return null;
}

function Scene({ active, found, onPick, onArrive, mobile }) {
  const halo = useMemo(() => canvasTexture(128, (x, s) => { const g = x.createRadialGradient(64, 64, 8, 64, 64, 64); g.addColorStop(0, "#ffffffcc"); g.addColorStop(1, "#ffffff00"); x.fillStyle = g; x.fillRect(0, 0, s, s); }), []);
  return <>
    <Rig still={!!active} />
    <hemisphereLight args={["#e8c8ff", "#3a1f2e", .9]} />
    <directionalLight position={[4, 8, 6]} intensity={2.2} color="#ffe2bd" castShadow shadow-mapSize={[1024, 1024]} shadow-camera-left={-5} shadow-camera-right={5} shadow-camera-top={8} shadow-camera-bottom={-2} />
    <pointLight position={[-4, 3, -1]} intensity={30} color="#ff8fd0" />
    <pointLight position={[3, 1, 2]} intensity={14} color="#ffc77a" />
    <Environment resolution={64}><Lightformer intensity={2} color="#ffd9b0" position={[3, 4, 4]} scale={5} /><Lightformer intensity={1.2} color="#b89cff" position={[-5, 2, 1]} scale={5} /></Environment>
    <Wood /><Leaves count={mobile ? 1400 : 2600} /><FairyLights />
    {FRUITS.map((f) => <Fruit key={f.id} data={f} halo={halo} selected={active === f.id} found={found.has(f.id)} onPick={onPick} onArrive={onArrive} />)}
    <Sparkles count={mobile ? 60 : 140} scale={[9, 7, 4]} position={[0, 3, .5]} size={3} speed={.35} color="#ffe6b0" />
    <ContactShadows position={[0, -.08, 0]} scale={11} opacity={.6} blur={2.4} far={3} frames={1} />
    <EffectComposer multisampling={mobile ? 0 : 4}>
      {!mobile && <N8AO aoRadius={.5} intensity={1.6} halfRes />}
      <Bloom mipmapBlur intensity={.55} luminanceThreshold={.85} />
      <Vignette offset={.2} darkness={.45} />
      <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
    </EffectComposer>
  </>;
}

function MemoryFrame({ fruit, onClose }) {
  const [missing, setMissing] = useState(false);
  useEffect(() => { const key = (e) => e.key === "Escape" && onClose(); window.addEventListener("keydown", key); return () => window.removeEventListener("keydown", key); }, [onClose]);
  return <motion.div className="memory-veil" onClick={onClose} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: .45 }}>
    <motion.figure role="dialog" aria-label={`Memory ${fruit.id}`} onClick={(e) => e.stopPropagation()} initial={{ scale: .15, rotate: -12, y: 40 }} animate={{ scale: 1, rotate: -1.5, y: 0 }} exit={{ scale: .2, rotate: 8, opacity: 0 }} transition={{ type: "spring", stiffness: 150, damping: 17 }}>
      <button autoFocus onClick={onClose} aria-label="Close memory">×</button>
      {missing ? <div className="no-photo">✿<span>This memory is still on its way</span><small>photo-{fruit.id}.jpg</small></div>
        : <img src={fruit.src} alt={`Memory ${fruit.id}`} onError={() => setMissing(true)} />}
      <figcaption>A little memory, number {fruit.id} ♡</figcaption>
    </motion.figure>
  </motion.div>;
}

export default function MemoryTree({ onNext }) {
  const [active, setActive] = useState(0), [shown, setShown] = useState(false), [found, setFound] = useState(() => new Set()), [late, setLate] = useState(false);
  const mobile = useMemo(() => window.matchMedia("(max-width: 700px)").matches, []);
  useEffect(() => { const t = setTimeout(() => setLate(true), 20000); return () => { clearTimeout(t); document.body.style.cursor = ""; }; }, []);
  const pick = (id) => { if (!active) setActive(id); };
  const arrive = () => { setShown(true); setFound((s) => new Set(s).add(active)); };
  const close = React.useCallback(() => { setShown(false); setActive(0); }, []);
  return <div className="tree-world">
    <header><h2>A tree full of little memories</h2><p>Every fruit is holding one. Tap to pick it.</p><p className="counter" aria-live="polite">Memories discovered: {found.size}/20</p></header>
    <div className="tree-canvas"><Canvas shadows dpr={[1, mobile ? 1.5 : 2]} camera={{ fov: 40, position: [0, 3.1, 16] }} gl={{ alpha: true }}>
      <Scene active={active} found={found} onPick={pick} onArrive={arrive} mobile={mobile} />
    </Canvas></div>
    {/* Keyboard and screen-reader access to the same fruits */}
    <nav className="fruit-keys">{FRUITS.map((f) => <button key={f.id} onClick={() => pick(f.id)}>Open memory {f.id}</button>)}</nav>
    <div className="tree-next">{(found.size > 0 || late) && <motion.button className="primary glow" onClick={onNext} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }}>Next</motion.button>}</div>
    {createPortal(<AnimatePresence>{shown && active > 0 && <MemoryFrame key={active} fruit={FRUITS[active - 1]} onClose={close} />}</AnimatePresence>, document.body)}
  </div>;
}
