import React, { useEffect, useRef, useState } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { Float, Sparkles, ContactShadows } from "@react-three/drei";
import { EffectComposer, Bloom, Vignette } from "@react-three/postprocessing";
import { motion, AnimatePresence } from "framer-motion";
import * as THREE from "three";
import MemoryTree from "./MemoryTree";

// Shared cinematic scene transition.
const FADE = { initial:{opacity:0,scale:.97,filter:"blur(10px)"}, animate:{opacity:1,scale:1,filter:"blur(0px)"}, exit:{opacity:0,scale:1.04,filter:"blur(10px)"}, transition:{duration:.9,ease:[.22,1,.36,1]} };

const PASSWORD = "24bcs10828";

function MagicalWorld() {
  const world = useRef();
  useFrame((_, delta) => { if (world.current) world.current.rotation.y += delta * 0.006; });
  return <group ref={world}>
    <ambientLight intensity={0.8} />
    <directionalLight position={[4, 8, 5]} intensity={2.8} castShadow shadow-mapSize={[2048, 2048]} />
    <pointLight position={[-4, 2, -3]} intensity={35} color="#ffb6d8" distance={16} />
    <pointLight position={[4, 1, 2]} intensity={25} color="#ffd99a" distance={14} />
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -1.15, 0]} receiveShadow><circleGeometry args={[18, 128]} /><meshStandardMaterial color="#735b78" roughness={0.78} /></mesh>
    <Float speed={1.1} floatIntensity={0.2}><mesh position={[0, 0.25, -1.8]}><torusGeometry args={[1.8, 0.045, 12, 100]} /><meshStandardMaterial color="#ffe1b6" emissive="#ffb8d8" emissiveIntensity={1.4} metalness={0.35} roughness={0.22} /></mesh></Float>
    <Sparkles count={180} scale={[18, 9, 18]} size={2.6} speed={0.4} color="#ffe8bd" />
    <ContactShadows position={[0, -1.13, 0]} opacity={0.48} scale={20} blur={2.8} far={6} />
    <EffectComposer><Bloom intensity={0.85} luminanceThreshold={0.58} /><Vignette eskil={false} offset={0.18} darkness={0.48} /></EffectComposer>
  </group>;
}

function Girl({ walking = false }) {
  return <motion.div className={`girl ${walking ? "walking" : ""}`} animate={walking ? { x: [0, 65, 0], y: [0, -3, 0] } : { y: [0, -7, 0], rotate: [-1, 1, -1] }} transition={walking ? { duration: 2.1, ease: "easeInOut" } : { duration: 2.8, repeat: Infinity, ease: "easeInOut" }} aria-label="Cute cartoon birthday guide">
    <div className="hair"><div className="fringe" /></div><div className="ear left" /><div className="ear right" />
    <div className="face"><i className="eye e1"/><i className="eye e2"/><i className="cheek c1"/><i className="cheek c2"/><i className="smile"/></div>
    <div className="neck"/><div className="dress"><span>✿</span></div><div className="arm a1"/><div className="arm a2"/><div className="shoe s1"/><div className="shoe s2"/><div className="bow">✦</div>
  </motion.div>;
}

function PartyDecor() {
  return <div className="party-decor" aria-hidden="true">
    {Array.from({length: 18}, (_,i)=><span key={i} className={`balloon balloon-${i%6}`} style={{left:`${(i*17+3)%98}%`,animationDelay:`${(i%7)*-.9}s`}}><i/></span>)}
    <div className="firework fw-one">✺</div><div className="firework fw-two">✧</div><div className="firework fw-three">✹</div>
    {Array.from({length:34},(_,i)=><i key={i} className="firefly" style={{left:`${(i*29)%100}%`,top:`${(i*43)%85}%`,animationDelay:`${(i%9)*-.7}s`}}/>)}
  </div>;
}

const WORD = "DAKSHITA";
const RAMP = " .,:;irsXA253hMHGS#9B&@";

function createPortrait(img, canvas) {
  const ctx = canvas.getContext("2d");

  // ---------- SETTINGS ----------
  const COLS = 150;
  const CELL_W = 8;
  const CELL_H = 12;

  const FLOAT_DURATION = 2500;
  const REVEAL_DURATION = 4500;
  const PARTICLE_COUNT = 900;

  const BG = "#000000";
  const INK = "#ffffff";

  // ---------- CREATE PORTRAIT GRID ----------
  const rows = Math.round(
    COLS * (img.height / img.width) * 0.5
  );

  canvas.width = COLS * CELL_W;
  canvas.height = rows * CELL_H;

  canvas.style.width = "100%";
  canvas.style.height = "auto";
  canvas.style.display = "block";

  const temp = document.createElement("canvas");
  temp.width = COLS;
  temp.height = rows;

  const tctx = temp.getContext("2d", {
    willReadFrequently: true
  });

  // Preserve complete photograph
  tctx.drawImage(img, 0, 0, COLS, rows);

  const pixels = tctx.getImageData(
    0, 0, COLS, rows
  ).data;

  const portrait = [];

  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < COLS; x++) {
      const i = (y * COLS + x) * 4;

      const brightness = (
        pixels[i] * 0.299 +
        pixels[i + 1] * 0.587 +
        pixels[i + 2] * 0.114
      ) / 255;

      const index = Math.floor(
        brightness * (RAMP.length - 1)
      );

      portrait.push({
        x,
        y,
        char: RAMP[index],
        brightness,
        delay: Math.random() * 1.5,
        startX: Math.random() * COLS,
        startY: Math.random() * rows,
        randomChar: RAMP[
          Math.floor(Math.random() * RAMP.length)
        ]
      });
    }
  }

  // ---------- FLOATING ASCII PARTICLES ----------
  const particles = [];

  for (let i = 0; i < PARTICLE_COUNT; i++) {
    particles.push({
      x: Math.random() * COLS,
      y: Math.random() * rows,
      speed: 0.15 + Math.random() * 0.8,
      size: 8 + Math.random() * 5,
      char: RAMP[
        Math.floor(Math.random() * RAMP.length)
      ],
      opacity: 0.2 + Math.random() * 0.6,
      drift: (Math.random() - 0.5) * 0.4
    });
  }

  // ---------- FONT ----------
  ctx.font = "bold 10px monospace";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  const startTime = performance.now();

  let animationId;

  function draw(now) {
    const elapsed = now - startTime;

    ctx.fillStyle = BG;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // ---------- PHASE 1: FLOATING CHARACTERS ----------
    if (elapsed < FLOAT_DURATION + REVEAL_DURATION) {
      const particleFade = Math.max(
        0,
        1 - Math.max(0, elapsed - FLOAT_DURATION) / 1800
      );

      particles.forEach(p => {
        p.y -= p.speed;
        p.x += p.drift;

        if (p.y < 0) {
          p.y = rows;
          p.x = Math.random() * COLS;
        }

        ctx.globalAlpha = p.opacity * particleFade;
        ctx.fillStyle = INK;
        ctx.font = `${p.size}px monospace`;

        ctx.fillText(
          p.char,
          p.x * CELL_W,
          p.y * CELL_H
        );
      });

      ctx.globalAlpha = 1;
    }

    // ---------- PHASE 2: PORTRAIT REVEAL ----------
    const revealTime = Math.max(
      0,
      elapsed - FLOAT_DURATION
    );

    portrait.forEach(p => {
      const progress = Math.min(
        1,
        Math.max(
          0,
          (revealTime / 1000 - p.delay) / 1.3
        )
      );

      if (progress <= 0) return;

      // Smooth movement towards final position
      const eased = 1 - Math.pow(1 - progress, 3);

      const currentX =
        p.startX + (p.x - p.startX) * eased;

      const currentY =
        p.startY + (p.y - p.startY) * eased;

      // Random characters transform into portrait characters
      const character =
        progress < 0.85
          ? p.randomChar
          : p.char;

      ctx.globalAlpha = progress;
      ctx.fillStyle = INK;
      ctx.font = "bold 10px monospace";

      ctx.fillText(
        character,
        currentX * CELL_W + CELL_W / 2,
        currentY * CELL_H + CELL_H / 2
      );
    });

    ctx.globalAlpha = 1;

    // ---------- FINISHED ----------
    if (elapsed < FLOAT_DURATION + REVEAL_DURATION + 1500) {
      animationId = requestAnimationFrame(draw);
    } else {
      // Draw final portrait permanently
      ctx.fillStyle = BG;
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      portrait.forEach(p => {
        ctx.fillStyle = `rgba(255,255,255,${p.brightness})`;

        ctx.fillText(
          p.char,
          p.x * CELL_W + CELL_W / 2,
          p.y * CELL_H + CELL_H / 2
        );
      });
    }
  }

  animationId = requestAnimationFrame(draw);

  // Return cleanup function
  return () => cancelAnimationFrame(animationId);
}

function PhotoMosaic({ src, name = "DAKSHITA" }) {
  const canvasRef = useRef(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    let cancelled = false;
    let stopAnimation;
    const img = new Image();

    const fallback = () => {
      if (cancelled) return;

      const ctx = canvas.getContext("2d");
      canvas.width = 1200;
      canvas.height = 850;
      ctx.fillStyle = "#000";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = "#fff";
      ctx.font = "18px monospace";
      ctx.textAlign = "center";
      ctx.fillText("Unable to load portrait", canvas.width / 2, canvas.height / 2);
      setReady(true);
    };

    img.onload = () => {
      if (cancelled) return;

      stopAnimation = createPortrait(img, canvas);
      setReady(true);
    };
    img.onerror = fallback;
    img.src = src;

    return () => {
      cancelled = true;
      stopAnimation?.();
      img.onload = null;
      img.onerror = null;
    };
  }, [src, name]);

  return (
    <canvas
      ref={canvasRef}
      className={`mosaic ${ready ? "visible" : ""}`}
      aria-label="Dakshita portrait made from monochrome ASCII characters"
    />
  );
}

export default function App() {
  const [scene,setScene]=useState("gate"),[password,setPassword]=useState(""),[error,setError]=useState("");
  const [closing,setClosing]=useState(false),[count,setCount]=useState(8),[scrollOpen,setScrollOpen]=useState(false);
  const [cut,setCut]=useState(false),[blowing,setBlowing]=useState(false),[candlesOut,setCandlesOut]=useState(false),[music,setMusic]=useState(false),[nameTyped,setNameTyped]=useState(0);
  const audioRef=useRef(null);

  useEffect(()=>{ if(scene!=="meet")return; setCount(8); const timer=setInterval(()=>setCount(v=>Math.max(0,v-1)),1000); const done=setTimeout(()=>setScene("cake"),8000); return()=>{clearInterval(timer);clearTimeout(done)}; },[scene]);
  useEffect(()=>{ if(!blowing)return; const t=setTimeout(()=>{setBlowing(false);setCandlesOut(true)},5000);return()=>clearTimeout(t);},[blowing]);
  useEffect(()=>{const onKey=e=>{if(scene==="cake"&&candlesOut&&!cut&&e.key.length===1){setCut(true)}};window.addEventListener("keydown",onKey);return()=>window.removeEventListener("keydown",onKey)},[scene,candlesOut,cut]);
  useEffect(()=>{if(scene!=="final")return;setNameTyped(0);const start=setTimeout(()=>{let i=0;const timer=setInterval(()=>{i++;setNameTyped(i);if(i>=8)clearInterval(timer)},260)},450);return()=>clearTimeout(start)},[scene]);
  // Start the birthday song only after the correct password is submitted.
  const enter = (e) => {
    e.preventDefault();

    if (password.trim() === PASSWORD) {
      setError("");
      const audio = audioRef.current;

      if (audio) {
        audio.loop = true;
        audio.volume = 0.65;
        // Calling play() directly from this submit handler satisfies browser
        // autoplay rules because the visitor clicked "Unlock the magic".
        audio.play()
          .then(() => setMusic(true))
          .catch((err) => {
            console.error("Could not play birthday song:", err);
            setMusic(false);
          });
      }

      setScene("meet");
    } else {
      setError("Hmm... that's not the magic password. Try again!");
    }
  };

  // The music control shown after login pauses/resumes the same looping song.
  const startMusic = () => {
    const audio = audioRef.current;
    if (!audio) return;

    if (audio.paused) {
      audio.play()
        .then(() => setMusic(true))
        .catch((err) => {
          console.error("Could not resume birthday song:", err);
          setMusic(false);
        });
    } else {
      audio.pause();
      setMusic(false);
    }
  };

  return <main className={`app scene-${scene}`}>
    {scene!=="tree"&&<div className="three-bg"><Canvas shadows camera={{position:[0,1,8],fov:48}} gl={{antialias:true,toneMapping:THREE.ACESFilmicToneMapping,outputColorSpace:THREE.SRGBColorSpace}}><color attach="background" args={[scene==="final"?"#050408":"#21172a"]}/><MagicalWorld/></Canvas></div>}
    {scene!=="final"&&<><PartyDecor/><div className="grain"/></>}
    <audio ref={audioRef} src="/music/song.mp3" loop preload="auto" />
    {scene !== "gate" && (
      <button className="music" onClick={startMusic}>
        {music ? "♫ Music on" : "♫ Music off"}
      </button>
    )}
    <AnimatePresence mode="wait">
      {scene==="gate"&&<motion.section key="gate" className="panel gate" initial={{opacity:0,y:25}} animate={{opacity:1,y:0}} exit={{opacity:0,scale:.96}}>
        <div className="eyebrow">A tiny birthday party, made just for you</div><div className="lock">✧</div><h1>Somewhere, a little magic is waiting...</h1><p>But first, only the birthday girl can enter.</p>
        <form onSubmit={enter}><input value={password} onChange={e=>setPassword(e.target.value)} placeholder="Enter your secret password" autoComplete="off"/><button className="primary">Unlock the magic ✨</button></form>{error&&<p className="error">{error}</p>}
      </motion.section>}

      {scene==="meet"&&<motion.section key="meet" className="stage meet-stage" {...FADE}>
        <div className="speech"><h2>Hiiii Dakshita ji! ♡</h2><p>I'm so happy you're here. Come, hold my hand! I have a little birthday world to show you.</p></div>
        <Girl/><div className="countdown">Our little adventure begins in <strong>{count}</strong>...</div><p className="hint">Get ready for a little magic ✨</p>
      </motion.section>}

      {scene==="cake"&&<motion.section key="cake" className={`stage cake-stage ${blowing?"blowing":""}`} {...FADE}>
        <div className="speech"><h2>{!candlesOut?"A wish just for you! 🎂":"Make a wish, birthday girl! ♡"}</h2><p>{!candlesOut?"Take a deep breath and blow out your candles.":cut?"The first slice is all yours!":"Now press any key to cut your birthday cake."}</p></div>
        <div className="cake-arrival"><Girl walking/><div className={`real-cake ${cut?"cake-cut":""} ${candlesOut?"candles-out":""}`}>
          <div className="cake-top"><div className="berries">✿　●　✿　●　✿</div></div><div className="frosting-drips"/><div className="cake-body"><span className="cream-line"/><span className="cream-line second"/><span className="cake-garnish">✿　✿　✿</span></div><div className="cake-plate"/>
          <div className="candle-row"><i/><i/><i/></div><div className="flames"><b/><b/><b/></div><div className="smoke"><i/><i/><i/></div><div className="slice-piece"><span>♡</span></div>
        </div></div>
        {!candlesOut&&!blowing&&<button className="primary" onClick={()=>setBlowing(true)}>I'm ready to blow! 🌬️</button>}
        {blowing&&<div className="hint">Make your wish... ♡</div>}
        {candlesOut&&!cut&&<button className="primary" onClick={()=>setCut(true)}>Cut the cake ✨</button>}
        {cut&&<><div className="confetti-burst">✦　✧　✿　✧　✦</div><p className="success">Yay! The first slice is yours. ♡</p><button className="primary" onClick={()=>setScene("tree")}>Let's see what's next →</button></>}
      </motion.section>}

      {scene==="tree"&&<motion.section key="tree" className="stage tree-stage" {...FADE}><MemoryTree onNext={()=>setScene("scroll")}/></motion.section>}

      {scene==="scroll"&&<motion.section key="scroll" className="stage scroll-stage" {...FADE}>
        <div className="speech"><h2>A message from the birthday universe...</h2><p>I found something very old and very special. It's for you!</p></div>
        <div className={`parchment-scroll ${scrollOpen?"unrolled":"rolled"}`} onClick={()=>!scrollOpen&&!closing&&setScrollOpen(true)}>
          <div className="scroll-rod top-rod"/><div className="scroll-paper">
            {closing?null:!scrollOpen?<button className="scroll-invite" onClick={()=>setScrollOpen(true)}>✦ &nbsp; Tap to unroll your ancient message &nbsp; ✦</button>:<div className="scroll-letter"><div className="letter-seal">✧</div><h2>Dear Dakshita ji,</h2>
              <p>Wish you a very happy birthday! Aap bahut achhi hain. Aapse milkar pata chala ki dosti mein apnapan kya hota hai. Jab pehli baar mile the, kabhi nahi socha tha ki aapse itni baatein karenge aur life ke kuch sabse khoobsurat pal aapke saath bitayenge.</p>
              <p>Hum saari bhavnaon se yahi pray karenge ki aapke chehre ki yeh muskaan kabhi na jaaye, aur hum hamesha aapke saath rahein.</p>
              <p>Be happy always, Dakshita. You deserve a lot more happiness, and life is waiting to give it to you.</p>
              <p className="signoff">Happy birthday once again! ♡</p><button className="primary close-scroll" onClick={()=>{setScrollOpen(false);setClosing(true);setTimeout(()=>setScene("final"),1800)}}>Close the scroll ✨</button>
            </div>}
          </div><div className="scroll-rod bottom-rod"/>
        </div>
      </motion.section>}

      {scene==="final"&&<motion.section key="final" className="final" initial={{opacity:0}} animate={{opacity:1}} transition={{duration:2}}>
        <p className="final-line">A little world, for someone wonderful...</p>
        <motion.h1 initial={{opacity:0,letterSpacing:".1em"}} animate={{opacity:1,letterSpacing:".22em"}} transition={{duration:1.2}}>{[..."DAKSHITA".slice(0,nameTyped)].map((c,i)=><motion.span key={i} style={{display:"inline-block"}} initial={{opacity:0,y:30,scale:1.6,filter:"blur(12px)"}} animate={{opacity:1,y:0,scale:1,filter:"blur(0px)"}} transition={{duration:.7,ease:[.22,1,.36,1]}}>{c}</motion.span>)}</motion.h1>
        <p className="final-sub">may your world always be full of happiness ♡</p>
        {nameTyped>=8&&<motion.div className="portrait-reveal" initial={{opacity:0,scale:.94}} animate={{opacity:1,scale:1}} transition={{duration:2.4,delay:.3}}><PhotoMosaic src="/photos/portrait.png"/></motion.div>}
      </motion.section>}
    </AnimatePresence>
    <footer>made with a little extra magic ♡</footer>
  </main>;
}
