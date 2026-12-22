import { useEffect, useRef, useState } from 'react';
import { LuGauge as Gauge, LuGlobe, LuMaximize2 as Maximize2, LuMic as Mic, LuMoon as Moon, LuSun as Sun, LuVolume2 as Volume2, LuVolumeX as VolumeX } from 'react-icons/lu';
import { useLanguage } from '../../context/LanguageContext';
import { PORTFOLIO_CONFIG } from './portfolio-data.js';

const NEUTRAL = { roll: 0, pitch: 0 };
const clamp = (value, limit) => Math.max(-limit, Math.min(limit, value));

function useEngine(throttle, active, getAudioContext) {
  const engineRef = useRef(null);

  useEffect(() => {
    if (!active) return;
    const context = getAudioContext();
    if (!context) return;

    const engine = context.createOscillator();
    const filter = context.createBiquadFilter();
    const volume = context.createGain();
    engine.type = 'sawtooth';
    filter.type = 'lowpass';
    volume.gain.value = 0;
    engine.connect(filter).connect(volume).connect(context.destination);
    engine.start();
    engineRef.current = { context, engine, filter, volume };

    return () => {
      const now = context.currentTime;
      engineRef.current = null;
      volume.gain.setTargetAtTime(0, now, 0.015);
      engine.stop(now + 0.08);
      engine.onended = () => volume.disconnect();
    };
  }, [active, getAudioContext]);

  useEffect(() => {
    const audio = engineRef.current;
    if (!audio) return;

    const now = audio.context.currentTime;
    audio.engine.frequency.setTargetAtTime(32 + throttle * 0.62, now, 0.12);
    audio.filter.frequency.setTargetAtTime(100 + throttle * 3, now, 0.12);
    audio.volume.gain.setTargetAtTime(0.012 + throttle * 0.00065, now, 0.12);
  }, [active, throttle]);
}

export default function CockpitEntrance({
  isLight, isLaunching, onEnter, onContact, onToggleTheme, onToggleLanguage, soundFX, activeRegObj, map,
}) {
  const { language, t } = useLanguage();
  const [yoke, setYoke] = useState(NEUTRAL);
  const [isSteering, setIsSteering] = useState(false);
  const [throttle, setThrottle] = useState(38);
  const [clearance, setClearance] = useState(false);
  const pointer = useRef(null);
  const entryButton = useRef(null);
  const { getAudioContext, playRadarPing, soundEnabled } = soundFX;
  useEngine(throttle, soundEnabled && !isLaunching, getAudioContext);

  useEffect(() => {
    entryButton.current?.focus({ preventScroll: true });
  }, []);

  useEffect(() => {
    if (!soundEnabled || isLaunching) window.speechSynthesis?.cancel();
    return () => window.speechSynthesis?.cancel();
  }, [soundEnabled, isLaunching]);

  const n1Pct = (21.4 + throttle * 0.786).toFixed(1);
  const egtTemp = Math.round(410 + throttle * 4.75);
  const iasKnots = Math.round(145 + throttle * 1.95 - yoke.pitch * 1.4);
  const machLive = (0.42 + throttle * 0.0047).toFixed(2);
  const altitudeFt = Math.round(38000 + yoke.pitch * 85);
  const vsiFpm = Math.round(yoke.pitch * 220);
  const thrustRegime = throttle >= 88 ? 'TO/GA' : throttle >= 68 ? 'CLB' : throttle >= 32 ? 'CRZ' : 'IDLE';
  const clearanceText = t('Dreamliner 787, cleared for takeoff. Portfolio airspace is open.');

  function requestClearance() {
    setClearance(true);
    playRadarPing();
    if (soundEnabled && 'speechSynthesis' in window) {
      const radio = new SpeechSynthesisUtterance(clearanceText);
      radio.lang = language === 'fr' ? 'fr-FR' : 'en-US';
      window.speechSynthesis.cancel();
      window.speechSynthesis.speak(radio);
    }
  }

  function grabYoke(event) {
    if (pointer.current || event.button !== 0) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    setIsSteering(true);
    pointer.current = { id: event.pointerId, x: event.clientX, y: event.clientY };
  }

  function moveYoke(event) {
    if (pointer.current?.id !== event.pointerId) return;
    setYoke({
      roll: clamp((event.clientX - pointer.current.x) * 0.35, 30),
      pitch: clamp((event.clientY - pointer.current.y) * 0.25, 15),
    });
  }

  function releaseYoke(event) {
    if (pointer.current?.id !== event.pointerId) return;
    pointer.current = null;
    setIsSteering(false);
    setYoke(NEUTRAL);
  }

  function steerYoke(event) {
    const offsets = {
      ArrowLeft: { roll: -4, pitch: 0 }, ArrowRight: { roll: 4, pitch: 0 },
      ArrowUp: { roll: 0, pitch: -3 }, ArrowDown: { roll: 0, pitch: 3 },
    };
    const offset = offsets[event.key];
    if (!offset) return;
    event.preventDefault();
    setYoke((current) => ({
      roll: clamp(current.roll + offset.roll, 30),
      pitch: clamp(current.pitch + offset.pitch, 15),
    }));
  }

  return (
    <section
      aria-label={t('Flight Deck')}
      inert={isLaunching}
      data-no-drag="true"
      className={`fixed inset-0 z-50 w-screen h-dvh min-h-[420px] overflow-hidden text-slate-100 select-none transition-[opacity,transform] duration-[900ms] motion-reduce:transition-none ease-[cubic-bezier(0.22,1,0.36,1)] ${
        isLaunching ? 'pointer-events-none opacity-0' : 'opacity-100'
      }`}
      style={{
        transformOrigin: '50% 57%',
        transform: isLaunching
          ? 'scale(3.45) translate3d(0, 1.5%, 0)'
          : 'scale(1)'
      }}
    >
      {/* 1. OUTSIDE 4-PANEL BOEING 787 WINDSHIELD SKY, HORIZON & RUNWAY */}
      <div className="absolute inset-0 overflow-hidden">
        <div
          className="absolute -inset-[35%] transition-transform duration-75 ease-out"
          style={{
            transform: `rotate(${-yoke.roll}deg) translate3d(0, ${yoke.pitch * 9}px, 0)`
          }}
        >
          <div
            className="w-full h-[54%]"
            style={{
              background: isLight
                ? 'linear-gradient(180deg, #0369A1 0%, #38BDF8 58%, #BAE6FD 96%, #FEF3C7 100%)'
                : 'linear-gradient(180deg, #02050D 0%, #071226 55%, #0F2547 88%, #38BDF8 100%)'
            }}
          >
            {!isLight ? (
              <div
                className="w-full h-full opacity-75"
                style={{
                  backgroundImage:
                    'radial-gradient(white 1px, transparent 1px), radial-gradient(#38BDF8 1px, transparent 1px)',
                  backgroundSize: '95px 95px, 150px 150px',
                  backgroundPosition: '0 0, 40px 55px'
                }}
              />
            ) : (
              <svg viewBox="0 0 1200 400" className="w-full h-full opacity-45">
                <ellipse cx="280" cy="240" rx="190" ry="26" fill="white" />
                <ellipse cx="860" cy="205" rx="230" ry="30" fill="white" />
                <ellipse cx="610" cy="285" rx="160" ry="20" fill="white" />
              </svg>
            )}
          </div>

          <div
            className={`w-full h-1.5 ${
              isLight
                ? 'bg-white shadow-[0_0_25px_rgba(255,255,255,0.95)]'
                : 'bg-sky-400 shadow-[0_0_32px_rgba(56,189,248,0.95)]'
            }`}
          />

          <div
            className="relative w-full h-[46%] overflow-hidden"
            style={{
              background: isLight
                ? 'linear-gradient(180deg, #7DD3FC 0%, #1E3A5F 32%, #0F172A 100%)'
                : 'linear-gradient(180deg, #07152B 0%, #040B17 38%, #02050B 100%)'
            }}
          >
            <svg viewBox="0 0 1600 500" preserveAspectRatio="none" className="w-full h-full opacity-75">
              {[-600, -400, -240, -110, 0, 110, 240, 400, 600].map((offset, idx) => (
                <line
                  key={idx}
                  x1={800 + offset * 0.14}
                  y1="0"
                  x2={800 + offset * 2.4}
                  y2="500"
                  stroke={isLight ? 'rgba(186,230,253,0.32)' : 'rgba(56,189,248,0.22)'}
                  strokeWidth="1.2"
                />
              ))}
              <polygon
                points="782,8 818,8 950,500 650,500"
                fill={isLight ? 'rgba(15,23,42,0.45)' : 'rgba(14,26,48,0.65)'}
                stroke={isLight ? 'rgba(255,255,255,0.45)' : 'rgba(56,189,248,0.45)'}
                strokeWidth="1.5"
              />
              {[24, 55, 96, 150, 220, 310, 420].map((yPos, i) => {
                const spread = 18 + (yPos / 500) * 145;
                return (
                  <g key={i}>
                    <circle cx="800" cy={yPos} r={1.5 + i * 0.4} fill="#F8FAFC" />
                    <circle cx={800 - spread} cy={yPos} r={1.4 + i * 0.35} fill="#38BDF8" />
                    <circle cx={800 + spread} cy={yPos} r={1.4 + i * 0.35} fill="#38BDF8" />
                    <circle cx={800 - spread - 10} cy={yPos} r={1.2 + i * 0.25} fill="#10B981" />
                  </g>
                );
              })}
            </svg>
          </div>
        </div>

        {/* BOEING 787 WRAP-AROUND WINDSHIELD FRAME, PILLARS & HUD COMBINER */}
        <svg
          viewBox="0 0 1600 900"
          preserveAspectRatio="none"
          className="pointer-events-none absolute inset-0 w-full h-full"
        >
          <defs>
            <linearGradient id="cockpitRoofShell" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor={isLight ? '#1E293B' : '#060B14'} />
              <stop offset="100%" stopColor={isLight ? '#334155' : '#0E1729'} />
            </linearGradient>
            <linearGradient id="pillarCarbon" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor={isLight ? '#1E293B' : '#070C17'} />
              <stop offset="50%" stopColor={isLight ? '#475569' : '#162238'} />
              <stop offset="100%" stopColor={isLight ? '#1E293B' : '#070C17'} />
            </linearGradient>
          </defs>

          <path
            d="M 0 0 L 1600 0 L 1600 135 Q 1240 62 800 58 Q 360 62 0 135 Z"
            fill="url(#cockpitRoofShell)"
          />
          <path
            d="M 0 135 Q 360 62 800 58 Q 1240 62 1600 135"
            fill="none"
            stroke="rgba(56,189,248,0.28)"
            strokeWidth="2"
          />

          <polygon points="0,0 115,0 64,420 0,420" fill="url(#pillarCarbon)" />
          <polygon points="1600,0 1485,0 1536,420 1600,420" fill="url(#pillarCarbon)" />
          <polygon points="783,56 817,56 812,355 788,355" fill="url(#pillarCarbon)" />
          <polygon points="265,78 286,76 218,365 196,365" fill="url(#pillarCarbon)" opacity="0.92" />
          <polygon points="1335,78 1314,76 1382,365 1404,365" fill="url(#pillarCarbon)" opacity="0.92" />

          {/* Captain's Boeing 787 Overhead Fold-Down Optical HUD Combiner Glass */}
          <g opacity="0.88">
            <rect
              x="355"
              y="98"
              width="250"
              height="168"
              rx="14"
              fill="rgba(16, 185, 129, 0.04)"
              stroke="rgba(16, 185, 129, 0.42)"
              strokeWidth="1.6"
            />
            <line x1="435" y1="182" x2="465" y2="182" stroke="#10B981" strokeWidth="1.4" />
            <line x1="495" y1="182" x2="525" y2="182" stroke="#10B981" strokeWidth="1.4" />
            <circle cx="480" cy="182" r="5" fill="none" stroke="#10B981" strokeWidth="1.4" />
            <text x="370" y="120" fill="#10B981" fontSize="11" fontFamily="JetBrains Mono, monospace">
              HUD // {iasKnots}KT
            </text>
            <text x="528" y="120" fill="#10B981" fontSize="11" fontFamily="JetBrains Mono, monospace">
              FL{Math.round(altitudeFt / 100)}
            </text>
            <text x="370" y="254" fill="#10B981" fontSize="10" fontFamily="JetBrains Mono, monospace">
              {thrustRegime} N1 {n1Pct}%
            </text>
          </g>
        </svg>

        {/* Overhead Cockpit Header Controls */}
        <div className="absolute top-2.5 inset-x-4 sm:inset-x-8 z-30 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 rounded-xl border border-sky-400/30 bg-[#071020]/85 backdrop-blur-md px-3 py-1.5 font-mono text-[10px] sm:text-xs text-sky-300 shadow-lg">
            <span className="h-2 w-2 rounded-full bg-emerald-400 animate-ping" />
            <span className="font-bold text-slate-100">BOEING 787-9 FLIGHT DECK</span>
            <span className="hidden md:inline text-slate-400">// {PORTFOLIO_CONFIG.name}</span>
          </div>

          <button
            type="button"
            onClick={onContact}
            className="order-last rounded-lg border border-sky-300/60 bg-[#102B46] px-2.5 py-1.5 font-mono text-[10px] font-semibold text-sky-100 shadow-lg hover:bg-sky-800 lg:order-none"
          >
            {t('Let’s talk about your project')}
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={requestClearance}
              onMouseEnter={soundFX.playHover}
              className={`flex items-center gap-1.5 rounded-xl border px-3 py-1.5 font-mono text-[10px] sm:text-[11px] backdrop-blur-md transition-all cursor-pointer shadow-lg ${
                clearance
                  ? 'border-emerald-400 bg-emerald-500/20 text-emerald-200 shadow-[0_0_18px_rgba(16,185,129,0.35)]'
                  : 'border-amber-400/60 bg-amber-500/15 text-amber-200 hover:bg-amber-500/25 animate-pulse'
              }`}
              aria-label={t("Request tower clearance")}
              title={t("Request tower clearance")}
            >
              <Mic className="w-3.5 h-3.5 text-emerald-400" />
              <span className="hidden sm:inline">{clearance ? 'VHF 118.70 // TWR CLR' : t('Request tower clearance')}</span>
            </button>

            <button
              type="button"
              aria-label={t("Toggle Daylight / Night Flight-Deck Theme")}
              onClick={onToggleTheme}
              onMouseEnter={soundFX.playHover}
              className="flex items-center gap-1.5 rounded-xl border border-sky-400/35 bg-[#071020]/85 px-2.5 py-1.5 font-mono text-[11px] text-sky-200 hover:border-sky-400 cursor-pointer shadow-lg"
            >
              {isLight ? <Sun className="w-3.5 h-3.5 text-amber-400" /> : <Moon className="w-3.5 h-3.5 text-sky-400" />}
              <span className="hidden sm:inline">{isLight ? 'WIN: DAY' : 'WIN: NGT'}</span>
            </button>

            <button
              type="button"
              aria-label={language === 'en' ? 'Switch to French' : 'Passer en anglais'}
              onClick={onToggleLanguage}
              className="flex items-center gap-1 rounded-xl border border-sky-400/35 bg-[#071020]/85 px-2.5 py-1.5 font-mono text-[11px] text-sky-200"
            >
              <LuGlobe className="size-3.5" /> {language.toUpperCase()}
            </button>

            <button
              type="button"
              aria-label={t("Toggle cockpit audio")}
              aria-pressed={soundFX.soundEnabled}
              onClick={soundFX.toggleSound}
              className="flex items-center gap-1 rounded-xl border border-sky-400/35 bg-[#071020]/85 px-2.5 py-1.5 font-mono text-[11px] text-slate-200 hover:border-sky-400 cursor-pointer shadow-lg"
            >
              {soundFX.soundEnabled ? (
                <Volume2 className="w-3.5 h-3.5 text-emerald-400" />
              ) : (
                <VolumeX className="w-3.5 h-3.5 text-slate-400" />
              )}
            </button>
          </div>
        </div>

        {/* Live ATC Tower Clearance Radio Subtitle Strip */}
        {clearance && (
          <div role="status" className="pointer-events-none absolute top-24 sm:top-14 left-1/2 -translate-x-1/2 z-30 w-[92%] max-w-3xl">
            <div className="rounded-xl border border-emerald-400/45 bg-[#040B18]/90 backdrop-blur-md px-4 py-2 text-center font-mono text-[10px] sm:text-xs text-emerald-300 shadow-[0_0_28px_rgba(16,185,129,0.28)]">
              {clearanceText}
            </div>
          </div>
        )}
      </div>

      {/* 2. BOEING 787 GLARESHIELD MCP + MAIN INSTRUMENT DASHBOARD */}
      <div className="absolute inset-x-0 bottom-0 h-[66%] sm:h-[64%] flex flex-col justify-between z-20">
        <div
          className="mx-auto w-[96%] sm:w-[92%] rounded-t-2xl border-t-2 border-x border-sky-400/30 px-3 sm:px-6 py-1.5 sm:py-2 shadow-[0_-10px_35px_rgba(0,0,0,0.75)] flex items-center justify-between gap-2"
          style={{
            background: isLight
              ? 'linear-gradient(180deg, #1E293B 0%, #0F172A 100%)'
              : 'linear-gradient(180deg, #131F33 0%, #09101D 100%)'
          }}
        >
          <div className="flex items-center gap-2">
            <span className="hidden min-[380px]:inline px-2 py-0.5 rounded bg-amber-500/20 border border-amber-400/50 font-mono text-[9px] sm:text-[10px] text-amber-300 font-bold">
              MASTER CAUT
            </span>
            <span className="hidden md:inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-500/20 border border-emerald-400/40 font-mono text-[10px] text-emerald-300">
              A/T ARM
            </span>
            <span className="hidden lg:inline-flex px-2 py-0.5 rounded bg-emerald-500/20 border border-emerald-400/40 font-mono text-[10px] text-emerald-300">
              LNAV • VNAV
            </span>
          </div>

          <div className="flex items-center gap-2 sm:gap-4 font-mono">
            <div className="rounded bg-[#030711] border border-sky-500/30 px-2.5 py-0.5 text-center">
              <span className="text-[8px] text-slate-400 block leading-none">IAS/MACH</span>
              <span className="text-xs sm:text-sm text-sky-300 font-bold">{iasKnots}</span>
            </div>
            <div className="rounded bg-[#030711] border border-sky-500/30 px-2.5 py-0.5 text-center">
              <span className="text-[8px] text-slate-400 block leading-none">HDG / TRK</span>
              <span className="text-xs sm:text-sm text-sky-300 font-bold">
                {String(((Math.round(270 + yoke.roll) % 360) + 360) % 360).padStart(3, '0')}°
              </span>
            </div>
            <div className="rounded bg-[#030711] border border-sky-500/30 px-2.5 py-0.5 text-center">
              <span className="text-[8px] text-slate-400 block leading-none">ALTITUDE</span>
              <span className="text-xs sm:text-sm text-emerald-400 font-bold">{altitudeFt}</span>
            </div>
            <div className="hidden sm:block rounded bg-[#030711] border border-sky-500/30 px-2.5 py-0.5 text-center">
              <span className="text-[8px] text-slate-400 block leading-none">VERT SPD</span>
              <span className="text-xs sm:text-sm text-amber-300 font-bold">
                {vsiFpm >= 0 ? `+${vsiFpm}` : vsiFpm}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={onEnter}
            onMouseEnter={soundFX.playHover}
            className="shrink-0 whitespace-nowrap px-2.5 sm:px-3.5 py-1 rounded-lg bg-emerald-500/25 border border-emerald-400 font-mono text-[10px] sm:text-xs font-bold text-emerald-200 hover:bg-emerald-500/35 cursor-pointer shadow-[0_0_15px_rgba(16,185,129,0.3)]"
          >
            <span className="sm:hidden">EFB</span>
            <span className="hidden sm:inline">AP ENGAGE // EFB</span>
          </button>
        </div>

        {/* MAIN BOEING 787 GLASS-COCKPIT DU PANEL (LEFT PFD | CENTER DASHBOARD | RIGHT EICAS) */}
        <div
          className="relative flex-1 w-full border-t border-slate-700/80 px-2.5 sm:px-6 pt-2.5 pb-24 max-[379px]:pb-32 sm:pb-20 grid grid-cols-12 gap-2.5 sm:gap-4 items-stretch shadow-inner"
          style={{
            background: isLight
              ? 'linear-gradient(180deg, #1E293B 0%, #0F172A 65%, #090E1A 100%)'
              : 'linear-gradient(180deg, #0E1729 0%, #080E1B 65%, #040811 100%)'
          }}
        >
          {/* LEFT DISPLAY UNIT: CAPTAIN PRIMARY FLIGHT DISPLAY (PFD) */}
          <div className="hidden lg:flex lg:col-span-3 rounded-xl border-2 border-slate-700/90 bg-[#040914] p-2.5 flex-col justify-between shadow-[inset_0_0_24px_rgba(0,0,0,0.9)] overflow-hidden">
            <div className="flex items-center justify-between font-mono text-[10px] border-b border-sky-400/20 pb-1">
              <span className="text-emerald-400 font-bold">SPD • {thrustRegime}</span>
              <span className="text-sky-300">LNAV / VNAV</span>
              <span className="text-amber-300">FD1</span>
            </div>

            <div className="relative my-1.5 flex-1 rounded-lg border border-sky-400/25 bg-[#061022] overflow-hidden flex items-center justify-between px-1.5">
              <div className="z-10 w-11 h-[88%] rounded bg-slate-950/85 border border-sky-400/30 flex flex-col items-center justify-between py-1.5 font-mono text-[10px]">
                <span className="text-slate-500">{iasKnots + 20}</span>
                <span className="px-1 py-0.5 rounded bg-sky-500/25 border border-sky-400 text-sky-200 font-bold text-xs">
                  {iasKnots}
                </span>
                <span className="text-slate-500">{Math.max(0, iasKnots - 20)}</span>
              </div>

              <div className="relative w-32 h-32 xl:w-36 xl:h-36 rounded-full border-2 border-sky-400/45 overflow-hidden shadow-inner shrink-0">
                <div
                  className="absolute -inset-8 transition-transform duration-75"
                  style={{
                    transform: `rotate(${-yoke.roll}deg) translateY(${yoke.pitch * 3.2}px)`
                  }}
                >
                  <div className="w-full h-1/2 bg-gradient-to-b from-sky-600 to-sky-400" />
                  <div className="w-full h-0.5 bg-white" />
                  <div className="w-full h-1/2 bg-gradient-to-b from-amber-800 to-amber-950" />
                  <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 pointer-events-none">
                    <div className="w-10 h-0.5 bg-white/80" />
                    <div className="w-16 h-0.5 bg-transparent" />
                    <div className="w-10 h-0.5 bg-white/80" />
                  </div>
                </div>
                <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                  <div className="flex items-center gap-3">
                    <div className="w-7 h-1 bg-amber-400 border border-black" />
                    <div className="w-2.5 h-2.5 rounded-full bg-amber-400 border border-black" />
                    <div className="w-7 h-1 bg-amber-400 border border-black" />
                  </div>
                </div>
              </div>

              <div className="z-10 w-13 h-[88%] rounded bg-slate-950/85 border border-sky-400/30 flex flex-col items-center justify-between py-1.5 font-mono text-[10px] px-1">
                <span className="text-slate-500">{altitudeFt + 200}</span>
                <span className="px-1 py-0.5 rounded bg-emerald-500/25 border border-emerald-400 text-emerald-200 font-bold text-[11px]">
                  {altitudeFt}
                </span>
                <span className="text-slate-500">{altitudeFt - 200}</span>
              </div>
            </div>

            <div className="flex items-center justify-between font-mono text-[10px] text-slate-400 pt-0.5">
              <span>MACH {machLive}</span>
              <span className="text-sky-300">
                ROLL {yoke.roll >= 0 ? `+${yoke.roll.toFixed(0)}°` : `${yoke.roll.toFixed(0)}°`} • PITCH{' '}
                {yoke.pitch >= 0 ? `+${yoke.pitch.toFixed(0)}°` : `${yoke.pitch.toFixed(0)}°`}
              </span>
            </div>
          </div>

          {/* CENTER DISPLAY UNIT: MAIN PORTFOLIO DASHBOARD SCREEN */}
          <div className="col-span-12 lg:col-span-6 flex flex-col">
            <div
              onClick={onEnter}
              onMouseEnter={soundFX.playHover}
              role="button"
              tabIndex={0}
              ref={entryButton}
              aria-label={t('Explore the Airspace')}
              onKeyDown={(event) => {
                if (event.key !== 'Enter' && event.key !== ' ') return;
                event.preventDefault();
                onEnter();
              }}
              className="group relative flex-1 rounded-2xl border-[3px] border-sky-400/60 hover:border-sky-300 bg-[#050A14] shadow-[0_0_40px_rgba(56,189,248,0.28)] hover:shadow-[0_0_60px_rgba(56,189,248,0.55)] overflow-hidden cursor-pointer transition-all duration-300 flex flex-col justify-between"
            >
              <div className="relative z-20 flex items-center justify-between px-3.5 py-1.5 bg-[#071226]/95 border-b border-sky-400/30 font-mono text-[10px]">
                <span className="flex items-center gap-1.5 text-sky-300 font-bold">
                  <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
                  CENTER MFD // PORTFOLIO EFB [{t(activeRegObj.shortLabel)}]
                </span>
                <span className="flex items-center gap-1 text-emerald-300 group-hover:translate-x-0.5 transition-transform">
                  <Maximize2 className="w-3 h-3" />
                </span>
              </div>

              <div
                className={`relative flex-1 overflow-hidden p-4 sm:p-5 flex flex-col justify-between transition-colors ${
                  isLight ? 'bg-[#E8F2FC] text-slate-900' : 'bg-[#050B16] text-slate-100'
                }`}
              >
                <svg
                  viewBox="600 900 2400 2200"
                  preserveAspectRatio="xMidYMid slice"
                  className="pointer-events-none absolute inset-0 w-full h-full opacity-55 group-hover:scale-105 transition-transform duration-700"
                >
                  {map.continents.map((c) => (
                    <path
                      key={c.id}
                      d={c.path}
                      fill={isLight ? 'rgba(147, 197, 253, 0.55)' : 'rgba(18, 42, 78, 0.78)'}
                      stroke={isLight ? 'rgba(2, 132, 199, 0.55)' : 'rgba(56, 189, 248, 0.42)'}
                      strokeWidth="3"
                    />
                  ))}
                  {map.meridians.map((path) => (
                    <path
                      key={path}
                      d={path}
                      fill="none"
                      stroke={isLight ? 'rgba(2,132,199,0.25)' : 'rgba(56,189,248,0.22)'}
                      strokeWidth="2"
                      strokeDasharray="10 8"
                    />
                  ))}
                  {map.parallels.map((path) => (
                    <path
                      key={path}
                      d={path}
                      fill="none"
                      stroke={isLight ? 'rgba(2,132,199,0.22)' : 'rgba(56,189,248,0.18)'}
                      strokeWidth="2"
                    />
                  ))}
                  <path
                    d="M 900 1950 Q 1350 1690 1800 1950 Q 2250 1690 2700 1950"
                    fill="none"
                    stroke={isLight ? '#0284C7' : '#38BDF8'}
                    strokeWidth="5"
                    strokeDasharray="16 10"
                  />
                </svg>

                <div className="relative z-10 flex items-start justify-between gap-2">
                  <div>
                    <span
                      className={`inline-block font-mono text-[9px] sm:text-[10px] tracking-widest uppercase px-2 py-0.5 rounded border mb-1.5 ${
                        isLight
                          ? 'bg-sky-500/15 border-sky-600/35 text-sky-800 font-semibold'
                          : 'bg-sky-500/15 border-sky-400/35 text-sky-300'
                      }`}
                    >
                      {PORTFOLIO_CONFIG.name} // {PORTFOLIO_CONFIG.callsign}
                    </span>
                    <h1
                      className="text-base sm:text-2xl font-bold leading-tight"
                      style={{ fontFamily: "'Space Grotesk', sans-serif" }}
                    >
                      {t(PORTFOLIO_CONFIG.role.replace(' Consultant', ''))}{' '}
                      <span className={isLight ? 'text-sky-600' : 'text-sky-400'}>{t('Consultant')}</span>
                    </h1>
                    <p
                      className={`text-[11px] sm:text-xs max-w-md mt-1 line-clamp-2 ${
                        isLight ? 'text-slate-700' : 'text-slate-300'
                      }`}
                    >
                      {t(PORTFOLIO_CONFIG.tagline)}
                    </p>
                  </div>

                  <div
                    className={`hidden sm:flex flex-col items-end rounded-lg border px-2.5 py-1.5 font-mono text-[9px] shrink-0 ${
                      isLight
                        ? 'bg-white/85 border-sky-600/30 text-slate-700'
                        : 'bg-[#081326]/85 border-sky-400/30 text-slate-300'
                    }`}
                  >
                    <span className={isLight ? 'text-sky-700 font-bold' : 'text-sky-400 font-bold'}>
                      6 AIRSPACE SECTORS
                    </span>
                    <span>ACTIVE: {t(activeRegObj.title)}</span>
                    <span className={isLight ? 'text-emerald-600' : 'text-emerald-400'}>
                      {activeRegObj.coords}
                    </span>
                  </div>
                </div>

                <div className="relative z-10 my-auto flex flex-col items-center justify-center py-2">
                  <div
                    className={`flex items-center gap-2.5 rounded-full border-2 px-5 py-2.5 font-mono text-xs sm:text-sm font-bold transition-all duration-300 group-hover:scale-105 ${
                      isLight
                        ? 'border-sky-600 bg-sky-600 text-white shadow-[0_8px_28px_rgba(2,132,199,0.45)]'
                        : 'border-sky-400 bg-sky-500/25 text-sky-100 shadow-[0_0_32px_rgba(56,189,248,0.5)] group-hover:bg-sky-400 group-hover:text-slate-950'
                    }`}
                  >
                    <Maximize2 className="w-4 h-4 animate-pulse" />
                    <span>{t('Explore the Airspace')}</span>
                  </div>
                </div>

                <div className="relative z-10 hidden min-[380px]:flex flex-wrap items-center justify-between gap-1.5 pt-1">
                  <div className="flex flex-wrap gap-1">
                    {PORTFOLIO_CONFIG.domains.map((d) => (
                      <span
                        key={d.id}
                        className={`px-2 py-0.5 rounded font-mono text-[9px] sm:text-[10px] border ${
                          isLight
                            ? 'bg-white/90 border-sky-600/25 text-slate-800'
                            : 'bg-[#09152B]/90 border-sky-400/25 text-sky-200'
                        }`}
                      >
                        {t(d.id)}
                      </span>
                    ))}
                  </div>
                  <span
                    className={`font-mono text-[9px] ${
                      isLight ? 'text-emerald-700 font-semibold' : 'text-emerald-400'
                    }`}
                  >
                    ● {t('FLIGHT READY')}
                  </span>
                </div>
              </div>

              <div className="relative z-20 flex items-center justify-around bg-[#070E1C] border-t border-slate-700/80 py-1 px-2 font-mono text-[9px] text-slate-400">
                <span className="text-sky-400 font-bold">MAP</span>
                <span>PLAN</span>
                <span>SYS</span>
                <span>CHKL</span>
                <span>COMM</span>
                <span className="text-emerald-400">EFB FULL</span>
              </div>
            </div>
          </div>

          {/* RIGHT DISPLAY UNIT: EICAS ENGINE N1 THRUST & GAZ TELEMETRY */}
          <div className="hidden lg:flex lg:col-span-3 rounded-xl border-2 border-slate-700/90 bg-[#040914] p-2.5 flex-col justify-between shadow-[inset_0_0_24px_rgba(0,0,0,0.9)]">
            <div className="flex items-center justify-between font-mono text-[10px] border-b border-sky-400/20 pb-1">
              <span className="text-sky-400 font-bold flex items-center gap-1">
                <Gauge className="w-3.5 h-3.5" /> EICAS // GEnx-1B
              </span>
              <span
                className={`px-1.5 py-0.2 rounded font-bold ${
                  throttle >= 88
                    ? 'bg-amber-500/25 text-amber-300'
                    : 'bg-emerald-500/20 text-emerald-300'
                }`}
              >
                {thrustRegime}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2 my-auto py-1">
              {[1, 2].map((eng) => {
                const radius = 32;
                const circum = 2 * Math.PI * radius;
                const arcFraction = Math.min(1, parseFloat(n1Pct) / 108) * 0.75;
                return (
                  <div
                    key={eng}
                    className="rounded-lg bg-[#071124] border border-sky-400/20 p-2 flex flex-col items-center"
                  >
                    <span className="font-mono text-[9px] text-slate-400 mb-0.5">ENG {eng} N1</span>
                    <svg viewBox="0 0 84 84" className="w-18 h-18">
                      <circle
                        cx="42"
                        cy="42"
                        r={radius}
                        fill="none"
                        stroke="rgba(56,189,248,0.14)"
                        strokeWidth="6"
                        strokeDasharray={`${circum * 0.75} ${circum}`}
                        transform="rotate(135 42 42)"
                        strokeLinecap="round"
                      />
                      <circle
                        cx="42"
                        cy="42"
                        r={radius}
                        fill="none"
                        stroke={throttle >= 88 ? '#F59E0B' : '#38BDF8'}
                        strokeWidth="6"
                        strokeDasharray={`${circum * arcFraction} ${circum}`}
                        transform="rotate(135 42 42)"
                        strokeLinecap="round"
                      />
                      <text
                        x="42"
                        y="45"
                        textAnchor="middle"
                        fill="#F8FAFC"
                        fontSize="13"
                        fontWeight="bold"
                        fontFamily="JetBrains Mono, monospace"
                      >
                        {n1Pct}
                      </text>
                      <text
                        x="42"
                        y="57"
                        textAnchor="middle"
                        fill="#38BDF8"
                        fontSize="8"
                        fontFamily="JetBrains Mono, monospace"
                      >
                        % RPM
                      </text>
                    </svg>
                    <span className="font-mono text-[9px] text-amber-300 mt-0.5">EGT {egtTemp}°C</span>
                  </div>
                );
              })}
            </div>

            <div className="rounded-lg bg-slate-950/90 border border-sky-400/20 px-2.5 py-1.5 font-mono text-[9px] space-y-0.5">
              <div className="text-emerald-400">● FLAPS 5 // AUTOBRAKE RTO</div>
              <div className="text-sky-300">● DRAG YOKE & GAZ LEVERS BELOW</div>
            </div>
          </div>
        </div>
      </div>

      {/* 3. FOREGROUND INTERACTIVE CONTROLS: 787 YOKE + GAZ THRUST QUADRANT */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 z-30 flex items-end justify-center sm:justify-between px-4 sm:px-12 lg:px-24 pb-1">
        {/* CAPTAIN'S SCULPTED BOEING 787 RAM'S-HORN YOKE */}
        <div className="pointer-events-auto relative flex flex-col items-center">
          <div className="mb-1 rounded-full bg-[#061022]/90 border border-sky-400/40 px-3 py-0.5 font-mono text-[9px] sm:text-[10px] text-sky-300 shadow-lg">
            {t("Flight yoke")} · {yoke.roll.toFixed(0)}° / {yoke.pitch.toFixed(0)}°
          </div>

          <div
            role="button"
            tabIndex={0}
            aria-label={t("Flight yoke")}
            onKeyDown={steerYoke}
            onKeyUp={() => setYoke(NEUTRAL)}
            onBlur={() => setYoke(NEUTRAL)}
            onLostPointerCapture={releaseYoke}
            onPointerDown={grabYoke}
            onPointerMove={moveYoke}
            onPointerUp={releaseYoke}
            onPointerCancel={releaseYoke}
            className={`w-[min(46vw,220px)] sm:w-[290px] h-[86px] sm:h-[150px] select-none touch-none transition-transform ${
              isSteering ? 'cursor-grabbing duration-0' : 'cursor-grab duration-150'
            }`}
            style={{
              transform: `translate3d(0, ${10 + yoke.pitch * 1.4}px, 0) rotate(${yoke.roll}deg) scale(${
                1 + yoke.pitch * 0.006
              })`,
              transformOrigin: '50% 85%'
            }}
          >
            <svg viewBox="0 0 340 190" className="w-full h-full drop-shadow-[0_14px_24px_rgba(0,0,0,0.85)]">
              <defs>
                <linearGradient id="yokeGripGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#334155" />
                  <stop offset="45%" stopColor="#1E293B" />
                  <stop offset="100%" stopColor="#090D16" />
                </linearGradient>
              </defs>

              <rect x="150" y="118" width="40" height="80" rx="8" fill="#0B111E" stroke="#334155" strokeWidth="2" />

              <path
                d="M 46 22
                   C 28 22, 20 42, 24 75
                   C 28 112, 46 136, 86 140
                   L 134 142
                   L 134 114
                   L 90 112
                   C 65 110, 56 95, 54 70
                   C 52 46, 58 22, 46 22 Z"
                fill="url(#yokeGripGrad)"
                stroke="#475569"
                strokeWidth="2.2"
              />
              <path
                d="M 294 22
                   C 312 22, 320 42, 316 75
                   C 312 112, 294 136, 254 140
                   L 206 142
                   L 206 114
                   L 250 112
                   C 275 110, 284 95, 286 70
                   C 288 46, 282 22, 294 22 Z"
                fill="url(#yokeGripGrad)"
                stroke="#475569"
                strokeWidth="2.2"
              />

              <rect
                x="29"
                y="42"
                width="10"
                height="22"
                rx="3"
                fill={Math.abs(yoke.pitch) > 1 ? '#38BDF8' : '#0F172A'}
                stroke="#64748B"
              />
              <circle cx="48" cy="48" r="5.5" fill="#EF4444" stroke="#991B1B" />
              <rect
                x="301"
                y="42"
                width="10"
                height="22"
                rx="3"
                fill={Math.abs(yoke.roll) > 1 ? '#38BDF8' : '#0F172A'}
                stroke="#64748B"
              />

              <rect
                x="124"
                y="94"
                width="92"
                height="62"
                rx="12"
                fill="#0F172A"
                stroke="#38BDF8"
                strokeOpacity="0.55"
                strokeWidth="2"
              />
              <text
                x="170"
                y="118"
                textAnchor="middle"
                fill="#38BDF8"
                fontSize="10"
                fontWeight="bold"
                fontFamily="JetBrains Mono, monospace"
              >
                BOEING 787
              </text>
              <text
                x="170"
                y="133"
                textAnchor="middle"
                fill="#94A3B8"
                fontSize="8.5"
                fontFamily="JetBrains Mono, monospace"
              >
                {PORTFOLIO_CONFIG.callsign}
              </text>
              <line x1="140" y1="143" x2="200" y2="143" stroke="#10B981" strokeWidth="1.5" />
            </svg>
          </div>
        </div>

        {/* Center Pedestal Quick Zoom Button */}
        <div className="hidden md:flex pointer-events-auto mb-3 flex-col items-center gap-1">
          <button
            type="button"
            onClick={onEnter}
            onMouseEnter={soundFX.playHover}
            className="flex items-center gap-2 rounded-xl border border-sky-400/60 bg-[#071428]/90 hover:bg-sky-500/25 px-4 py-2 font-mono text-xs text-sky-200 shadow-[0_0_24px_rgba(56,189,248,0.3)] cursor-pointer transition-all"
          >
            <Maximize2 className="w-3.5 h-3.5 text-sky-400" />
            <span>{t('Enter Airspace')}</span>
          </button>
        </div>

        {/* DUAL GAZ / THRUST LEVERS QUADRANT (ENG 1 & ENG 2 THROTTLE) */}
        <div className="pointer-events-auto flex flex-col items-center ml-3 sm:ml-0">
          <div className="mb-1 rounded-full bg-[#061022]/90 border border-amber-400/45 px-3 py-0.5 font-mono text-[9px] sm:text-[10px] text-amber-300 shadow-lg">
            {t("Thrust")}: {throttle}% [{thrustRegime}]
          </div>

          <div
            className={`relative w-[114px] sm:w-[164px] h-[106px] sm:h-[154px] focus-within:ring-2 focus-within:ring-sky-400 rounded-t-2xl border-2 border-slate-700 bg-gradient-to-b from-[#162133] to-[#080D17] p-3 shadow-[0_-10px_30px_rgba(0,0,0,0.85)] select-none touch-none ${
              'cursor-ns-resize'
            }`}
          >
            <input
              type="range"
              min="0"
              max="100"
              value={throttle}
              aria-label={t('Thrust')}
              onChange={(event) => setThrottle(Number(event.target.value))}
              className="absolute inset-0 z-10 m-0 h-full w-full cursor-ns-resize opacity-0 [direction:rtl] [writing-mode:vertical-lr]"
            />
            <div className="absolute inset-y-3 left-2 flex flex-col justify-between font-mono text-[8px] sm:text-[9px] text-slate-400 pointer-events-none">
              <span className={throttle >= 88 ? 'text-amber-300 font-bold' : ''}>TO/GA</span>
              <span className={throttle >= 68 && throttle < 88 ? 'text-sky-300 font-bold' : ''}>CLB</span>
              <span className={throttle >= 32 && throttle < 68 ? 'text-emerald-300 font-bold' : ''}>CRZ</span>
              <span className={throttle < 32 ? 'text-slate-200 font-bold' : ''}>IDLE</span>
            </div>

            <div className="ml-8 mr-2 h-full flex items-center justify-around relative">
              <div className="w-2.5 h-full rounded-full bg-slate-950 border border-slate-700/80 relative overflow-hidden">
                <div
                  className="absolute bottom-0 inset-x-0 bg-gradient-to-t from-sky-500 to-amber-400 transition-all duration-75"
                  style={{ height: `${throttle}%` }}
                />
              </div>
              <div className="w-2.5 h-full rounded-full bg-slate-950 border border-slate-700/80 relative overflow-hidden">
                <div
                  className="absolute bottom-0 inset-x-0 bg-gradient-to-t from-sky-500 to-amber-400 transition-all duration-75"
                  style={{ height: `${throttle}%` }}
                />
              </div>

              <div
                className="absolute inset-x-0 flex items-center justify-between px-0.5 transition-all duration-75"
                style={{
                  bottom: `calc(${throttle}% - 16px)`
                }}
              >
                {[1, 2].map((num) => (
                  <div
                    key={num}
                    className="w-6 sm:w-11 h-8 rounded-lg bg-gradient-to-b from-slate-200 via-slate-400 to-slate-700 border-2 border-slate-900 shadow-[0_6px_14px_rgba(0,0,0,0.85)] flex flex-col items-center justify-center"
                  >
                    <span className="w-5 h-1 rounded-full bg-amber-500 mb-0.5" />
                    <span className="font-mono text-[8px] font-bold text-slate-950 leading-none">
                      ENG {num}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
