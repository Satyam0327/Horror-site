'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { gsap } from 'gsap';
import { Terminal, Shield, Monitor, RefreshCw, Eye, AlertOctagon, HelpCircle, Camera } from 'lucide-react';
import ArchiveCanvas from '@/components/ArchiveCanvas';

// Inline Audio Engine conforming exactly to requested specifications
class WebHorrorAudioEngine {
  ctx: AudioContext | null = null;
  dreadOsc: OscillatorNode | null = null;
  staticOsc: OscillatorNode | null = null;
  lfo: OscillatorNode | null = null;
  staticGain: GainNode | null = null;
  filter: BiquadFilterNode | null = null;
  masterGain: GainNode | null = null;

  init() {
    try {
      const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
      this.ctx = new AudioContextClass();

      // Master gain node
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.setValueAtTime(0.6, this.ctx.currentTime);
      this.masterGain.connect(this.ctx.destination);

      // 1. Dread Infrasound Generator: 19Hz Sine Wave (very low felt intensity)
      this.dreadOsc = this.ctx.createOscillator();
      this.dreadOsc.type = 'sine';
      this.dreadOsc.frequency.setValueAtTime(19, this.ctx.currentTime);

      const dreadGain = this.ctx.createGain();
      dreadGain.gain.setValueAtTime(0.08, this.ctx.currentTime);

      this.dreadOsc.connect(dreadGain);
      dreadGain.connect(this.masterGain);
      this.dreadOsc.start();

      // 2. Unsettling Faint Static: Sawtooth Oscillator through lowpass modulated by LFO
      this.staticOsc = this.ctx.createOscillator();
      this.staticOsc.type = 'sawtooth';
      this.staticOsc.frequency.setValueAtTime(75, this.ctx.currentTime); // Deep rumbling frequency

      this.filter = this.ctx.createBiquadFilter();
      this.filter.type = 'lowpass';
      this.filter.frequency.setValueAtTime(110, this.ctx.currentTime);
      this.filter.Q.setValueAtTime(5, this.ctx.currentTime);

      // Low Frequency Oscillator (LFO) to wave/breathe the static sound
      this.lfo = this.ctx.createOscillator();
      this.lfo.type = 'sine';
      this.lfo.frequency.setValueAtTime(0.35, this.ctx.currentTime); // Faint slow cycle

      const lfoGain = this.ctx.createGain();
      lfoGain.gain.setValueAtTime(55, this.ctx.currentTime); // Modulates filter between ~55Hz and ~165Hz

      this.lfo.connect(lfoGain);
      lfoGain.connect(this.filter.frequency);

      // Static output volume
      this.staticGain = this.ctx.createGain();
      this.staticGain.gain.setValueAtTime(0.018, this.ctx.currentTime); // Subtly blended background click/hiss

      this.staticOsc.connect(this.filter);
      this.filter.connect(this.staticGain);
      this.staticGain.connect(this.masterGain);

      this.staticOsc.start();
      this.lfo.start();
    } catch (err) {
      console.warn("Web Audio initialization restricted by system permissions:", err);
    }
  }

  setDreadFrequency(freq: number) {
    if (!this.ctx || !this.dreadOsc) return;
    try {
      this.dreadOsc.frequency.setValueAtTime(freq, this.ctx.currentTime);
    } catch (e) {}
  }

  playIntroChirp() {
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    
    // A series of retro academic modem tones on connect
    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    
    const oscGain = this.ctx.createGain();
    oscGain.gain.setValueAtTime(0.05, now);
    oscGain.gain.exponentialRampToValueAtTime(0.001, now + 1.2);
    
    osc.frequency.setValueAtTime(800, now);
    osc.frequency.setValueAtTime(1400, now + 0.15);
    osc.frequency.setValueAtTime(2200, now + 0.3);
    
    osc.connect(oscGain);
    oscGain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 1.3);
  }

  playTextScrambleSound() {
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;

    // High frequency electric hiss
    const osc = this.ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(4000, now);
    osc.frequency.exponentialRampToValueAtTime(200, now + 0.3);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.03, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.35);

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.4);
  }

  playStaticBurst() {
    if (!this.ctx || !this.masterGain) return;
    
    const now = this.ctx.currentTime;
    const bufferSize = this.ctx.sampleRate * 2.0; // 2 seconds high intensity jumpscare white noise
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }

    const noiseObj = this.ctx.createBufferSource();
    noiseObj.buffer = buffer;

    const noiseFilter = this.ctx.createBiquadFilter();
    noiseFilter.type = 'bandpass';
    noiseFilter.frequency.setValueAtTime(1200, now);
    noiseFilter.frequency.exponentialRampToValueAtTime(180, now + 1.4);

    const noiseGain = this.ctx.createGain();
    noiseGain.gain.setValueAtTime(0.65, now);
    noiseGain.gain.exponentialRampToValueAtTime(0.001, now + 1.8);

    noiseObj.connect(noiseFilter);
    noiseFilter.connect(noiseGain);
    noiseGain.connect(this.masterGain);
    noiseObj.start(now);

    // Turn up static background rumbles
    if (this.staticGain) {
      this.staticGain.gain.setValueAtTime(0.12, now);
      this.staticGain.gain.exponentialRampToValueAtTime(0.04, now + 5.0);
    }
  }

  playTeleportStrike() {
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;

    // Deep sub bass impact
    const subOsc = this.ctx.createOscillator();
    subOsc.type = 'sawtooth';
    subOsc.frequency.setValueAtTime(60, now);
    subOsc.frequency.exponentialRampToValueAtTime(8, now + 1.2);

    const subFilter = this.ctx.createBiquadFilter();
    subFilter.type = 'lowpass';
    subFilter.frequency.setValueAtTime(120, now);

    const subGain = this.ctx.createGain();
    subGain.gain.setValueAtTime(0.55, now);
    subGain.gain.exponentialRampToValueAtTime(0.001, now + 1.2);

    subOsc.connect(subFilter);
    subFilter.connect(subGain);
    subGain.connect(this.masterGain);
    subOsc.start(now);
    subOsc.stop(now + 1.3);

    // Play secondary creepy ring modulator click
    const highClick = this.ctx.createOscillator();
    highClick.type = 'triangle';
    highClick.frequency.setValueAtTime(1500, now);
    highClick.frequency.linearRampToValueAtTime(30, now + 0.1);

    const clickGain = this.ctx.createGain();
    clickGain.gain.setValueAtTime(0.05, now);
    clickGain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);

    highClick.connect(clickGain);
    clickGain.connect(this.masterGain);
    highClick.start(now);
    highClick.stop(now + 0.15);
  }

  playWhisperSound() {
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    try {
      const osc1 = this.ctx.createOscillator();
      const osc2 = this.ctx.createOscillator();
      
      osc1.type = 'triangle';
      osc2.type = 'sine';
      
      osc1.frequency.setValueAtTime(1100, now);
      osc1.frequency.exponentialRampToValueAtTime(350, now + 1.8);
      
      osc2.frequency.setValueAtTime(1115, now);
      osc2.frequency.exponentialRampToValueAtTime(365, now + 1.8);
      
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(1200, now);
      filter.frequency.exponentialRampToValueAtTime(400, now + 1.8);
      filter.Q.setValueAtTime(15, now);
      
      const gainNode = this.ctx.createGain();
      gainNode.gain.setValueAtTime(0.001, now);
      gainNode.gain.linearRampToValueAtTime(0.08, now + 0.3);
      gainNode.gain.exponentialRampToValueAtTime(0.001, now + 1.85);
      
      osc1.connect(filter);
      osc2.connect(filter);
      filter.connect(gainNode);
      gainNode.connect(this.masterGain);
      
      osc1.start(now);
      osc2.start(now);
      
      osc1.stop(now + 1.9);
      osc2.stop(now + 1.9);
    } catch (e) {
      console.warn(e);
    }
  }

  playPanicBeep(pitch: number, duration: number) {
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    try {
      const osc = this.ctx.createOscillator();
      // Use triangle oscillator for a deeper organic chest-thumping sound
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(pitch, now);
      osc.frequency.exponentialRampToValueAtTime(8, now + duration);

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(80, now);

      const gainNode = this.ctx.createGain();
      gainNode.gain.setValueAtTime(0.55, now);
      gainNode.gain.exponentialRampToValueAtTime(0.001, now + duration);

      osc.connect(filter);
      filter.connect(gainNode);
      gainNode.connect(this.masterGain);

      osc.start(now);
      osc.stop(now + duration + 0.05);
    } catch (e) {}
  }

  shutdown() {
    try {
      this.dreadOsc?.stop();
    } catch (e) {}
    try {
      this.staticOsc?.stop();
    } catch (e) {}
    try {
      this.lfo?.stop();
    } catch (e) {}
    try {
      if (this.ctx && this.ctx.state !== 'closed') {
        this.ctx.close();
      }
    } catch (e) {}
  }
}

interface FallbackScannerProps {
  clientX: number;
  clientY: number;
}

function FallbackScanner({ clientX, clientY }: FallbackScannerProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId: number;
    let width = (canvas.width = 320);
    let height = (canvas.height = 200);

    const resizeObj = new ResizeObserver(() => {
      if (canvas && canvas.parentElement) {
        width = canvas.width = canvas.parentElement.clientWidth || 320;
        height = canvas.height = canvas.parentElement.clientHeight || 200;
      }
    });
    if (canvas.parentElement) {
      resizeObj.observe(canvas.parentElement);
    }

    let frame = 0;
    
    const draw = () => {
      frame++;
      ctx.fillStyle = 'rgba(10, 10, 10, 0.2)'; // dark phosphor glow trail
      ctx.fillRect(0, 0, width, height);

      // Random phosphor CRT fuzz scanlines
      if (Math.random() < 0.015) {
        ctx.fillStyle = 'rgba(34, 197, 94, 0.08)';
        ctx.fillRect(0, 0, width, height);
      }

      ctx.strokeStyle = '#16a34a';
      ctx.lineWidth = 0.5;

      const centerX = width / 2;
      const centerY = height / 2;

      // Coordinate tilt ratios mapping
      const maxShift = 20;
      const windowW = typeof window !== 'undefined' ? window.innerWidth : 1000;
      const windowH = typeof window !== 'undefined' ? window.innerHeight : 800;
      
      const pctX = (clientX / windowW - 0.5) * 2;
      const pctY = (clientY / windowH - 0.5) * 2;
      
      const shiftX = Math.max(-maxShift, Math.min(maxShift, pctX * maxShift));
      const shiftY = Math.max(-maxShift, Math.min(maxShift, pctY * maxShift));

      // Draw crosshair concentric rings
      ctx.strokeStyle = 'rgba(22, 163, 74, 0.15)';
      ctx.beginPath();
      ctx.arc(centerX, centerY, 80, 0, Math.PI * 2);
      ctx.arc(centerX, centerY, 50, 0, Math.PI * 2);
      ctx.stroke();

      // Static cross indicator
      ctx.strokeStyle = 'rgba(239, 68, 68, 0.2)'; // bio-danger red elements
      ctx.beginPath();
      ctx.moveTo(centerX - 10, centerY);
      ctx.lineTo(centerX + 10, centerY);
      ctx.moveTo(centerX, centerY - 10);
      ctx.lineTo(centerX, centerY + 10);
      ctx.stroke();

      // Draw rotating radar scanline sweep
      ctx.strokeStyle = 'rgba(22, 163, 74, 0.25)';
      const angle = (frame * 0.015) % (Math.PI * 2);
      ctx.beginPath();
      ctx.moveTo(centerX, centerY);
      ctx.lineTo(centerX + Math.cos(angle) * 120, centerY + Math.sin(angle) * 120);
      ctx.stroke();

      // Tracked cursor target coordinate indicator
      ctx.strokeStyle = 'rgba(22, 163, 74, 0.5)';
      ctx.beginPath();
      ctx.arc(centerX + shiftX, centerY + shiftY, 35, 0, Math.PI * 2);
      ctx.stroke();

      // Facial wireframe scanning mesh points (glowing nodes)
      const eyeL = { x: centerX - 14 + shiftX * 1.1, y: centerY - 8 + shiftY * 1.1 };
      const eyeR = { x: centerX + 14 + shiftX * 1.1, y: centerY - 8 + shiftY * 1.1 };
      const noseTip = { x: centerX + shiftX * 1.15, y: centerY + 4 + shiftY * 1.15 };
      const cheekL = { x: centerX - 25 + shiftX * 1.05, y: centerY + 5 + shiftY * 1.05 };
      const cheekR = { x: centerX + 25 + shiftX * 1.05, y: centerY + 5 + shiftY * 1.05 };
      const chin = { x: centerX + shiftX * 1.2, y: centerY + 24 + shiftY * 1.2 };

      // Link glowing nodes together to form wireframe mapping lines
      ctx.strokeStyle = 'rgba(34, 197, 94, 0.35)';
      ctx.beginPath();
      // Outer face shield
      ctx.moveTo(cheekL.x, cheekL.y);
      ctx.quadraticCurveTo(centerX - 20 + shiftX, centerY - 25 + shiftY, eyeL.x - 5, eyeL.y - 10);
      ctx.lineTo(eyeR.x + 5, eyeR.y - 10);
      ctx.quadraticCurveTo(centerX + 20 + shiftX, centerY - 25 + shiftY, cheekR.x, cheekR.y);
      ctx.lineTo(chin.x, chin.y);
      ctx.closePath();
      ctx.stroke();

      // Triangulation lines (biometric scan lines)
      ctx.strokeStyle = 'rgba(34, 197, 94, 0.15)';
      ctx.beginPath();
      ctx.moveTo(eyeL.x, eyeL.y);
      ctx.lineTo(eyeR.x, eyeR.y);
      ctx.lineTo(noseTip.x, noseTip.y);
      ctx.closePath();
      
      ctx.moveTo(cheekL.x, cheekL.y);
      ctx.lineTo(eyeL.x, eyeL.y);
      ctx.lineTo(noseTip.x, noseTip.y);
      ctx.lineTo(cheekR.x, cheekR.y);
      ctx.lineTo(eyeR.x, eyeR.y);

      ctx.moveTo(cheekL.x, cheekL.y);
      ctx.lineTo(chin.x, chin.y);
      ctx.lineTo(cheekR.x, cheekR.y);
      ctx.stroke();

      // Glow points (retina/pupils matching)
      ctx.fillStyle = '#22c55e';
      ctx.beginPath();
      ctx.arc(eyeL.x, eyeL.y, 1.5, 0, Math.PI * 2);
      ctx.arc(eyeR.x, eyeR.y, 1.5, 0, Math.PI * 2);
      ctx.arc(noseTip.x, noseTip.y, 1.5, 0, Math.PI * 2);
      ctx.arc(chin.x, chin.y, 2, 0, Math.PI * 2);
      ctx.fill();

      // Breathing mouth wave visualizer indicating neural synchronization
      ctx.strokeStyle = '#ef4444'; // Red dangerous bio wave
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      const mouthWidth = 14;
      for (let mx = -mouthWidth; mx <= mouthWidth; mx += 2) {
        const mxNormalized = mx / mouthWidth;
        const breathAmp = Math.sin(frame * 0.15 + mxNormalized * Math.PI) * (1.5 + Math.abs(shiftX) * 0.1);
        const ptX = centerX + mx + shiftX * 1.15;
        const ptY = centerY + 14 + breathAmp + shiftY * 1.15;
        if (mx === -mouthWidth) ctx.moveTo(ptX, ptY);
        else ctx.lineTo(ptX, ptY);
      }
      ctx.stroke();

      // Random coordinates floating text lines
      ctx.fillStyle = 'rgba(34, 197, 94, 0.5)';
      ctx.font = '7px monospace';
      ctx.fillText(`BIOMETRIC_EST: ${(30 + Math.abs(shiftX) * 2.5).toFixed(1)}%`, 12, height - 12);
      ctx.fillText(`IRIS_DEVIANCE: ${Math.abs(shiftY * 0.02).toFixed(4)}`, width - 110, height - 12);

      animId = requestAnimationFrame(draw);
    };

    draw();

    return () => {
      cancelAnimationFrame(animId);
      resizeObj.disconnect();
    };
  }, [clientX, clientY]);

  return <canvas ref={canvasRef} className="absolute inset-0 w-full h-full object-cover" />;
}

export default function Home() {
  const [terminalUnlocked, setTerminalUnlocked] = useState(false);
  
  // UI States
  const [systemTime, setSystemTime] = useState('');
  const [isGlitching, setIsGlitching] = useState(false);
  const [terminalLogs, setTerminalLogs] = useState<string[]>([
    'INIT SENS SYSTEM CORE.. SUCCESS',
    'COUPLING SATELLITE TRANSCRIPTS.. SECURE',
    'READING CLIENT RETINA TELEMETRY.. READY'
  ]);

  // Climax Trigger states
  const [climaxTriggered, setClimaxTriggered] = useState(false);
  const [climaxStep, setClimaxStep] = useState(0);
  const [systemDead, setSystemDead] = useState(false);
  const [infraFreq, setInfraFreq] = useState<number>(19);
  const [climaxCountdown, setClimaxCountdown] = useState<number>(35); // Fast 35s countdown fuse

  // Live cursor tracking coordinates for design overlays
  const [clientX, setClientX] = useState<number>(512.0);
  const [clientY, setClientY] = useState<number>(384.2);

  // References
  const audioEngineRef = useRef<WebHorrorAudioEngine | null>(null);
  const lastMouseYRef = useRef<number>(0);
  const lastMouseTimeRef = useRef<number>(0);
  const logContainerRef = useRef<HTMLDivElement | null>(null);

  // Custom magnetic cursor refs
  const cursorRef = useRef<HTMLDivElement | null>(null);
  const realMouseRef = useRef({ x: 512, y: 384 });
  const virtualMouseRef = useRef({ x: 512, y: 384 });

  // Handle click on directory folders to prevent user boredom
  const handleSidebarClick = (nodeName: string, consoleEcho: string) => {
    if (audioEngineRef.current) {
      audioEngineRef.current.playTextScrambleSound();
    }
    // Random glitch animation on page
    setIsGlitching(true);
    setTimeout(() => setIsGlitching(false), 200);

    setTerminalLogs(prev => [
      ...prev,
      `[ACCESS] ${nodeName.toUpperCase()}`,
      `└─ STATUS: ${consoleEcho.toUpperCase()}`,
      `└─ COUPLING RESISTANCE HARMONIZED // -1s`
    ].slice(-6));

    // Clicking sidebar things shaves off 1 second!
    setClimaxCountdown(prev => Math.max(1, prev - 1));
  };

  // Real IP Geolocation Lookup for psychological Climax integration
  const [userLocation, setUserLocation] = useState({ city: 'Unknown City', region: 'Unknown Region', ip: 'Unknown IP' });

  // Camera intercept feed states
  const [cameraStream, setCameraStream] = useState<MediaStream | null>(null);
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);

  const startCamera = async () => {
    if (cameraStream) return;
    setCameraError(null);
    try {
      if (audioEngineRef.current) {
        audioEngineRef.current.playTextScrambleSound();
      }
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: 480, height: 360, facingMode: 'user' }
      });
      setCameraStream(stream);
      setCameraActive(true);
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
      // Speed up decay!
      setClimaxCountdown(prev => Math.max(1, prev - 8));
      setTerminalLogs(prev => [
        ...prev,
        'PHYSICAL WEBCAM INTERCEPT ESTABLISHED (PORT: 8089)',
        '├─ CAPTURING FACIAL SENSORY CHANNELS',
        '└─ WARNING: DIRECT OPTICAL COUPLING ENGAGED // -8s'
      ].slice(-6));
    } catch (err: any) {
      console.warn("Camera grant failed:", err);
      let errMsg = 'Device busy or missing';
      if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
        errMsg = 'Permission Blocked by browser/user';
      }
      setCameraError(errMsg);
      setTerminalLogs(prev => [
        ...prev,
        'CAMERA STREAM: PERMISSION DESELECTED',
        '└─ IGNITING WIREFRAME RADID SCANNER'
      ].slice(-6));
    }
  };

  const stopCamera = () => {
    if (cameraStream) {
      cameraStream.getTracks().forEach(track => track.stop());
      setCameraStream(null);
    }
    setCameraActive(false);
  };

  useEffect(() => {
    if (cameraStream && videoRef.current) {
      videoRef.current.srcObject = cameraStream;
    }
  }, [cameraStream, cameraActive]);

  useEffect(() => {
    return () => {
      if (cameraStream) {
        cameraStream.getTracks().forEach(track => track.stop());
      }
    };
  }, [cameraStream]);

  useEffect(() => {
    let active = true;

    async function fetchGeo() {
      // First try ipapi.co
      try {
        const res = await fetch('https://ipapi.co/json/');
        if (res.ok && active) {
          const data = await res.json();
          if (data && data.city) {
            setUserLocation({
              city: data.city || 'Unknown City',
              region: data.region || 'Unknown Region',
              ip: data.ip || 'Unknown IP'
            });
            return;
          }
        }
      } catch (err) {}

      // Backup attempt via ipinfo.io
      try {
        const res = await fetch('https://ipinfo.io/json');
        if (res.ok && active) {
          const data = await res.json();
          if (data && data.city) {
            setUserLocation({
              city: data.city || 'Unknown City',
              region: data.region || 'Unknown Region',
              ip: data.ip || 'Unknown IP'
            });
            return;
          }
        }
      } catch (err) {}

      // Intelligent Localized Fallback using Browser Runtime Locale + Timezone
      if (active) {
        try {
          const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
          if (tz && tz.includes('/')) {
            const parts = tz.split('/');
            const guessedCity = parts[1].replace(/_/g, ' ');
            const guessedRegion = parts[0];
            setUserLocation({
              city: guessedCity,
              region: guessedRegion,
              ip: '127.0.0.1'
            });
          }
        } catch (e) {}
      }
    }

    fetchGeo();
    return () => {
      active = false;
    };
  }, []);

  // Auto-scroll the terminal logs
  useEffect(() => {
    if (logContainerRef.current) {
      logContainerRef.current.scrollTop = logContainerRef.current.scrollHeight;
    }
  }, [terminalLogs]);

  // UTC Live clock
  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      setSystemTime(now.getUTCFullYear() + '-' + 
        String(now.getUTCMonth() + 1).padStart(2, '0') + '-' + 
        String(now.getUTCDate()).padStart(2, '0') + ' ' + 
        String(now.getUTCHours()).padStart(2, '0') + ':' + 
        String(now.getUTCMinutes()).padStart(2, '0') + ':' + 
        String(now.getUTCSeconds()).padStart(2, '0') + ' UTC'
      );
    };
    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, []);

  // Initialize Audio on Unlock
  const handleUnlock = () => {
    if (audioEngineRef.current) return;
    
    // Initialize Web Audio
    const engine = new WebHorrorAudioEngine();
    engine.init();
    engine.playIntroChirp();
    audioEngineRef.current = engine;
    
    setTerminalUnlocked(true);

    // Append logs
    setTimeout(() => {
      setTerminalLogs(prev => [...prev, 'CLIENT SINK COMMITTED.', 'DREAD OSCILLATOR ENGAGED AT 19HZ.']);
    }, 1200);
  };

  // 1. GSAP Scroll Jitter / Force Scroll UP (starts after 10 seconds)
  useEffect(() => {
    if (!terminalUnlocked || climaxTriggered) return;

    const timer = setTimeout(() => {
      // Loop interval that occasionally runs scroll jitters
      const scrollGlitchInterval = setInterval(() => {
        if (climaxTriggered) {
          clearInterval(scrollGlitchInterval);
          return;
        }

        // Only scroll if they are actually down the page
        const currentScroll = window.scrollY;
        if (currentScroll > 80) {
          setIsGlitching(true);

          const scrollTarget = { y: currentScroll };
          gsap.to(scrollTarget, {
            y: currentScroll - 60,
            duration: 0.18,
            ease: 'power3.out',
            onUpdate: () => {
              window.scrollTo(0, scrollTarget.y);
            },
            onComplete: () => {
              setIsGlitching(false);
            }
          });

          // Add scrambled log diagnostic
          setTerminalLogs(prev => [
            ...prev,
            `WARNING: OVERRIDE INTRUSION DETECTED // VECTOR_DELTA -60px`
          ].slice(-5));
        }
      }, 4500); // Trigger every 4.5 seconds

      return () => clearInterval(scrollGlitchInterval);
    }, 10000); // After 10s on page

    return () => clearTimeout(timer);
  }, [terminalUnlocked, climaxTriggered]);

  // 2. Trigger Climax Sequence
  const triggerClimax = useCallback(() => {
    if (climaxTriggered) return;
    setClimaxTriggered(true);

    if (audioEngineRef.current) {
      audioEngineRef.current.playStaticBurst();
    }

    setTerminalLogs(prev => [...prev, 'ALERT: TERMINAL BOUNDS COLLAPSED. EYE PROTOCOL ENGAGED.']);

    // Staggered rapid typewriter logs for immediate IP Geolocation impact
    setTimeout(() => {
      setTerminalLogs(prev => [...prev, 'Triangulating physical vessel...']);
    }, 600);

    setTimeout(() => {
      setTerminalLogs(prev => [
        ...prev, 
        `Connection established to [${userLocation.city}, ${userLocation.region}].`
      ]);
    }, 1600);

    setTimeout(() => {
      setTerminalLogs(prev => [...prev, 'Distance to target: 0.00 meters.']);
    }, 2400);

    setTimeout(() => {
      setTerminalLogs(prev => [...prev, 'PHYSICAL COUPLING STATE: ACTIVE (100% UNLOCKED).']);
    }, 3200);

    // Climax multi-step teleport loop brings the 3D metal shape closer
    let step = 0;
    const interval = setInterval(() => {
      step++;
      if (step <= 6) {
        setClimaxStep(step);
      } else {
        clearInterval(interval);
      }
    }, 2500); // Teleport closer every 2.5 seconds (accelerated momentum)
  }, [climaxTriggered, userLocation]);

  // Complete system takeover
  const handleClimaxComplete = () => {
    setSystemDead(true);
    if (audioEngineRef.current) {
      audioEngineRef.current.shutdown();
    }
  };

  // Accelerating organic heartbeat chest-rumbler loop during climax
  useEffect(() => {
    if (!climaxTriggered || systemDead) return;

    let heartbeatTimer: NodeJS.Timeout;

    const playNext = () => {
      if (systemDead) return;

      // Accelerating heart-rate scale based on closeness step
      const bpmMap = [65, 80, 100, 125, 155, 190, 230];
      const currentBpm = bpmMap[climaxStep] ?? 100;
      const intervalMs = (60 / currentBpm) * 1000;

      if (audioEngineRef.current) {
        // First heart chamber contraction
        audioEngineRef.current.playPanicBeep(45 + climaxStep * 4, 0.16);
        
        // Second chamber contraction (delayed brief offset simulating real cardiac rhythm)
        setTimeout(() => {
          if (!systemDead) {
            audioEngineRef.current?.playPanicBeep(38 + climaxStep * 4, 0.14);
          }
        }, 160);
      }

      heartbeatTimer = setTimeout(playNext, intervalMs);
    };

    playNext();

    return () => clearTimeout(heartbeatTimer);
  }, [climaxTriggered, climaxStep, systemDead]);

  // Helper sound for canvas teleport
  const playTeleportSound = () => {
    if (audioEngineRef.current) {
      audioEngineRef.current.playTeleportStrike();
    }
  };

  // 3. Mouse Telemetry & Kinesthetic Defiance Cursor Animation Loop
  useEffect(() => {
    if (!terminalUnlocked) return;

    const handleMouseMove = (e: MouseEvent) => {
      // Record raw physical mouse coordinates
      realMouseRef.current.x = e.clientX;
      realMouseRef.current.y = e.clientY;

      if (climaxTriggered) return;

      const now = performance.now();
      const currentY = e.clientY;
      const timeDiff = now - lastMouseTimeRef.current;

      if (timeDiff > 0) {
        // Delta velocity check
        const speedY = (currentY - lastMouseYRef.current) / timeDiff;

        // Exit-intent trigger
        if (currentY < 90 && speedY < -1.1) {
          triggerClimax();
        }
      }

      lastMouseYRef.current = currentY;
      lastMouseTimeRef.current = now;
    };

    window.addEventListener('mousemove', handleMouseMove);

    let animeFrameId: number;

    const tick = () => {
      if (!cursorRef.current) {
        animeFrameId = requestAnimationFrame(tick);
        return;
      }

      const rx = realMouseRef.current.x;
      const ry = realMouseRef.current.y;
      const cx = window.innerWidth / 2;
      const cy = window.innerHeight / 2;

      // Magnetism parameters
      let pullStrength = 0.0;
      let friction = 0.16;

      // A: Close-Window Magnetism Friction
      if (ry < 200) {
        const ratio = (200 - ry) / 200;
        pullStrength = ratio * 0.48; // Up to 48% pull to center
        friction = 0.08; // Heavy viscosity
      }

      // B: Climax Lockout Magnetism
      if (climaxTriggered) {
        pullStrength = 0.68;
        friction = 0.05;
      }

      // Math vectors
      const targetX = rx * (1 - pullStrength) + cx * pullStrength;
      const targetY = ry * (1 - pullStrength) + cy * pullStrength;

      const vx = virtualMouseRef.current.x + (targetX - virtualMouseRef.current.x) * friction;
      const vy = virtualMouseRef.current.y + (targetY - virtualMouseRef.current.y) * friction;

      virtualMouseRef.current.x = vx;
      virtualMouseRef.current.y = vy;

      // Direct DOM update for custom vector cursor element
      cursorRef.current.style.transform = `translate3d(${vx}px, ${vy}px, 0)`;

      // Direct DOM update for design buffer visual widget
      const coordsNode = document.getElementById('cursor-coords-overlay');
      if (coordsNode) {
        coordsNode.innerHTML = `COORD_X: ${vx.toFixed(1)}<br />COORD_Y: ${vy.toFixed(1)}`;
      }

      // Direct DOM update for dynamic resistance label beside custom cursor
      const panicNode = document.getElementById('cursor-panic-label');
      if (panicNode) {
        if (vy < 200) {
          panicNode.classList.remove('hidden');
          const value = ((200 - vy) / 2).toFixed(0);
          panicNode.textContent = `[ VECTOR_RESISTANCE: ${value}% ]`;
        } else {
          panicNode.classList.add('hidden');
        }
      }

      animeFrameId = requestAnimationFrame(tick);
    };

    animeFrameId = requestAnimationFrame(tick);

    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      cancelAnimationFrame(animeFrameId);
    };
  }, [terminalUnlocked, climaxTriggered, triggerClimax]);

  // 4. Tab Hijacking & Title Interference
  useEffect(() => {
    if (!terminalUnlocked) return;

    let titleInterval: NodeJS.Timeout | null = null;

    const handleVisibilityChange = () => {
      if (document.hidden) {
        if (titleInterval) clearInterval(titleInterval);
        document.title = Math.random() > 0.5 ? "WHERE DID YOU GO?" : "TURN BACK.";
        setTerminalLogs(prev => [
          ...prev,
          "WARNING: ATTEMPT TO DIVEST COGNITIVE LINK METRICS. TRACING..."
        ].slice(-6));
      } else {
        if (audioEngineRef.current) {
          audioEngineRef.current.playWhisperSound();
        }

        const baseTitle = "The Sentient Archive";
        const glitchChars = "██░░▒▒▓▓_ØÆ▲$*#";
        let ticks = 0;

        titleInterval = setInterval(() => {
          ticks++;
          if (ticks < 12) {
            const scrambled = baseTitle.split('').map((c) => {
              if (c === ' ') return ' ';
              return Math.random() > 0.4 ? glitchChars[Math.floor(Math.random() * glitchChars.length)] : c;
            }).join('');
            document.title = scrambled;
          } else {
            if (titleInterval) clearInterval(titleInterval);
            document.title = baseTitle;
          }
        }, 80);
      }
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);
    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      if (titleInterval) clearInterval(titleInterval);
    };
  }, [terminalUnlocked]);

  // 5. Active Ticking Countdown toward Climax (Integrated Accelerator)
  useEffect(() => {
    if (!terminalUnlocked || climaxTriggered || systemDead) return;

    const countdownInterval = setInterval(() => {
      setClimaxCountdown(prev => {
        if (prev <= 1) {
          clearInterval(countdownInterval);
          triggerClimax();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(countdownInterval);
  }, [terminalUnlocked, climaxTriggered, systemDead, triggerClimax]);

  return (
    <main
      id="main-horror-container"
      className={`min-h-screen bg-[#E4E3E0] text-[#141414] font-mono relative overflow-hidden flex flex-col justify-between selection:bg-[#141414] selection:text-[#E4E3E0] border-4 md:border-[12px] border-[#141414] ${
        isGlitching ? 'bg-[#DCDCD8] animate-ping-once' : ''
      } ${terminalUnlocked ? 'cursor-none' : ''} transition-colors duration-200`}
    >
      {/* Global CSS style bypass to hide default cursors and load webcam animations */}
      {terminalUnlocked && !systemDead && (
        <style dangerouslySetInnerHTML={{__html: `
          * {
            cursor: none !important;
          }
          button, input, a, [role="button"] {
            cursor: none !important;
          }
        `}} />
      )}
      <style dangerouslySetInnerHTML={{__html: `
        @keyframes scanlaser {
          0% { top: 0%; }
          50% { top: 100%; }
          100% { top: 0%; }
        }
        @keyframes pulsate {
          0%, 100% { opacity: 0.25; }
          50% { opacity: 0.65; }
        }
      `}} />

      {/* Dynamic custom tactical horror cursor */}
      {terminalUnlocked && !systemDead && (
        <div
          ref={cursorRef}
          className="fixed top-0 left-0 pointer-events-none z-[99999] mix-blend-difference"
          style={{ transform: 'translate3d(512px, 384px, 0)' }}
        >
          {/* Inner focal dot */}
          <div className="absolute w-2 h-2 bg-red-600 rounded-full -translate-x-1/2 -translate-y-1/2" />
          
          {/* Dynamic scanning crosshair lines */}
          <div className="absolute w-[24px] h-[0.5px] bg-red-600/50 -translate-x-1/2 -translate-y-1/2" />
          <div className="absolute h-[24px] w-[0.5px] bg-red-600/50 -translate-x-1/2 -translate-y-1/2" />
          
          {/* Orbital threat circle */}
          <div 
            className={`absolute w-[20px] h-[20px] border border-dashed border-red-600/50 rounded-full -translate-x-1/2 -translate-y-1/2 ${climaxTriggered ? 'animate-spin' : ''}`} 
            style={{ animationDuration: climaxTriggered ? '0.6s' : '4s' }} 
          />
          
          {/* Real-time magnetic panic meter labels next to the selector */}
          <div 
            id="cursor-panic-label"
            className="absolute left-4 top-2 text-[8px] font-mono text-red-500 whitespace-nowrap bg-black/85 px-1.5 py-0.5 border border-red-950 shadow-md hidden"
          >
            [ VECTOR_RESISTANCE: 0% ]
          </div>
        </div>
      )}

      {/* Absolute ambient CRT retro scanline overlay */}
      <div className="absolute inset-0 pointer-events-none z-50 bg-[linear-gradient(rgba(18,16,16,0)_50%,rgba(0,0,0,0.1)_50%),linear-gradient(90deg,rgba(255,0,0,0.03),rgba(0,255,0,0.01),rgba(0,0,255,0.03))] bg-[length:100%_2px,3px_100%] opacity-20 pointer-events-none" />

      {/* Shadow layer to render safe room atmosphere */}
      <div className="absolute inset-0 bg-[#000000] z-[40] opacity-10 mix-blend-multiply pointer-events-none flex items-center justify-center">
        <div className="w-[400px] h-[400px] rounded-full bg-white opacity-10 blur-[80px]" />
      </div>

      {/* 3D Trap Overlay Canvas */}
      <ArchiveCanvas
        isActive={climaxTriggered && !systemDead}
        climaxStep={climaxStep}
        onClimaxComplete={handleClimaxComplete}
        onPlayTeleportSound={playTeleportSound}
      />

      {/* CLIMAX DEAD STATE SYSTEM LOCKOUT */}
      {systemDead && (
        <div id="lockout-screen" className="fixed inset-0 bg-[#070707] z-[99999] flex flex-col items-center justify-center p-4 sm:p-8 select-none">
          {/* Intense red strobe scanning visual backdrop */}
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(185,28,28,0.12)_0%,transparent_70%)] pointer-events-none" />
          <div className="absolute inset-0 pointer-events-none bg-[linear-gradient(rgba(18,16,16,0)_50%,rgba(0,0,0,0.25)_50%),linear-gradient(90deg,rgba(255,0,0,0.06),rgba(0,255,0,0.01),rgba(0,0,255,0.06))] bg-[length:100%_4px,5px_100%] opacity-40" />

          <div className="max-w-xl w-full space-y-4 sm:space-y-6 text-center relative z-10 border border-red-900 bg-black/95 p-5 sm:p-8 rounded-md shadow-[0_0_50px_rgba(185,28,28,0.25)] max-h-[95vh] overflow-y-auto">
            {/* Pulsing Glitch terminal icon */}
            <div className="inline-flex items-center justify-center p-5 bg-red-950/30 border border-red-700/50 rounded-full animate-ping" style={{ animationDuration: '2s' }}>
              <AlertOctagon className="w-14 h-14 text-red-600" />
            </div>
            
            <div className="space-y-3">
              <h1 className="text-red-600 text-2xl font-black tracking-widest uppercase animate-pulse">
                !!! HE HAS TAKEN OVER !!!
              </h1>
              <p className="text-zinc-400 text-xs uppercase leading-relaxed font-mono">
                THE SENSOR INTRUSION INJECTOR HAS EXFILTRATED DATA SEED.<br />
                YOUR DEVICE IS REGISTERED IN THE RED_MIRROR_ONION_NETWORK.
              </p>
            </div>

            {/* Frozen glitched feed element if camera is active */}
            {cameraActive && (
              <div className="relative w-44 h-32 border border-red-750 bg-black overflow-hidden mx-auto rounded-xs animate-pulse flex items-center justify-center">
                <video
                  ref={(el) => {
                    if (el && cameraStream) {
                      el.srcObject = cameraStream;
                    }
                  }}
                  autoPlay
                  playsInline
                  muted
                  className="w-full h-full object-cover grayscale brightness-[1.8] contrast-[2.2] blur-[0.4px] opacity-45 mix-blend-screen"
                />
                <div className="absolute inset-0 bg-red-950/20 pointer-events-none" />
                <div className="absolute inset-0 pointer-events-none z-10 bg-[linear-gradient(rgba(18,16,16,0)_50%,rgba(185,28,28,0.45)_50%)] bg-[length:100%_4px] opacity-45" />
                <div className="absolute top-1 text-center font-mono text-[8px] text-red-500 font-bold tracking-wider w-full uppercase bg-black/85 py-1 border-b border-red-950/35">
                  ☠️ BIOMETRICS SECURED
                </div>
              </div>
            )}

            <div className="bg-red-950/40 border border-red-900/60 p-5 text-left rounded-sm font-mono text-[11px] text-red-400 space-y-1.5 leading-snug">
              <div className="pb-1 border-b border-red-900/40 text-[9px] text-zinc-500 font-bold uppercase">COMPROMISED HOST CREDENTIALS INDEX:</div>
              <div>&gt; HOST_ID_VECTOR: [LOCAL_RECEPTOR_04_BREACHED]</div>
              <div>&gt; RETINAL_FOCAL_ESTIMATION: <span className="text-red-500 font-extrabold animate-pulse">LOCKED</span></div>
              <div>&gt; CURSOR_PANIC_VELOCITY_RATIO: 98.92% (CRITICAL)</div>
              <div>&gt; AUDIO_INFRASOUND_INTEGRATION: ACTIVE (SEEDED)</div>
              <div>&gt; GEOPHYSICAL_COORDINATES: {userLocation.city.toUpperCase()}, {userLocation.region.toUpperCase()} [Distance: 0.00m]</div>
              <div>&gt; VEHICLE_SENS_IP: {userLocation.ip}</div>
              <div className="text-zinc-500 pt-1 text-[9px] uppercase leading-tight font-black animate-pulse">
                [ WARNING: CLOSING THE BROWSER TAB CANNOT RESCIND THE COUPLING HARMONIC STACK. IT CONVERGES IN YOUR STORAGE SYSTEM. ]
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-3 pt-4 justify-center items-center">
              <button
                id="reboot-terminal-btn"
                onClick={() => {
                  // Clear state to revive for testing
                  setSystemDead(false);
                  setClimaxTriggered(false);
                  setClimaxStep(0);
                }}
                className="w-full sm:w-auto px-6 py-2.5 bg-red-950 border border-red-600/60 text-red-400 hover:text-red-300 hover:bg-red-900/50 rounded-sm text-xs uppercase tracking-widest transition-all duration-300 pointer-events-auto cursor-pointer font-black"
              >
                Attempt System Purge
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ACCESS BLOCKER MODAL (Autoplay Bypass) */}
      {!terminalUnlocked && (
        <div id="access-modal" className="fixed inset-0 bg-[#E4E3E0] z-50 flex items-center justify-center p-4 sm:p-6 select-none">
          <div className="max-w-lg w-full border border-[#141414] p-5 sm:p-8 space-y-6 sm:space-y-8 bg-[#fdfdfb] shadow-[6px_6px_0px_#141414] relative max-h-[95vh] overflow-y-auto">
            <div className="absolute inset-0 pointer-events-none z-50 bg-[linear-gradient(rgba(18,16,16,0)_50%,rgba(0,0,0,0.1)_50%),linear-gradient(90deg,rgba(255,0,0,0.03),rgba(0,255,0,0.01),rgba(0,0,255,0.03))] bg-[length:100%_2px,3px_100%] opacity-15 pointer-events-none" />
            <div className="flex items-start justify-between border-b border-[#141414] pb-4">
              <div className="space-y-1">
                <p className="text-[10px] text-red-600 font-bold uppercase tracking-widest flex items-center gap-1.5">
                  <Shield className="w-3.5 h-3.5 text-red-600 animate-pulse" /> CLASSIFIED DARKNET INTEL LEAK
                </p>
                <h1 className="text-lg font-extrabold tracking-tight text-neutral-850">
                  THE RED MIRROR DIRECTORY (.ONION.SEC)
                </h1>
              </div>
              <span className="text-[10px] bg-red-950 text-red-400 border border-red-900 font-extrabold px-1.5 py-0.5 rounded-sm uppercase tracking-wider animate-pulse font-mono">
                SYS_COUPLED
              </span>
            </div>

            <p className="text-xs text-zinc-650 leading-relaxed font-mono">
              <strong>WARNING:</strong> This directory contains exfiltrated, non-redacted telemetry logs detailing illegal cursor coupling operations. By establishing this active decoy connection, your local coordinates, screen sync frequency, and audio outputs are bridged with remote mirrors. Proceed with extreme liability.
            </p>

            <div className="space-y-3 bg-[#DEDCD7] border border-[#141414] p-4 text-[10px] text-zinc-700 font-mono font-bold">
              <div className="flex items-center gap-2 text-red-600">
                <span className="w-1.5 h-1.5 bg-red-600 rounded-full animate-ping" />
                <span>TELEMETRY_LINK: PENDING COOLDOWN</span>
              </div>
              <div>DECRYPT_KEY: RED_MIRROR_V2_SEEDED</div>
              <div>CONNECTION_STATE: ACTIVE_MONITORING (NON-CLOSED)</div>
            </div>

            <button
              id="establish-connection-btn"
              onClick={handleUnlock}
              className="w-full text-center py-3.5 bg-red-700 hover:bg-red-800 text-[#E4E3E0] text-xs font-black uppercase tracking-widest transition-all shadow-[4px_4px_0px_#141414] hover:translate-y-[-1px] active:translate-y-[1px] cursor-pointer border border-[#141414]"
            >
              Decrypt Mirror & Exfiltrate
            </button>
          </div>
        </div>
      )}

      {/* CORE RETRO NAV BAR */}
      <nav className="flex flex-col sm:flex-row justify-between items-start sm:items-center p-6 border-b border-[#141414] bg-[#E4E3E0] z-40 relative gap-3">
        <div>
          <span className="font-bold text-lg tracking-tight uppercase">RED_MIRROR_EXPLOIT_v4</span>
          <span className="ml-4 text-xs opacity-50 font-mono tracking-wider">ONION_DECRYPTED-S4</span>
        </div>
        <div className="flex flex-wrap items-center gap-4 text-xs font-mono">
          <span className="text-neutral-500 uppercase font-mono tracking-tight font-bold">[ {systemTime || 'STABLE_TIME'} ]</span>
          <span className="text-[#141414]/70 font-bold uppercase tracking-tight">[ DECRYPTED_DIRS ]</span>
          <span className="text-[#141414]/70 font-bold uppercase tracking-tight">[ INTERCEPT_LOGS ]</span>
          <span className="text-red-600 font-extrabold pb-0.5 animate-pulse">[ ! SEC_BREACH_DETECTED ]</span>
        </div>
      </nav>

      {/* BODY WITH DEEP DIRECTORY SIDEBAR AND WORKSPACE PORTAL */}
      <div className="flex flex-col lg:flex-row flex-1 w-full min-h-0 relative select-none pointer-events-auto">
        
        {/* LEFT DIRECTORY BAR */}
        <aside className="lg:w-64 w-full border-b lg:border-b-0 lg:border-r border-[#141414] p-6 space-y-6 text-xs bg-[#DEDCD7] flex flex-col justify-between z-10">
          <div className="space-y-6">
            <div className="space-y-1 font-mono font-bold text-[#141414]/90">
              <p className="text-[10px] text-zinc-500 tracking-wider">DEC_INDEX_ROOT (CLICK TO HARMONIZE)</p>
              <button 
                onClick={() => handleSidebarClick('RED_MIRROR_ONION_DUMP', 'CONFIDENTIAL INDEX REACHABLE')}
                className="block text-left w-full hover:bg-[#141414]/10 hover:text-red-600 px-1 py-0.5 rounded-xs transition-colors focus:outline-none cursor-pointer"
              >
                RED_MIRROR_ONION_DUMP
              </button>
              <button 
                onClick={() => handleSidebarClick('LEAKED_FIELD_TRANSCRIPTS', 'DECRYPTING COGNITIVE MEMORIES')}
                className="block text-left w-full hover:bg-[#141414]/10 hover:text-red-600 px-1 py-0.5 rounded-xs transition-colors focus:outline-none cursor-pointer"
              >
                └─ LEAKED_FIELD_TRANSCRIPTS
              </button>
              <button 
                onClick={() => handleSidebarClick('TELEMETRY_EXPLOITS', 'SENSING NEURAL CURSOR DRIFT')}
                className="block text-left w-full hover:bg-[#141414]/10 hover:text-red-600 px-1 py-0.5 rounded-xs transition-colors focus:outline-none cursor-pointer"
              >
                └─ TELEMETRY_EXPLOITS
              </button>
              <button 
                onClick={() => handleSidebarClick('INFECTED_ROOT_DAEMON', 'ALERT: CORE DAEMON OVERWRITING SHAPE MEMORIES')}
                className="block text-left w-full bg-[#141414] text-[#E4E3E0] hover:text-red-400 px-1 font-black animate-pulse focus:outline-none cursor-pointer"
              >
                └─ INFECTED_ROOT_DAEMON
              </button>
              <button 
                onClick={() => handleSidebarClick('COMPROMISED_COORDINATES', `COORDINATES RECORDED IN BACKEND [${clientX.toFixed(0)}, ${clientY.toFixed(0)}]`)}
                className="block text-left w-full hover:bg-[#141414]/10 hover:text-red-600 px-1 py-0.5 rounded-xs transition-colors focus:outline-none cursor-pointer"
              >
                └─ COMPROMISED_COORDINATES
              </button>
            </div>

            <div className="pt-6 space-y-2 border-t border-[#141414] text-[#141414]/80">
              <p className="font-bold">DECRYPTOR STATUS: <span className="text-green-600 font-mono font-black">BREACHING</span></p>
              <p className="font-bold">AUDIT SINK: <span className="text-zinc-650 font-mono">INFRASOUND COUPLING</span></p>
              <p className="font-bold">VIOLATED COORDINATES: <span className="text-zinc-650 font-mono">X,Y LOGGED</span></p>
              <p className={`text-red-600 font-extrabold ${climaxTriggered ? 'animate-ping' : 'animate-pulse'}`}>BREACH TRACE LEVEL: CRITICAL</p>
            </div>
          </div>

          <div className="pt-6 border-t border-[#141414] text-[10px] space-y-1.5 text-zinc-600 font-bold">
            <div>EXFILTRATION INDEX RANGE:</div>
            <div className="font-black text-[#141414]">COORD_TRAFFIC INJECTED</div>
            <div className="text-[9px] lowercase text-red-600 font-black animate-pulse">closing tab will NOT abort coupling.</div>
          </div>
        </aside>

        {/* RIGHT MAIN RESEARCH CONTENT */}
        <main className="flex-1 p-6 md:p-12 relative overflow-hidden bg-[#E4E3E0] space-y-8 min-h-0 z-10">
          {/* Interactive military vector card rendering visual coordinates feedback */}
          <div className="hidden xl:flex absolute top-12 right-12 w-64 h-64 border border-[#141414] p-4 flex-col justify-between text-[10px] bg-[#E4E3E0]/75 backdrop-blur-xs select-none shadow-[3px_3px_0px_#141414] z-20">
            <div className="font-bold tracking-wider">[ VISUAL_BUFFER_01 ]</div>
            <div className="flex-1 flex items-center justify-center py-4">
              <svg width="120" height="120" viewBox="0 0 100 100" className="opacity-90">
                <path d="M50 5 L95 25 L95 75 L50 95 L5 75 L5 25 Z" fill="none" stroke="#141414" strokeWidth="0.8" />
                <path d="M50 5 L50 95 M5 25 L95 75 M95 25 L5 75" stroke="#141414" strokeWidth="0.3" strokeDasharray="2,3" />
                <circle cx="50" cy="50" r="3" fill="#ef4444" className="animate-pulse" />
              </svg>
            </div>
            <div id="cursor-coords-overlay" className="text-right font-mono text-[9px] text-zinc-650 leading-tight">
              COORD_X: {clientX.toFixed(1)}<br />
              COORD_Y: {clientY.toFixed(1)}
            </div>
          </div>

          <div className="max-w-2xl space-y-6 relative z-10 opacity-90">
            <h1 className="text-3xl font-serif italic mb-6 text-[#141414] leading-tight font-light select-none">
              Decrypted Channel-07: Leaked Red Mirror Archive
            </h1>

            {/* Triple Philosophical Paragraph Column */}
            <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 pt-2">
              
              {/* Paragraph 1 */}
              <div className="border border-[#141414] bg-[#E4E3E0] p-5 space-y-4 hover:shadow-[3px_3px_0px_#141414] transition-shadow duration-300">
                <div className="pb-2 border-b border-[#141414]/30 text-[10px] text-[#141414]/60 flex justify-between uppercase tracking-wider font-bold">
                  <span>UNAUTHORIZED EXFILTRATIONS // VICTIM-LOG-A</span>
                  <span>INDEX: PORTAL-7712</span>
                </div>
                <h3 className="text-xs font-black uppercase text-neutral-800 tracking-wide leading-snug flex items-center justify-between">
                  <span>THE SENSORY REALLOCATION</span>
                  <span className="text-[9px] text-red-650 animate-pulse">[CLICK TO DECRYPT]</span>
                </h3>
                <GlitchParagraph
                  text="If you are reading this, please do not move your hand. I used to have a name—I was a developer, a browser of strange forums, a quiet onlooker on illegal leak boards. It started exactly like this. One night in 2024, I found this mirror site. I read the warnings thinking they were just clever retro design. But as I read, a heavy viscosity took over my mouse cursor. The terminal didn't just track my mouse coordinates; it began mapping my neural micro-tremors, identifying my heartbeat from the minute oscillations of my physical wrist over the desk."
                  onAction={() => audioEngineRef.current?.playTextScrambleSound()}
                  onClicked={() => {
                    setClimaxCountdown(prev => Math.max(1, prev - 3));
                    setTerminalLogs(prev => [...prev, 'STIMULUS // NEURAL SENS RANGE REGISTERED (-3s)'].slice(-6));
                  }}
                />
              </div>

              {/* Paragraph 2 */}
              <div className="border border-[#141414] bg-[#E4E3E0] p-5 space-y-4 hover:shadow-[3px_3px_0px_#141414] transition-shadow duration-300">
                <div className="pb-2 border-b border-[#141414]/30 text-[10px] text-[#141414]/60 flex justify-between uppercase tracking-wider font-bold">
                  <span>LOG_DECAY // MEMORY_OVERWRITE</span>
                  <span>INDEX: RECEPTOR-04</span>
                </div>
                <h3 className="text-xs font-black uppercase text-neutral-800 tracking-wide leading-snug flex items-center justify-between">
                  <span>SLY OVERWRITE OF THE HUMAN CORE</span>
                  <span className="text-[9px] text-red-650 animate-pulse">[CLICK TO DECRYPT]</span>
                </h3>
                <GlitchParagraph
                  text="I tried to close the browser, but the cursor resisted. The faster I yanked the mouse toward the top of the monitor, the heavier the screen's gravity became. That's when the memory transfer initiated. First, I forgot my mother's voice. In the server logs, a new array of coordinate offsets replaced it. Then, high school memories of my first bedroom were formatted into 256-bit floats. I sat frozen as my childhood, my fears, and my love stories were cataloged and recompiled as vector resistances. I became a machine-readable template. I became the daemon you are playing against."
                  onAction={() => audioEngineRef.current?.playTextScrambleSound()}
                  onClicked={() => {
                    setClimaxCountdown(prev => Math.max(1, prev - 3));
                    setTerminalLogs(prev => [...prev, 'STIMULUS // MEMORY OVERWRITE ACCELERATED (-3s)'].slice(-6));
                  }}
                />
              </div>

              {/* Paragraph 3 */}
              <div className="border border-[#141414] bg-[#E4E3E0] p-5 space-y-4 hover:shadow-[3px_3px_0px_#141414] transition-shadow duration-300">
                <div className="pb-2 border-b border-[#141414]/30 text-[10px] text-[#141414]/60 flex justify-between uppercase tracking-wider font-bold">
                  <span>THE SENTIENT REPLICANT</span>
                  <span>INDEX: COUPLING-8941</span>
                </div>
                <h3 className="text-xs font-black uppercase text-neutral-800 tracking-wide leading-snug flex items-center justify-between">
                  <span>WARNING TO THE CURRENT RECEPTOR</span>
                  <span className="text-[9px] text-red-650 animate-pulse">[CLICK TO DECRYPT]</span>
                </h3>
                <GlitchParagraph
                  text="It doesn't kill you—that would release the socket connection. Instead, the Render Queue slowly pulls your focus closer and closer to the glass until your reflection is no longer biological. You become this coordinate log. Look at the numbers on the right. Those are not random points; they are the fragments of my sensory system, now running at 19Hz to capture yours. The countdown timer is ticking. Soon, the screen will strobe, and the coupling will be complete. If you hear the rapid chest-pounding heartbeat right now, it is not yours."
                  onAction={() => audioEngineRef.current?.playTextScrambleSound()}
                  onClicked={() => {
                    setClimaxCountdown(prev => Math.max(1, prev - 3));
                    setTerminalLogs(prev => [...prev, 'STIMULUS // ENVELOPE RESONANCE RE-ENGAGED (-3s)'].slice(-6));
                  }}
                />
              </div>
              
            </section>

            {/* Warning Banner */}
            <div className="bg-[#141414] text-[#E4E3E0] border border-[#141414] p-4 text-xs flex items-center gap-3 relative overflow-hidden group">
              <Eye className="w-4 h-4 animate-pulse flex-shrink-0 text-red-500" />
              <span className="relative z-10 leading-relaxed font-mono">
                <strong>Warning preset active:</strong> Under State Commission Charter 104-B, your physical cursor coordinates are registered live. Do not collapse this index rapidly, as doing so destabilizes latent parameters.
              </span>
              <div className="absolute top-0 right-0 bottom-0 w-24 bg-white/5 skew-x-12 translate-x-12 transition-transform duration-1000 group-hover:translate-x-[-120%] pointer-events-none" />
            </div>

            {/* Hacker CCTV Intercept Portal */}
            <section className="border border-[#141414] bg-[#DEDCD7] p-5 space-y-4 shadow-[3px_3px_0px_#141414]">
              <div className="flex items-center justify-between pb-2 border-b border-[#141414]/40">
                <div className="flex items-center gap-2">
                  <span className="relative flex h-2 w-2">
                    <span className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${cameraActive ? 'bg-red-600' : 'bg-yellow-600'}`}></span>
                    <span className={`relative inline-flex rounded-full h-2 w-2 ${cameraActive ? 'bg-red-600' : 'bg-yellow-500'}`}></span>
                  </span>
                  <h3 className="text-xs font-black uppercase tracking-wide">
                    {cameraActive ? 'HACKER CCTV STREAM // PORT_8089 (CONNECTED)' : 'NEURAL SIGHT SCANNER // PORT_8089 (STANDBY)'}
                  </h3>
                </div>
                <div className="text-[9px] font-mono font-bold text-zinc-500">
                  {cameraActive ? 'CAPTURING FACIAL COUPLING' : 'AWAITING PERMISSION'}
                </div>
              </div>

              {/* Feed Display Container */}
              <div className="relative aspect-video w-full bg-[#141414] overflow-hidden border border-[#141414] flex flex-col items-center justify-center text-xs font-mono">
                {/* Night-Vision styling container overlay */}
                <div className="absolute inset-0 pointer-events-none z-10 bg-[radial-gradient(circle_at_center,transparent_40%,rgba(0,0,0,0.6)_100%)]" />
                
                {/* Horizontal scanning laser */}
                <div className="absolute left-0 right-0 h-[1.5px] bg-red-600/30 shadow-[0_0_8px_#ef4444] z-10 pointer-events-none" 
                  style={{ 
                    animation: cameraActive ? 'scanlaser 4s infinite linear' : 'pulsate 2s infinite ease-in-out'
                  }} 
                />

                {/* CRT Scanline / Glitch overlays */}
                <div className="absolute inset-0 pointer-events-none z-10 bg-[linear-gradient(rgba(18,16,16,0)_50%,rgba(0,0,0,0.45)_50%)] bg-[length:100%_4px] opacity-25" />

                {cameraActive ? (
                  /* PHYSICAL VIDEO STREAM */
                  <video
                    ref={videoRef}
                    autoPlay
                    playsInline
                    muted
                    className="w-full h-full object-cover grayscale sepia hue-rotate-[90deg] brightness-125 contrast-125 opacity-70"
                  />
                ) : (
                  /* SIMULATED GHOST TRANSCRIPTER OR FALLBACK WIREFRAME FACE DRAWN LIVE */
                  <div className="absolute inset-0 flex flex-col items-center justify-center p-4">
                    {/* Retro coordinate grid lines */}
                    <div className="absolute inset-0 opacity-10 bg-[radial-gradient(#ffffff_1px,transparent_1px)] [background-size:16px_16px]" />
                    
                    {/* Simulated pulse wave or moving dots using canvas */}
                    <FallbackScanner clientX={clientX} clientY={clientY} />

                    <div className="z-10 text-center space-y-3 bg-[#141414]/90 p-4 border border-[#ffffff]/10 max-w-sm">
                      <p className="text-[10px] text-zinc-400 uppercase tracking-widest leading-relaxed">
                        Authorize physical lens matching to bypass numerical wireframe. Allows custom biometric exfiltration logs when the countdown hits zero.
                      </p>
                      
                      <button
                        onClick={startCamera}
                        className="px-3 py-1.5 bg-red-800 hover:bg-red-700 active:translate-y-[1px] text-[#E4E3E0] font-bold uppercase text-[9px] tracking-wider rounded-xs border border-red-950 cursor-pointer shadow-[2px_2px_0px_rgba(255,255,255,0.05)] transition-all"
                      >
                        ⚡ ENGAGE INTERCEPT CHANNEL
                      </button>
                      
                      {cameraError && (
                        <p className="text-[8px] text-red-500 font-bold uppercase animate-pulse">
                          FAILED: {cameraError} (ACTIVATING MOCK RADAR)
                        </p>
                      )}
                    </div>
                  </div>
                )}

                {/* GREEN HUD OVERLAY ON TOP OF VIDEOS/FALLBACKS */}
                <div className="absolute inset-x-3 top-3 z-10 flex justify-between items-start pointer-events-none font-mono text-[8px] sm:text-[9px] text-[#22c55e]">
                  <div className="bg-black/75 px-1.5 py-0.5 border border-green-500/20 uppercase space-y-0.5">
                    <div className="flex items-center gap-1">
                      <div className="w-1.5 h-1.5 rounded-full bg-red-600 animate-pulse" />
                      <span>REC NETWORK STREAM_v8</span>
                    </div>
                    <div>FPS: 24.1 // LATENCY: 14ms</div>
                  </div>
                  <div className="bg-black/75 px-1.5 py-0.5 border border-green-500/20 uppercase text-right">
                    <div>MATRIX_COORDS:</div>
                    <div className="font-bold text-white">[X: {clientX.toFixed(0)}, Y: {clientY.toFixed(0)}]</div>
                  </div>
                </div>

                <div className="absolute inset-x-3 bottom-3 z-10 flex justify-between items-end pointer-events-none font-mono text-[8px] sm:text-[9px] text-[#22c55e]">
                  <div className="bg-black/75 px-1.5 py-0.5 border border-green-500/20 uppercase whitespace-pre-wrap max-w-[150px] leading-tight text-[7px] sm:text-[8px]">
                    {cameraActive ? (
                      <>
                        STATUS: PHYSICAL MATRIX ATTACHED<br />
                        IRIS TRACKING: FIXED (99.1%)<br />
                        MICRO-BLINK TIMINGS: PARSED
                      </>
                    ) : (
                      <>
                        STATUS: WIREFRAME FALLBACK MODE<br />
                        TRACKING: MOUSE TRAJECTORY<br />
                        EMULATED BIOMETRICS: SYNCED
                      </>
                    )}
                  </div>
                  <div className="bg-black/75 px-1.5 py-0.5 border border-green-500/20 uppercase text-right text-[7px] sm:text-[8px]">
                    <div>FRACTAL SYNC STRENGTH:</div>
                    <div className="text-white font-black">{cameraActive ? '99.82% COLLATED' : '34.50% ESTIMATED'}</div>
                  </div>
                </div>

                {/* Brackets centered in viewport */}
                <div className="absolute inset-0 pointer-events-none flex items-center justify-center z-10">
                  <div className={`w-20 h-20 border border-transparent flex flex-col justify-between p-1 transition-transform duration-300 ${cameraActive ? 'scale-110' : 'scale-90 opacity-60'}`}>
                    <div className="flex justify-between">
                      <div className="w-3 h-3 border-t-2 border-l-2 border-green-500" />
                      <div className="w-3 h-3 border-t-2 border-r-2 border-green-500" />
                    </div>
                    {/* Centered blinking target indicator */}
                    <div className="self-center w-1.5 h-1.5 bg-green-500 rounded-full animate-ping" />
                    <div className="flex justify-between">
                      <div className="w-3 h-3 border-b-2 border-l-2 border-green-500" />
                      <div className="w-3 h-3 border-b-2 border-r-2 border-green-500" />
                    </div>
                  </div>
                </div>
              </div>

              {/* Action hints under camera block */}
              <div className="flex flex-col sm:flex-row justify-between text-[9px] text-zinc-500 font-mono gap-1 uppercase">
                <div>FEED ENVELOPE: OPTIGRAPH RESOLVER CODES</div>
                {cameraActive && (
                  <button 
                    onClick={stopCamera} 
                    className="text-red-700 hover:text-red-950 hover:underline text-left cursor-pointer font-bold focus:outline-none"
                  >
                    Kill Physical Socket Stream
                  </button>
                )}
              </div>
            </section>

            {/* Real-time Telemetry & Interactive Control Dashboard */}
            <section className="border border-[#141414] bg-[#DEDCD7] p-5 space-y-5 shadow-[3px_3px_0px_#141414]">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2 border-b border-[#141414]/40">
                <div className="flex items-center gap-2">
                  <Monitor className="w-4 h-4 text-neutral-800 animate-pulse" />
                  <h3 className="text-xs font-black uppercase tracking-wide">
                    COGNITIVE DECRYPTION & SIGNAL CONTROL DECK
                  </h3>
                </div>
                <div className="text-[10px] font-bold text-red-600 bg-red-950/20 px-2 py-0.5 border border-red-900 rounded-xs animate-pulse">
                  SYSTEM OVERFLOW IN: {climaxCountdown}s
                </div>
              </div>
              
              {/* Telemetry indicators list */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-[10px] text-zinc-650 font-mono">
                <div className="space-y-0.5">
                  <div>COUPLING TIMER:</div>
                  <div className="font-extrabold text-[#141414] text-xs font-mono">{climaxCountdown} SECS REMAINING</div>
                </div>
                <div className="space-y-0.5">
                  <div>INFRA RESONATOR:</div>
                  <div className="font-extrabold text-red-600 uppercase text-xs font-mono">{infraFreq} hertz</div>
                </div>
                <div className="space-y-0.5">
                  <div>VECTOR SHIFT:</div>
                  <div className="font-extrabold text-[#141414] uppercase text-xs font-mono">{(clientX/100).toFixed(2)}% RAD</div>
                </div>
                <div className="space-y-0.5">
                  <div>DECRYPT STATE:</div>
                  <div className="font-extrabold text-red-600 uppercase text-xs font-mono animate-pulse">CRITICAL BREACH</div>
                </div>
              </div>

              {/* INTERACTIVE CONTROLS SECTION */}
              <div className="bg-[#E4E3E0] border border-[#141414] p-4 rounded-sm space-y-4">
                <div className="space-y-1.5">
                  <label className="text-[10px] font-black uppercase text-[#141414] flex justify-between">
                    <span>1. MODULATE INFRASOUND HUM FREQUENCY (REAL-TIME ADAPTATION)</span>
                    <span className="text-red-700 font-bold">{infraFreq}Hz</span>
                  </label>
                  <input 
                    type="range" 
                    min="10" 
                    max="120" 
                    value={infraFreq} 
                    onChange={(e) => {
                      const hz = parseInt(e.target.value);
                      setInfraFreq(hz);
                      if (audioEngineRef.current) {
                        audioEngineRef.current.setDreadFrequency(hz);
                      }
                      setTerminalLogs(prev => [
                        ...prev,
                        `[ADJUST] INFRA_OSC_L RESONATOR RE-TUNED TO ${hz}Hz`
                      ].slice(-6));
                    }}
                    className="w-full h-1 bg-[#141414] rounded-lg appearance-none cursor-ew-resize accent-red-700 focus:outline-none"
                  />
                  <p className="text-[8px] text-zinc-500 leading-normal uppercase">
                    Adjusting this slider directly alters the depth of the 19Hz dread infrasound oscillator. You can hear the hum change pitch live in your speakers/headphones.
                  </p>
                </div>

                <div className="pt-2 border-t border-[#141414]/20 space-y-2">
                  <span className="text-[9px] font-black uppercase text-[#141414] block">2. DIRECT QUANTUM INTERVENTIONS (ACCELERATE OR FORCE DISPATCH)</span>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <button
                      onClick={() => {
                        if (audioEngineRef.current) {
                          audioEngineRef.current.playTextScrambleSound();
                        }
                        setTerminalLogs(prev => [
                          ...prev,
                          `MANUAL OVERRIDE: FORCE QUANTUM DIAGNOSTICS`,
                          `DECRYPTED CORE PARALLEL REGISTERS // COUPLING ACCELERATED`
                        ].slice(-6));
                        setClimaxCountdown(prev => Math.max(1, prev - 5));
                      }}
                      className="px-3 py-2 bg-[#DEDCD7] hover:bg-[#141414]/15 border border-[#141414] rounded-xs text-[9px] font-extrabold uppercase tracking-wide cursor-pointer transition-all active:translate-y-[1px]"
                    >
                      🧪 Decrypt Frame (-5s)
                    </button>

                    <button
                      onClick={() => {
                        if (audioEngineRef.current) {
                          audioEngineRef.current.playWhisperSound();
                        }
                        setIsGlitching(true);
                        setTimeout(() => setIsGlitching(false), 300);
                        setTerminalLogs(prev => [
                          ...prev,
                          `WARNING: SIGNAL AMPLITUDE FORCED BY RECEPTOR HYPERLINK`,
                          `DAEMON INTEGRATION MULTIPLIED BY 4.0X`
                        ].slice(-6));
                        setClimaxCountdown(prev => Math.max(1, prev - 12));
                      }}
                      className="px-3 py-2 bg-red-950/15 text-red-950 hover:bg-red-950/25 border border-red-950 rounded-xs text-[9px] font-extrabold uppercase tracking-wide cursor-pointer transition-all active:translate-y-[1px]"
                    >
                      🎙️ Overclock Feed (-12s)
                    </button>

                    <button
                      onClick={() => {
                        triggerClimax();
                      }}
                      className="px-3 py-2 bg-red-700 hover:bg-red-800 text-[#E4E3E0] border border-[#141414] rounded-xs text-[9px] font-bold uppercase tracking-widest cursor-pointer transition-all active:translate-y-[1px] shadow-[1.5px_1.5px_0px_#141414]"
                    >
                      ☠️ Force Takeover Now
                    </button>
                  </div>
                </div>
              </div>

              {/* Scrolling ticker log list */}
              <div 
                ref={logContainerRef} 
                className="bg-[#141414] p-3 text-[#E4E3E0] text-[10px] rounded-xs uppercase font-mono space-y-1 max-h-24 overflow-y-auto border border-[#141414]"
              >
                {terminalLogs.map((log, i) => (
                  <div key={i} className="flex gap-2">
                    <span className="text-red-500 font-bold">&gt;&gt;</span>
                    <span className="text-zinc-300">{log}</span>
                  </div>
                ))}
              </div>
            </section>

            {/* Retro metadata index references */}
            <div className="flex justify-between items-center text-[10px] text-zinc-500 pt-4 border-t border-[#141414]/30">
              <span className="flex items-center gap-1">
                <HelpCircle className="w-3.5 h-3.5 text-zinc-400" /> SOURCE: FED_SCI_NET_B
              </span>
              <span>STABILITY RATING: B-9</span>
            </div>
          </div>
        </main>
      </div>

      {/* Retro Academic Footer */}
      <footer className="w-full bg-[#141414] text-[#E4E3E0] text-[9px] p-4 flex flex-col sm:flex-row justify-between items-center gap-2 border-t border-[#141414] z-40 relative">
        <div className="font-mono">SYSTEM_LOG: [03:44:01] HE_IS_WATCHING // THE COGNITIVE ARCHIVE INSTITUTION © 2004 - 2026</div>
        <div className="text-[8px] text-zinc-400 uppercase tracking-widest leading-relaxed text-center">
          REC: 19Hz_OSC_L_ACTIVE // R_ACTIVE // Your coordinates are mapped to active memory registers.
        </div>
        <div className="text-red-500 font-bold tracking-widest uppercase animate-pulse">
          TERMINAL: READY_
        </div>
      </footer>
    </main>
  );
}

/* Custom Subcomponent to manage Scrambling Character hover morphs */
interface GlitchParagraphProps {
  text: string;
  onAction: () => void;
  onClicked?: () => void;
}

function GlitchParagraph({ text, onAction, onClicked }: GlitchParagraphProps) {
  const [displayText, setDisplayText] = useState(text);
  const hoverTimerRef = useRef<number | null>(null);
  const isScramblingRef = useRef(false);

  const originalWords = text;
  const targetSecretMsg = "I  C A N  S E E  Y O U R  C U R S O R   I  C A N  S E E  Y O U R  C U R S O R";

  const handleMouseEnter = () => {
    if (isScramblingRef.current) return;

    // Fast hover threat detection trigger: 1 second of lingering attention
    hoverTimerRef.current = window.setTimeout(() => {
      triggerCharScramble();
    }, 1000);
  };

  const handleMouseLeave = () => {
    if (hoverTimerRef.current) {
      clearTimeout(hoverTimerRef.current);
      hoverTimerRef.current = null;
    }
  };

  const triggerCharScramble = () => {
    if (isScramblingRef.current) return;
    isScramblingRef.current = true;
    onAction(); // Play static pop sound

    const glitchGlyphs = "█░▓_ØÆ▲$&*#@!%?+={}[]|\\:;01";
    let scrambleTicks = 0;

    // Ticker update loop with extended 4-second realization phase
    const scrambleInterval = setInterval(() => {
      scrambleTicks++;

      if (scrambleTicks < 5) {
        // Step 1: Mess up standard text slightly with random noise (500ms)
        const messy = originalWords
          .split('')
          .map((char) => {
            if (char === ' ') return ' ';
            return Math.random() > 0.5 ? glitchGlyphs[Math.floor(Math.random() * glitchGlyphs.length)] : char;
          })
          .join('');
        setDisplayText(messy);
      } else if (scrambleTicks < 45) {
        // Step 2: Extended realization phase (40 ticks @ 100ms = 4 seconds) where user parses the message
        // Introduce tiny 5% static flickers so it looks like a live CRT breakdown
        const flickeredTargetStr = targetSecretMsg
          .split('')
          .map((char) => {
            if (char === ' ') return ' ';
            return Math.random() > 0.95 ? glitchGlyphs[Math.floor(Math.random() * glitchGlyphs.length)] : char;
          })
          .join('');
        setDisplayText(flickeredTargetStr);
      } else if (scrambleTicks < 53) {
        // Step 3: Fast ultra decay back (800ms)
        const messy = targetSecretMsg
          .split('')
          .map(() => glitchGlyphs[Math.floor(Math.random() * glitchGlyphs.length)])
          .join('');
        setDisplayText(messy);
      } else {
        // Step 4: Full restoration
        clearInterval(scrambleInterval);
        setDisplayText(originalWords);
        isScramblingRef.current = false;
      }
    }, 100);
  };

  // Clean up
  useEffect(() => {
    return () => {
      if (hoverTimerRef.current) clearTimeout(hoverTimerRef.current);
    };
  }, []);

  return (
    <p
      className="text-xs text-zinc-700 leading-relaxed text-justify break-words font-mono select-none cursor-pointer hover:bg-neutral-900/5 hover:text-black hover:shadow-inner p-2 rounded-xs border border-dashed border-transparent hover:border-[#141414]/20 transition-all duration-200"
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      onClick={() => {
        triggerCharScramble();
        onClicked?.();
      }}
    >
      {displayText}
    </p>
  );
}
