'use client';

import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';

interface ArchiveCanvasProps {
  isActive: boolean;
  climaxStep: number;
  onClimaxComplete: () => void;
  onPlayTeleportSound: () => void;
}

export default function ArchiveCanvas({
  isActive,
  climaxStep,
  onClimaxComplete,
  onPlayTeleportSound,
}: ArchiveCanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const requestRef = useRef<number | null>(null);

  // References to move mesh and light in the animation loop
  const meshRef = useRef<THREE.Mesh | null>(null);
  const basePositionsRef = useRef<THREE.BufferAttribute | null>(null);
  const spotlightRef = useRef<THREE.SpotLight | null>(null);
  const spotlightTargetRef = useRef<THREE.Object3D | null>(null);
  const clockRef = useRef<THREE.Clock>(new THREE.Clock());
  
  // Track mouse coordinates locally to prevent React render lag
  const mouseRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });

  // Update mouse position internally
  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      // Normalize to client screen -1 to 1
      mouseRef.current.x = (e.clientX / window.innerWidth) * 2 - 1;
      mouseRef.current.y = -(e.clientY / window.innerHeight) * 2 + 1;
    };

    window.addEventListener('mousemove', handleMouseMove);
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
    };
  }, []);

  // Sync mesh Z position with climax steps
  useEffect(() => {
    if (!isActive || !meshRef.current) return;

    // Mapping climaxStep (0 to 6) to Z coordinate of the mesh
    // Step 0: -12.0 (far away, spotlight barely picks it up)
    // Step 1: -9.5 (closer, hum begins)
    // Step 2: -7.0 (visible, breathing metallic details)
    // Step 3: -4.5 (very close, deforming actively)
    // Step 4: -2.0 (in your face)
    // Step 5: 0.0 (near-engulfing camera)
    // Step 6: 2.5 (engulfs the scene, camera inside mesh, complete takeover)
    const points = [-12.0, -9.5, -7.0, -4.5, -2.0, 0.0, 2.5];
    const targetZ = points[climaxStep] ?? -12.0;

    onPlayTeleportSound();

    // Sudden flashlight flicker on teleport
    if (spotlightRef.current) {
      const origIntensity = spotlightRef.current.intensity;
      spotlightRef.current.intensity = 45; // Flash burst!
      setTimeout(() => {
        if (spotlightRef.current) {
          spotlightRef.current.intensity = 15;
        }
      }, 150);
    }

    // Animate to targetZ
    const currentZ = meshRef.current.position.z;
    const start = performance.now();
    const duration = 800; // ms slide animation

    const animateZ = (now: number) => {
      const elapsed = now - start;
      const progress = Math.min(elapsed / duration, 1);
      // Ease out cubic
      const ease = 1 - Math.pow(1 - progress, 3);
      
      if (meshRef.current) {
        meshRef.current.position.z = currentZ + (targetZ - currentZ) * ease;
      }

      if (progress < 1) {
        requestAnimationFrame(animateZ);
      } else if (climaxStep >= 6) {
        // Complete takeover
        setTimeout(() => {
          onClimaxComplete();
        }, 1000);
      }
    };

    requestAnimationFrame(animateZ);

  }, [climaxStep, isActive, onPlayTeleportSound, onClimaxComplete]);

  // Three.js Lifecycle
  useEffect(() => {
    if (!canvasRef.current || !containerRef.current) return;

    const width = containerRef.current.clientWidth || window.innerWidth;
    const height = containerRef.current.clientHeight || window.innerHeight;

    // Scene
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x000000);

    // Camera
    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 100);
    camera.position.set(0, 0, 5);

    // Renderer
    const renderer = new THREE.WebGLRenderer({
      canvas: canvasRef.current,
      antialias: true,
      alpha: false,
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;

    // Create complex shape (Icosahedron with high subdivision for fluid liquid deforms)
    const geometry = new THREE.IcosahedronGeometry(2.2, 5); // Base radius 2.2, detail subdivision 5
    // Clone baseline coordinates
    const basePositions = geometry.attributes.position.clone();
    basePositionsRef.current = basePositions as THREE.BufferAttribute;

    // Liquid Metal Material
    const material = new THREE.MeshStandardMaterial({
      color: 0x0a0a0a,         // Deep dark base
      metalness: 0.95,         // Pure reflective steel
      roughness: 0.12,         // Highly specular glint
      flatShading: false,      // Smooth interpolation
    });

    const mesh = new THREE.Mesh(geometry, material);
    // Position far away initially in the dark
    mesh.position.set(0, 0, -12.0);
    scene.add(mesh);
    meshRef.current = mesh;

    // Weak Flashlight (SpotLight linked to mouse)
    const spotlight = new THREE.SpotLight(
      0xffffff, // color
      15,       // intensity
      35,       // distance limit
      Math.PI / 5, // angle cone
      0.4,      // penumbra smoothness
      1.2       // decay
    );
    spotlight.position.set(0, 0, 4.8); // Slightly in front of camera
    scene.add(spotlight);
    spotlightRef.current = spotlight;

    // Spotlight target (the spotlight points here)
    const spotlightTarget = new THREE.Object3D();
    spotlightTarget.position.set(0, 0, 0);
    scene.add(spotlightTarget);
    spotlight.target = spotlightTarget;
    spotlightTargetRef.current = spotlightTarget;

    // Tiny, very weak red ambient glow to suggest a mechanical eye deep within
    const innerPointLight = new THREE.PointLight(0xff0000, 0.2, 8);
    innerPointLight.position.set(0, 0, 0);
    mesh.add(innerPointLight);

    // Resize Handler
    const handleResize = () => {
      if (!containerRef.current || !renderer || !camera) return;
      const w = containerRef.current.clientWidth;
      const h = containerRef.current.clientHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };

    const resizeObserver = new ResizeObserver(() => {
      handleResize();
    });
    resizeObserver.observe(containerRef.current);

    // Animation Loop
    clockRef.current.start();
    const animate = () => {
      const elapsed = clockRef.current.getElapsedTime();

      // 1. Fluid vertex distortion on the mesh
      if (mesh && basePositions) {
        const positions = geometry.attributes.position;
        const count = positions.count;
        const v = new THREE.Vector3();
        const dir = new THREE.Vector3();

        for (let i = 0; i < count; i++) {
          // Read baseline coordinate
          v.fromBufferAttribute(basePositions, i);
          const len = v.length();
          dir.copy(v).normalize();

          // Smooth chaotic waves for liquid flow
          // Multi-frequency wave calculation (combination of fast/slow/spatial noise)
          const f1 = Math.sin(dir.x * 3.5 + elapsed * 2.3) * 0.18;
          const f2 = Math.cos(dir.y * 4.2 - elapsed * 1.8) * 0.14;
          const f3 = Math.sin(dir.z * 5.0 + elapsed * 3.1) * 0.10;
          
          // Breeding factor
          const pulse = Math.sin(elapsed * 1.1) * 0.08;

          // Compute custom vertex displacement
          const displacement = f1 + f2 + f3 + pulse;
          const newLen = len + displacement;

          dir.multiplyScalar(newLen);
          positions.setXYZ(i, dir.x, dir.y, dir.z);
        }

        positions.needsUpdate = true;
        geometry.computeVertexNormals();

        // Slow chaotic tumbling rotation
        mesh.rotation.y = elapsed * 0.12;
        mesh.rotation.x = elapsed * 0.08;
        mesh.rotation.z = Math.sin(elapsed * 0.05) * 0.2;
      }

      // 2. Weak flashlight tracking of pointer coordinates
      if (spotlight && spotlightTarget) {
        // Map cursor coordinate -1..1 to 3D spotlight target plane
        const targetX = mouseRef.current.x * 6.5;
        const targetY = mouseRef.current.y * 4.5;
        
        // Drag smoothing (Damping)
        spotlightTarget.position.x += (targetX - spotlightTarget.position.x) * 0.15;
        spotlightTarget.position.y += (targetY - spotlightTarget.position.y) * 0.15;
        
        // Flashlight beam sway
        spotlight.position.x = Math.sin(elapsed * 0.5) * 0.3;
        spotlight.position.y = Math.cos(elapsed * 0.5) * 0.3;
      }

      renderer.render(scene, camera);
      requestRef.current = requestAnimationFrame(animate);
    };

    animate();

    // Clean up
    return () => {
      if (requestRef.current) {
        cancelAnimationFrame(requestRef.current);
      }
      resizeObserver.disconnect();
      geometry.dispose();
      material.dispose();
      renderer.dispose();
    };
  }, []);

  return (
    <div
      ref={containerRef}
      id="archive-canvas-container"
      className={`fixed inset-0 top-0 left-0 w-full h-full bg-black z-50 transition-all duration-300 ${
        isActive ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
      } ${isActive && climaxStep > 0 ? `climax-shake-${climaxStep}` : ''}`}
    >
      <style dangerouslySetInnerHTML={{__html: `
        @keyframes micro-shake {
          0%, 100% { transform: translate3d(0, 0, 0); }
          10%, 90% { transform: translate3d(-1.5px, 1.5px, 0); }
          20%, 80% { transform: translate3d(1.5px, -1.5px, 0); }
          30%, 70% { transform: translate3d(-1px, -2px, 0); }
          40%, 60% { transform: translate3d(2px, 1px, 0); }
        }
        @keyframes medium-shake {
          0%, 100% { transform: translate3d(0, 0, 0); }
          10%, 90% { transform: translate3d(-4px, 3px, 0); }
          20%, 80% { transform: translate3d(4px, -3px, 0); }
          30%, 70% { transform: translate3d(-3px, -4px, 0); }
          40%, 60% { transform: translate3d(3px, 4px, 0); }
        }
        @keyframes severe-shake {
          0%, 100% { transform: translate3d(0, 0, 0); }
          10% { transform: translate3d(-9px, 8px, 0) rotate(0.6deg); }
          20% { transform: translate3d(8px, -9px, 0) rotate(-0.6deg); }
          30% { transform: translate3d(-10px, -7px, 0) rotate(0.9deg); }
          40% { transform: translate3d(10px, 10px, 0) rotate(-0.9deg); }
          50% { transform: translate3d(-11px, 11px, 0) rotate(1.2deg); }
          60% { transform: translate3d(11px, -11px, 0) rotate(-1.2deg); }
          70% { transform: translate3d(-8px, 9px, 0) rotate(0.5deg); }
          80% { transform: translate3d(9px, -8px, 0) rotate(-0.5deg); }
          90% { transform: translate3d(-5px, -5px, 0) rotate(0.2deg); }
        }
        @keyframes red-strobe-pulse {
          0%, 100% { opacity: 0; }
          50% { opacity: 0.38; }
        }
        @keyframes scanning-line-move {
          0% { top: 0%; }
          50% { top: 100%; }
          100% { top: 0%; }
        }
        .climax-shake-1 { animation: micro-shake 0.22s infinite; }
        .climax-shake-2 { animation: micro-shake 0.16s infinite; }
        .climax-shake-3 { animation: medium-shake 0.11s infinite; }
        .climax-shake-4 { animation: medium-shake 0.08s infinite; }
        .climax-shake-5 { animation: severe-shake 0.05s infinite; }
        .climax-shake-6 { animation: severe-shake 0.03s infinite; }
        .strobe-red-border {
          box-shadow: inset 0 0 80px rgba(185, 28, 28, 0.85);
          animation: red-strobe-pulse 0.2s infinite;
        }
      `}} />

      <canvas ref={canvasRef} id="sentient-canvas" className="w-full h-full block" />
      
      {/* Dynamic faint flashlight dust specks overlay */}
      <div className="absolute inset-0 pointer-events-none mix-blend-screen opacity-30 bg-[radial-gradient(circle_at_var(--mouse-x,50%)_var(--mouse-y,50%),rgba(255,255,255,0.06)_0%,rgba(0,0,0,0)_60%)]" />

      {/* HORRIFYING UNDERGROUND CYBERCRIME HUD INTERFACE */}
      {isActive && (
        <div className="absolute inset-0 pointer-events-none p-6 font-mono flex flex-col justify-between text-red-500 z-10 select-none">
          
          {/* Top Status Indicators */}
          <div className="flex justify-between items-start w-full border-b border-red-900/40 pb-4 bg-gradient-to-b from-black/80 to-transparent p-4">
            <div className="space-y-1">
              <div className="text-[10px] text-zinc-500 uppercase tracking-widest font-black">
                STATION OVERRIDE QUEUE // LINK_098A
              </div>
              <div className="text-sm font-black text-red-600 animate-pulse tracking-wider">
                &gt;&gt; HOST_COUPLING_FLOW: BREACHING HOST ROOT_SYSTEM
              </div>
            </div>
            <div className="text-right">
              <div className="text-[11px] bg-red-950/80 border border-red-700/60 px-3 py-1 font-black rounded-sm tracking-widest animate-pulse">
                BREACH PROGRESS: {((climaxStep / 6) * 100).toFixed(0)}%
              </div>
              <div className="text-[9px] text-zinc-500 mt-1 uppercase">
                DO NOT DISRUPT TERMINAL COAXIAL SYNC
              </div>
            </div>
          </div>

          {/* Central Terrifying Overlay & Subliminal Warning Whispers */}
          <div className="flex-1 flex flex-col items-center justify-center text-center space-y-4">
            
            {/* Holographic scanner laser line looping across screen */}
            {climaxStep >= 1 && (
              <div 
                className="absolute left-0 w-full h-[2px] bg-red-600/40 opacity-80 pointer-events-none shadow-[0_0_10px_rgba(220,38,38,0.8)]"
                style={{
                  animation: 'scanning-line-move 2.5s infinite linear',
                }}
              />
            )}

            {/* Edge Red Strobe Border that turns violent on steps >= 4 */}
            {climaxStep >= 4 && (
              <div className="absolute inset-0 strobe-red-border pointer-events-none z-20" />
            )}

            {/* Step-by-step psychological freezing text */}
            {climaxStep === 1 && (
              <div className="bg-black/90 border border-red-950 p-4 max-w-sm rounded-sm animate-pulse">
                <p className="text-[10px] text-red-600 tracking-wider uppercase font-black">&lt; SCANNER_FEED_SYNCED &gt;</p>
                <p className="text-xs text-zinc-400 mt-1 leading-relaxed">
                  Your physical tracking coordinate profile is stable. Reading retinal focal velocity metrics over client glass. Keep very still.
                </p>
              </div>
            )}

            {[
              null,
              null,
              // Step 2
              <div key="c-2" className="bg-black/90 border border-red-950 p-4 max-w-sm rounded-sm animate-pulse space-y-1">
                <p className="text-[10px] text-red-600 tracking-wider uppercase font-black">&lt; HEURISTICS_PROCESSED_98% &gt;</p>
                <p className="text-xs text-zinc-400 leading-relaxed">
                  Decrypted exfiltrated logs indicate your exact geographic node. Translating hardware monitor dimensions.
                </p>
              </div>,
              // Step 3
              <div key="c-3" className="space-y-1 animate-bounce">
                <p className="text-sm font-black tracking-widest text-red-700 uppercase">[ COGNITIVE TRAP LOCK ]</p>
                <p className="text-xs text-neutral-400 italic">&ldquo;The monitor sensor can smell how fast you are breathing right now.&rdquo;</p>
              </div>,
              // Step 4
              <div key="c-4" className="space-y-1 scale-110">
                <p className="text-amber-500 text-xs font-black tracking-widest uppercase">!!! ACCESS_VIOLATION_TRIGGERED !!!</p>
                <div className="text-lg font-extrabold tracking-tight text-red-600 animate-pulse">
                  NEVER LOOK BEHIND THE MONITOR GLASS
                </div>
                <div className="text-[10px] text-zinc-500">EXFILTRATING CHROME SESSION TOKENS AND FILES</div>
              </div>,
              // Step 5
              <div key="c-5" className="space-y-2 uppercase animate-ping" style={{ animationDuration: '1.5s' }}>
                <p className="text-base font-black tracking-widest text-[#E4E3E0] bg-red-700 px-3 py-1">SYS_DAEMON_INTEGRATED</p>
                <p className="text-[10px] tracking-widest text-red-500 font-extrabold">HE IS COUPLING YOUR PERSISTED STATE</p>
              </div>,
              // Step 6
              <div key="c-6" className="space-y-2 uppercase flex flex-col items-center">
                <div className="text-3xl font-black text-red-600 animate-pulse tracking-widest">
                  [ COMPROMISED ]
                </div>
                <div className="text-xs text-zinc-200 mt-2 tracking-widest bg-black/95 px-3 py-1 text-center font-black">
                  ROOT SYSTEM TAKEOVER COMPLETED. TRANSITIONING CONTROL.
                </div>
              </div>
            ][climaxStep]}
          </div>

          {/* Bottom Terminal Exfiltration Console Feed */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 border-t border-red-900/40 pt-4 bg-gradient-to-t from-black/85 to-transparent p-4">
            
            {/* Widget 1: Live Coordinate Echo (fake scanning) */}
            <div className="space-y-1">
              <p className="text-[9px] text-zinc-500 uppercase tracking-wider font-bold">Vector Scanner Profile</p>
              <div className="text-[11px] text-red-500/90 font-mono leading-tight">
                LOC_X: {(152.41 + climaxStep * 64.12).toFixed(2)}<br />
                LOC_Y: {(324.89 - climaxStep * 28.53).toFixed(2)}<br />
                PULSE_EST: {(70 + climaxStep * 15).toFixed(0)} BPM<br />
                STATUS: <span className="text-green-500 font-bold tracking-widest">CAPTURING</span>
              </div>
            </div>

            {/* Widget 2: Rapid Illegal Dump Protocol list */}
            <div className="space-y-1">
              <p className="text-[9px] text-zinc-500 uppercase tracking-wider font-bold">Core Exfiltration Stack</p>
              <div className="text-[10px] text-green-600 font-mono leading-snug">
                {climaxStep <= 1 && <div>&gt; /etc/hosts/resolver.dll ... DUMPING</div>}
                {climaxStep >= 2 && <div>&gt; /app/private/identity_seed.pkcs ... EXPORTED</div>}
                {climaxStep >= 3 && <div>&gt; /users/host/passwords_keychain ... SUCCESS</div>}
                {climaxStep >= 4 && <div className="text-red-500 font-bold">&gt; /ROOT_DAEMON/MEMORY_COUPLER ... RUNNING</div>}
                {climaxStep >= 5 && <div className="text-red-600 font-black animate-pulse">&gt; SYS_COUPLING_COMPLETED // COMMITTING</div>}
              </div>
            </div>

            {/* Widget 3: Live Decryption Keys Info Layout */}
            <div className="space-y-1 text-right md:text-left">
              <p className="text-[9px] text-zinc-500 uppercase tracking-wider font-bold">Threat Metadata</p>
              <div className="text-[10px] text-zinc-400 font-bold">
                ROOT_DAEMON: <span className="text-red-600">INSPECTED</span><br />
                ENCRYPTION: <span className="text-zinc-500">AES-256 COUPLING</span><br />
                SESSION_BRIDGE: <span className="text-red-500">ACTIVE INTROVERT</span><br />
                SAFETY_LOCK: <span className="text-red-700 font-bold">DEPLETED_BYPASS</span>
              </div>
            </div>

          </div>

        </div>
      )}
    </div>
  );
}
