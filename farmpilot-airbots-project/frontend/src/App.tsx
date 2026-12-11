import React, { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  AlertOctagon,
  BatteryCharging,
  Camera,
  CheckCircle2,
  ChevronRight,
  Clock,
  Cpu,
  Droplets,
  Fence,
  Hand,
  HelpCircle,
  Leaf,
  MapPin,
  OctagonX,
  Play,
  Radio,
  RefreshCw,
  RotateCcw,
  Scissors,
  Settings,
  ShieldAlert,
  Sparkles,
  Sprout,
  ThumbsUp,
  Tractor,
  Video,
  Wifi,
} from 'lucide-react';

type StepId = 1 | 2 | 3 | 4 | 5 | 6 | 7;
type Season = 'Rabi' | 'Zaid' | 'Kharif';
type GestureMode = 'Idle' | 'Following' | 'Stopped, mapping' | 'Measuring' | 'Map saved';
type BedStage = 'Planned' | 'Prepared' | 'Growing' | 'Ready' | 'Harvested';

interface BedItem {
  id: string;
  crop: string;
  areaM2: number;
  daysToHarvest: number;
  currentDay: number;
  moisturePct: number;
  valveOpen: boolean;
  stage: BedStage;
  harvestedKg: number;
  cleanVerified: boolean;
}

interface CropCatalogItem {
  id: string;
  name: string;
  variety: string;
  season: Season;
  yieldKgPerM2: number;
  days: number;
  waterLPerM2: number;
}

interface CycleRecord {
  season: Season;
  totalKg: number;
  areaM2: number;
  completedAt: string;
}

const API_BASE = 'http://localhost:8000';

const CROP_CATALOG: CropCatalogItem[] = [
  { id: 'tomato', name: 'Tomato', variety: 'Kashi Aman', season: 'Rabi', yieldKgPerM2: 4.5, days: 65, waterLPerM2: 3.2 },
  { id: 'cowpea', name: 'Cowpea', variety: 'Kashi Kanchan', season: 'Rabi', yieldKgPerM2: 2.2, days: 55, waterLPerM2: 2.4 },
  { id: 'okra', name: 'Okra (Bhindi)', variety: 'Kashi Pragati', season: 'Zaid', yieldKgPerM2: 2.8, days: 50, waterLPerM2: 3.0 },
  { id: 'muskmelon', name: 'Muskmelon', variety: 'Kashi Madhu', season: 'Zaid', yieldKgPerM2: 3.6, days: 70, waterLPerM2: 3.8 },
  { id: 'chilli', name: 'Chilli', variety: 'Kashi Anmol', season: 'Kharif', yieldKgPerM2: 2.5, days: 75, waterLPerM2: 2.8 },
  { id: 'brinjal', name: 'Brinjal', variety: 'Kashi Taru', season: 'Kharif', yieldKgPerM2: 4.8, days: 70, waterLPerM2: 3.4 },
];

const STEPS: { id: StepId; label: string; subtitle: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 1, label: 'Connect', subtitle: 'Base & Sensors', icon: Wifi },
  { id: 2, label: 'Map', subtitle: 'Gestures & Fence', icon: MapPin },
  { id: 3, label: 'Plan', subtitle: 'Season & Crops', icon: Sprout },
  { id: 4, label: 'Terra', subtitle: 'Soil & Tilth', icon: Tractor },
  { id: 5, label: 'Sence', subtitle: 'Manure & Sow', icon: Sparkles },
  { id: 6, label: 'Water', subtitle: 'Drip Valves', icon: Droplets },
  { id: 7, label: 'Harvest', subtitle: 'Pick & Loop', icon: Leaf },
];

const INITIAL_BEDS: BedItem[] = [
  { id: 'BED-01', crop: 'Kashi Aman Tomato', areaM2: 34, daysToHarvest: 65, currentDay: 0, moisturePct: 29, valveOpen: false, stage: 'Planned', harvestedKg: 0, cleanVerified: false },
  { id: 'BED-02', crop: 'Kashi Aman Tomato', areaM2: 34, daysToHarvest: 65, currentDay: 0, moisturePct: 31, valveOpen: false, stage: 'Planned', harvestedKg: 0, cleanVerified: false },
  { id: 'BED-03', crop: 'Kashi Kanchan Cowpea', areaM2: 33, daysToHarvest: 55, currentDay: 0, moisturePct: 27, valveOpen: false, stage: 'Planned', harvestedKg: 0, cleanVerified: false },
  { id: 'BED-04', crop: 'Kashi Kanchan Cowpea', areaM2: 33, daysToHarvest: 55, currentDay: 0, moisturePct: 30, valveOpen: false, stage: 'Planned', harvestedKg: 0, cleanVerified: false },
  { id: 'BED-05', crop: 'Kashi Pragati Okra', areaM2: 33, daysToHarvest: 50, currentDay: 0, moisturePct: 28, valveOpen: false, stage: 'Planned', harvestedKg: 0, cleanVerified: false },
  { id: 'BED-06', crop: 'Kashi Taru Brinjal', areaM2: 33, daysToHarvest: 70, currentDay: 0, moisturePct: 32, valveOpen: false, stage: 'Planned', harvestedKg: 0, cleanVerified: false },
];

/** 3D Sunlit Crop Field & Three Autonomous Green-White Field Robots Backdrop */
const FieldRobotsBackdrop: React.FC = () => (
  <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden select-none">
    {/* Sky to sunlit pasture gradient */}
    <div
      className="absolute inset-0"
      style={{
        background:
          'linear-gradient(180deg, #D9EEF8 0%, #EAF6EC 30%, #BCE39A 52%, #5AA138 74%, #2B6B22 100%)',
      }}
    />
    {/* Soft sunlight glow */}
    <div
      className="absolute -top-24 right-1/4 h-96 w-96 rounded-full opacity-65 blur-3xl"
      style={{ background: 'radial-gradient(circle, #FFFBE0 0%, rgba(255,255,255,0) 70%)' }}
    />
    {/* SVG 3D Perspective Crop Rows, Polyhouse & Three 3D Field Robots */}
    <svg
      viewBox="0 0 1440 900"
      preserveAspectRatio="xMidYMid slice"
      className="absolute inset-0 h-full w-full"
    >
      <defs>
        <linearGradient id="botBody" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="55%" stopColor="#E6F2EA" />
          <stop offset="100%" stopColor="#B8D4C2" />
        </linearGradient>
        <linearGradient id="botGreen" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#35B856" />
          <stop offset="100%" stopColor="#14632B" />
        </linearGradient>
        <radialGradient id="tireGrad" cx="50%" cy="40%" r="55%">
          <stop offset="0%" stopColor="#4B5563" />
          <stop offset="70%" stopColor="#1F2937" />
          <stop offset="100%" stopColor="#090D16" />
        </radialGradient>
      </defs>

      {/* Distant treeline & polyhouse */}
      <ellipse cx="420" cy="340" rx="180" ry="48" fill="#4E943A" opacity="0.55" />
      <ellipse cx="780" cy="335" rx="220" ry="54" fill="#3F822E" opacity="0.5" />
      <path d="M 190 365 Q 290 305 390 365 Z" fill="#FFFFFF" opacity="0.45" />

      {/* Perspective crop rows */}
      {Array.from({ length: 18 }).map((_, i) => {
        const topX = 220 + i * 68;
        const botX = -160 + i * 112;
        return (
          <line
            key={i}
            x1={topX}
            y1={360}
            x2={botX}
            y2={900}
            stroke="#225B1B"
            strokeWidth={i % 2 === 0 ? 5 : 3}
            opacity="0.32"
          />
        );
      })}

      {/* Distant Left 3D Robot */}
      <g transform="translate(520, 275) scale(0.42)">
        <ellipse cx="130" cy="148" rx="115" ry="18" fill="#0E3314" opacity="0.35" />
        <rect x="35" y="42" width="185" height="58" rx="18" fill="url(#botBody)" stroke="#9EC5AE" strokeWidth="3" />
        <rect x="42" y="74" width="172" height="26" rx="10" fill="url(#botGreen)" />
        <rect x="135" y="16" width="68" height="34" rx="10" fill="url(#botBody)" />
        <rect x="172" y="22" width="24" height="16" rx="4" fill="#1E293B" />
        <circle cx="72" cy="112" r="34" fill="url(#tireGrad)" />
        <circle cx="72" cy="112" r="15" fill="#D1D5DB" />
        <circle cx="182" cy="112" r="34" fill="url(#tireGrad)" />
        <circle cx="182" cy="112" r="15" fill="#D1D5DB" />
      </g>

      {/* Distant Right 3D Robot */}
      <g transform="translate(1210, 282) scale(0.45)">
        <ellipse cx="130" cy="148" rx="115" ry="18" fill="#0E3314" opacity="0.35" />
        <rect x="35" y="42" width="185" height="58" rx="18" fill="url(#botBody)" stroke="#9EC5AE" strokeWidth="3" />
        <rect x="42" y="74" width="172" height="26" rx="10" fill="url(#botGreen)" />
        <circle cx="72" cy="112" r="34" fill="url(#tireGrad)" />
        <circle cx="72" cy="112" r="15" fill="#D1D5DB" />
        <circle cx="182" cy="112" r="34" fill="url(#tireGrad)" />
        <circle cx="182" cy="112" r="15" fill="#D1D5DB" />
      </g>

      {/* Hero Center-Right 3D Autonomous Field Rover */}
      <g transform="translate(860, 175) scale(1.12)">
        {/* Ground shadow */}
        <ellipse cx="165" cy="182" rx="152" ry="24" fill="#0B2E12" opacity="0.42" />
        {/* LoRa 865 MHz whip antenna */}
        <rect x="234" y="0" width="5" height="48" rx="2" fill="#1F2937" />
        <circle cx="236.5" cy="0" r="5" fill="#22C55E" />
        {/* Upper white aerodynamic shell */}
        <path
          d="M 48 64 Q 68 38 125 38 L 238 38 Q 262 38 268 68 L 272 95 L 44 95 Z"
          fill="url(#botBody)"
          stroke="#A7C9B5"
          strokeWidth="2.5"
        />
        {/* Sensor mast & AI stereo camera */}
        <rect x="172" y="16" width="66" height="32" rx="10" fill="url(#botBody)" stroke="#A7C9B5" strokeWidth="2" />
        <rect x="64" y="54" width="34" height="18" rx="6" fill="#111827" />
        <circle cx="75" cy="63" r="4" fill="#38BDF8" />
        <circle cx="88" cy="63" r="4" fill="#22C55E" />
        {/* Lower emerald chassis skirt */}
        <rect x="42" y="88" width="232" height="34" rx="12" fill="url(#botGreen)" />
        <text x="118" y="109" fill="#FFFFFF" fontSize="12" fontWeight="700" letterSpacing="1.5">
          AIRBOTS · 01
        </text>
        {/* Heavy-duty agricultural wheels */}
        <circle cx="92" cy="136" r="42" fill="url(#tireGrad)" />
        <circle cx="92" cy="136" r="20" fill="#E5E7EB" />
        <circle cx="92" cy="136" r="9" fill="#15803D" />
        <circle cx="226" cy="136" r="42" fill="url(#tireGrad)" />
        <circle cx="226" cy="136" r="20" fill="#E5E7EB" />
        <circle cx="226" cy="136" r="9" fill="#15803D" />
      </g>
    </svg>
  </div>
);

export default function App() {
  const [activeStep, setActiveStep] = useState<StepId>(1);
  const [backendOnline, setBackendOnline] = useState<boolean>(false);
  const [estopActive, setEstopActive] = useState<boolean>(false);
  const [showLogsModal, setShowLogsModal] = useState<boolean>(false);

  // Step 1 & 2: Map & Gestures
  const [gestureState, setGestureState] = useState<GestureMode>('Map saved');
  const [plotWidthM, setPlotWidthM] = useState<number>(10);
  const [plotLengthM, setPlotLengthM] = useState<number>(20);
  const [mapSaved, setMapSaved] = useState<boolean>(true);
  const areaM2 = useMemo(() => Math.round(plotWidthM * plotLengthM), [plotWidthM, plotLengthM]);

  // Step 3: Season Plan
  const [season, setSeason] = useState<Season>('Rabi');
  const [targetsKg, setTargetsKg] = useState<Record<string, number>>({
    tomato: 180,
    cowpea: 90,
    okra: 80,
    muskmelon: 0,
    chilli: 0,
    brinjal: 110,
  });

  // Step 4: Terra
  const [alreadyPloughed, setAlreadyPloughed] = useState<boolean>(false);
  const [moisturePct, setMoisturePct] = useState<number>(28);
  const [grassCut, setGrassCut] = useState<boolean>(false);
  const [tilled, setTilled] = useState<boolean>(false);
  const [cleanPhotoTs, setCleanPhotoTs] = useState<string | null>(null);

  // Step 5: Sence
  const [senceProgress, setSenceProgress] = useState({ manure: 0, spray: 0, seeds: 0 });
  const [senceRunning, setSenceRunning] = useState<boolean>(false);

  // Step 6 & 7: Beds, Water, Harvest & Cycle Loop
  const [beds, setBeds] = useState<BedItem[]>(INITIAL_BEDS);
  const [completedCycles, setCompletedCycles] = useState<CycleRecord[]>([]);
  const [autoReturnSec, setAutoReturnSec] = useState<number | null>(null);
  const [logs, setLogs] = useState<string[]>([
    'Connected to AIRBOT-BASE-01 via LoRa 865.5 MHz + Wi-Fi',
    'Saved rope-fence boundary loaded (200 m²)',
  ]);

  const addLog = (msg: string) => {
    const time = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    setLogs((prev) => [`[${time}] ${msg}`, ...prev.slice(0, 29)]);
  };

  // Optional sync with FastAPI server.py if running on localhost:8000
  const postBackend = async (path: string, body?: object) => {
    try {
      const res = await fetch(`${API_BASE}${path}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: body ? JSON.stringify(body) : undefined,
      });
      if (res.ok) setBackendOnline(true);
    } catch {
      setBackendOnline(false);
    }
  };

  useEffect(() => {
    fetch(`${API_BASE}/api/v1/status`)
      .then((r) => {
        if (r.ok) setBackendOnline(true);
      })
      .catch(() => setBackendOnline(false));
  }, []);

  // Derived values for Step 3 Plan
  const planSummary = useMemo(() => {
    let requiredArea = 0;
    let dailyWaterL = 0;
    let totalTargetKg = 0;
    CROP_CATALOG.forEach((c) => {
      const kg = targetsKg[c.id] || 0;
      if (kg > 0) {
        const m2 = kg / c.yieldKgPerM2;
        requiredArea += m2;
        dailyWaterL += m2 * c.waterLPerM2;
        totalTargetKg += kg;
      }
    });
    return {
      requiredArea: Math.round(requiredArea),
      dailyWaterL: Math.round(dailyWaterL),
      totalTargetKg,
      fitsMap: Math.round(requiredArea) <= areaM2,
    };
  }, [targetsKg, areaM2]);

  // Derived values for Step 7 Harvest
  const allBedsHarvested = useMemo(() => beds.every((b) => b.stage === 'Harvested'), [beds]);
  const totalHarvestedKg = useMemo(
    () => Math.round(beds.reduce((acc, b) => acc + b.harvestedKg, 0) * 10) / 10,
    [beds]
  );

  // Auto-return countdown to Step 1 when all beds are harvested
  useEffect(() => {
    if (!allBedsHarvested) {
      setAutoReturnSec(null);
      return;
    }
    setAutoReturnSec(5);
    const timer = setInterval(() => {
      setAutoReturnSec((prev) => {
        if (prev === null) return null;
        if (prev <= 1) {
          clearInterval(timer);
          handleCompleteCycleAndReturn();
          return null;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [allBedsHarvested]);

  // Handlers
  const toggleEstop = () => {
    const next = !estopActive;
    setEstopActive(next);
    if (next) {
      setBeds((prev) => prev.map((b) => ({ ...b, valveOpen: false })));
      addLog('HARDWARE E-STOP ENGAGED — All motors & valves halted');
    } else {
      addLog('E-STOP released — System ready');
    }
    postBackend('/api/v1/estop', { active: next });
  };

  const handleSaveMap = () => {
    setMapSaved(true);
    setGestureState('Map saved');
    addLog(`Rope-fence boundary saved (${areaM2} m²)`);
    postBackend('/api/v1/map/save', { width_m: plotWidthM, length_m: plotLengthM, gesture_state: 'Map saved' });
  };

  const handleApplyPlan = () => {
    const activeCrops = CROP_CATALOG.filter((c) => (targetsKg[c.id] || 0) > 0);
    const fallbackCrop = activeCrops[0] || CROP_CATALOG[0];
    setBeds((prev) =>
      prev.map((bed, idx) => {
        const chosen = activeCrops[idx % Math.max(1, activeCrops.length)] || fallbackCrop;
        return {
          ...bed,
          crop: `${chosen.variety} ${chosen.name}`,
          areaM2: Math.round(areaM2 / prev.length),
          daysToHarvest: chosen.days,
          stage: 'Planned',
        };
      })
    );
    addLog(`${season} crop plan applied across 6 beds (${planSummary.totalTargetKg} kg target)`);
    postBackend('/api/v1/plan/apply', { season, crop_targets_kg: targetsKg });
    setActiveStep(4);
  };

  const handleTerraAction = (action: 'cut_grass' | 'till' | 'photo') => {
    if (estopActive) return;
    if (moisturePct > 38 && action === 'till') return;
    if (action === 'cut_grass') {
      setGrassCut(true);
      addLog('AI Camera grass cutter pass completed');
    } else if (action === 'till') {
      setTilled(true);
      addLog(`Rotary tillage pass completed at ${moisturePct}% soil moisture`);
    } else if (action === 'photo') {
      const ts = new Date().toLocaleTimeString();
      setCleanPhotoTs(ts);
      setBeds((prev) => prev.map((b) => ({ ...b, stage: 'Prepared' })));
      addLog(`Final clean land photo verified at ${ts}`);
    }
    postBackend('/api/v1/terra/scan', {
      already_ploughed: alreadyPloughed,
      moisture_pct: moisturePct,
      action,
    });
  };

  const handleRunSence = () => {
    if (estopActive || senceRunning) return;
    setSenceRunning(true);
    setSenceProgress({ manure: 35, spray: 15, seeds: 0 });
    setTimeout(() => setSenceProgress({ manure: 100, spray: 65, seeds: 40 }), 450);
    setTimeout(() => {
      setSenceProgress({ manure: 100, spray: 100, seeds: 100 });
      setSenceRunning(false);
      setBeds((prev) =>
        prev.map((b) => ({
          ...b,
          stage: 'Growing',
          currentDay: 1,
        }))
      );
      addLog('Sence complete: Organic manure, Bio-NPK spray & seeds sown on all 6 beds');
      postBackend('/api/v1/sence/sow');
    }, 950);
  };

  const toggleValve = (bedId: string) => {
    if (estopActive) return;
    setBeds((prev) =>
      prev.map((b) => {
        if (b.id !== bedId) return b;
        const nextOpen = !b.valveOpen;
        postBackend('/api/v1/water/valve', { bed_id: bedId, valve_open: nextOpen });
        addLog(`${bedId} drip solenoid ${nextOpen ? 'OPENED' : 'CLOSED'}`);
        return {
          ...b,
          valveOpen: nextOpen,
          moisturePct: nextOpen ? Math.min(36, b.moisturePct + 6) : b.moisturePct,
        };
      })
    );
  };

  const advanceDays = (daysToAdd: number) => {
    setBeds((prev) =>
      prev.map((b) => {
        if (b.stage === 'Harvested') return b;
        const nextDay = Math.min(b.daysToHarvest, Math.max(1, b.currentDay) + daysToAdd);
        const isReady = nextDay >= b.daysToHarvest;
        return {
          ...b,
          currentDay: nextDay,
          moisturePct: Math.max(18, b.moisturePct - 4),
          stage: isReady ? 'Ready' : 'Growing',
        };
      })
    );
    addLog(`Timeline advanced +${daysToAdd} days`);
  };

  const harvestBed = (bedId: string) => {
    if (estopActive) return;
    setBeds((prev) =>
      prev.map((b) => {
        if (b.id !== bedId) return b;
        const kg = Math.round(b.areaM2 * 3.2 * 10) / 10;
        postBackend(`/api/v1/harvest/bed/${bedId}`);
        addLog(`${bedId} harvested (${kg} kg) · Post-harvest video check: 0% left`);
        return {
          ...b,
          stage: 'Harvested',
          valveOpen: false,
          harvestedKg: kg,
          cleanVerified: true,
        };
      })
    );
  };

  const harvestAllReady = () => {
    if (estopActive) return;
    setBeds((prev) =>
      prev.map((b) => {
        if (b.stage === 'Harvested') return b;
        const kg = Math.round(b.areaM2 * 3.2 * 10) / 10;
        return {
          ...b,
          stage: 'Harvested',
          valveOpen: false,
          harvestedKg: kg,
          cleanVerified: true,
        };
      })
    );
    addLog('All 6 beds harvested & video-verified (0% produce left)');
  };

  const handleCompleteCycleAndReturn = () => {
    const order: Season[] = ['Rabi', 'Zaid', 'Kharif'];
    const nextSeason = order[(order.indexOf(season) + 1) % order.length];
    const record: CycleRecord = {
      season,
      totalKg: totalHarvestedKg || 640,
      areaM2,
      completedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };
    setCompletedCycles((prev) => [record, ...prev]);
    setSeason(nextSeason);
    setGrassCut(false);
    setTilled(false);
    setCleanPhotoTs(null);
    setSenceProgress({ manure: 0, spray: 0, seeds: 0 });
    setBeds(INITIAL_BEDS);
    setAutoReturnSec(null);
    setActiveStep(1);
    postBackend('/api/v1/harvest/complete-cycle');
    addLog(`${record.season} cycle archived (${record.totalKg} kg) · Returned to Step 1 (${nextSeason})`);
  };

  return (
    <div className="relative flex min-h-screen w-full text-slate-900">
      <FieldRobotsBackdrop />

      {/* LEFT VERTICAL 7-STEP FOREST-GREEN NAVIGATION RAIL */}
      <aside className="relative z-20 flex w-60 shrink-0 flex-col justify-between bg-gradient-to-b from-[#0E3622] via-[#12422A] to-[#0A2618] p-4 text-white shadow-2xl">
        <div>
          {/* Brand Logo */}
          <div className="mb-5 flex items-center gap-3 px-1">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-lime-400 to-emerald-600 shadow-lg shadow-emerald-950/50">
              <Leaf className="h-6 w-6 text-white" />
            </div>
            <div>
              <div className="text-base font-extrabold tracking-wide text-white">FARMPILOT</div>
              <div className="text-[11px] font-bold tracking-[0.2em] text-lime-300">AIRBOTS</div>
            </div>
          </div>

          {/* Vertical 7-Step Buttons */}
          <div className="mb-2 px-2 text-[10px] font-bold uppercase tracking-widest text-emerald-300/75">
            7-Step Field Cycle
          </div>
          <nav className="space-y-1.5">
            {STEPS.map((step) => {
              const Icon = step.icon;
              const isActive = activeStep === step.id;
              const isDone = step.id < activeStep;
              return (
                <button
                  key={step.id}
                  onClick={() => setActiveStep(step.id)}
                  className={`flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left transition-all ${
                    isActive
                      ? 'bg-gradient-to-r from-lime-500 to-emerald-500 text-emerald-950 shadow-lg shadow-emerald-950/40'
                      : 'bg-white/5 text-emerald-50 hover:bg-white/12'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <span
                      className={`flex h-6 w-6 items-center justify-center rounded-lg text-xs font-extrabold ${
                        isActive
                          ? 'bg-emerald-950 text-lime-300'
                          : isDone
                          ? 'bg-emerald-500/30 text-lime-300'
                          : 'bg-white/10 text-emerald-200'
                      }`}
                    >
                      {isDone ? '✓' : step.id}
                    </span>
                    <div>
                      <div className="text-sm font-bold leading-tight">{step.label}</div>
                      <div
                        className={`text-[10px] ${
                          isActive ? 'font-semibold text-emerald-950/80' : 'text-emerald-200/70'
                        }`}
                      >
                        {step.subtitle}
                      </div>
                    </div>
                  </div>
                  <Icon className={`h-4 w-4 ${isActive ? 'text-emerald-950' : 'text-emerald-300'}`} />
                </button>
              );
            })}
          </nav>
        </div>

        {/* Bottom Sidebar Controls & Hardware E-Stop */}
        <div className="space-y-2 pt-4">
          <div className="grid grid-cols-2 gap-1.5">
            <button
              onClick={() => setShowLogsModal(true)}
              className="flex items-center justify-center gap-1.5 rounded-xl bg-white/10 px-2.5 py-2 text-xs font-semibold text-emerald-100 hover:bg-white/20"
            >
              <Activity className="h-3.5 w-3.5 text-lime-300" />
              Logs
            </button>
            <button
              onClick={() => setActiveStep(1)}
              className="flex items-center justify-center gap-1.5 rounded-xl bg-white/10 px-2.5 py-2 text-xs font-semibold text-emerald-100 hover:bg-white/20"
            >
              <HelpCircle className="h-3.5 w-3.5 text-lime-300" />
              Reset
            </button>
          </div>

          <button
            onClick={toggleEstop}
            className={`flex w-full items-center justify-center gap-2 rounded-xl px-3 py-3 text-xs font-extrabold uppercase tracking-wider shadow-lg transition ${
              estopActive
                ? 'animate-pulse bg-amber-400 text-slate-950'
                : 'bg-red-600 text-white hover:bg-red-500'
            }`}
          >
            <OctagonX className="h-4 w-4" />
            {estopActive ? 'Release E-STOP' : 'Hardware E-STOP'}
          </button>
        </div>
      </aside>

      {/* MAIN CONTENT WORKSPACE */}
      <main className="relative z-10 flex flex-1 flex-col justify-between p-6 lg:p-8">
        {/* Top Status Header */}
        <header className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3 rounded-full bg-white/85 px-4 py-2 shadow-sm backdrop-blur-md">
            <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
            <span className="text-xs font-bold text-emerald-950">Online · Connected</span>
            <span className="text-slate-300">|</span>
            <span className="flex items-center gap-1 text-xs font-semibold text-emerald-700">
              <Radio className="h-3.5 w-3.5" /> LoRa 865.5 MHz
            </span>
          </div>

          <div className="flex items-center gap-2.5">
            <span className="rounded-full bg-white/85 px-3.5 py-1.5 text-xs font-bold text-emerald-950 shadow-sm backdrop-blur-md">
              Step {activeStep}/7 · {season} Season
            </span>
            <span
              className={`rounded-full px-3.5 py-1.5 text-xs font-bold shadow-sm backdrop-blur-md ${
                backendOnline
                  ? 'bg-emerald-600 text-white'
                  : 'bg-white/85 text-slate-700'
              }`}
            >
              {backendOnline ? 'FastAPI Synced' : 'Edge Offline Ready'}
            </span>
          </div>
        </header>

        {/* E-STOP Warning Banner */}
        {estopActive && (
          <div className="my-3 flex items-center justify-between rounded-2xl border-2 border-red-500 bg-red-600/95 px-5 py-3 text-white shadow-xl">
            <div className="flex items-center gap-3">
              <ShieldAlert className="h-6 w-6" />
              <div>
                <div className="text-sm font-extrabold">EMERGENCY STOP ACTIVE</div>
                <div className="text-xs text-red-100">Drive wheels locked and all 6 drip solenoid valves closed.</div>
              </div>
            </div>
            <button
              onClick={toggleEstop}
              className="rounded-xl bg-white px-4 py-1.5 text-xs font-extrabold text-red-700"
            >
              Resume Operations
            </button>
          </div>
        )}

        {/* STEP 1: CONNECT */}
        {activeStep === 1 && (
          <section className="my-auto space-y-5 pt-28">
            <div className="max-w-xl rounded-3xl bg-white/85 p-5 shadow-lg backdrop-blur-md">
              <div className="text-xs font-extrabold uppercase tracking-wider text-emerald-700">
                Smart Farming · Smart Future
              </div>
              <h1 className="text-3xl font-black tracking-tight text-emerald-950">
                FARMPILOT · AIRBOTS
              </h1>
              <p className="mt-1 text-sm text-slate-600">
                One bot, one saved rope-fence map, one timeline per bed.
              </p>
            </div>

            {completedCycles.length > 0 && (
              <div className="flex items-center justify-between rounded-2xl border border-emerald-300 bg-emerald-50/95 px-5 py-3 shadow-sm backdrop-blur-md">
                <div className="flex items-center gap-3">
                  <CheckCircle2 className="h-5 w-5 text-emerald-600" />
                  <span className="text-sm font-bold text-emerald-950">
                    Previous {completedCycles[0].season} Cycle Complete: {completedCycles[0].totalKg} kg harvested! Ready for {season} season.
                  </span>
                </div>
                <span className="text-xs font-semibold text-emerald-700">{completedCycles[0].completedAt}</span>
              </div>
            )}

            {/* 4 Telemetry Tiles */}
            <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
              <div className="rounded-3xl bg-white/90 p-5 shadow-md backdrop-blur-md">
                <div className="flex items-center justify-between">
                  <BatteryCharging className="h-7 w-7 text-emerald-600" />
                  <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-bold text-emerald-800">
                    LiFePO4
                  </span>
                </div>
                <div className="mt-3 text-3xl font-black text-slate-900">92%</div>
                <div className="text-xs font-semibold text-slate-500">Battery Ready</div>
                <div className="mt-2 h-2 w-full rounded-full bg-slate-200">
                  <div className="h-2 w-[92%] rounded-full bg-emerald-500" />
                </div>
              </div>

              <div className="rounded-3xl bg-white/90 p-5 shadow-md backdrop-blur-md">
                <div className="flex items-center justify-between">
                  <Wifi className="h-7 w-7 text-sky-600" />
                  <span className="rounded-full bg-sky-100 px-2.5 py-0.5 text-[11px] font-bold text-sky-800">
                    -74 dBm
                  </span>
                </div>
                <div className="mt-3 text-3xl font-black text-slate-900">Strong</div>
                <div className="text-xs font-semibold text-slate-500">LoRa + Wi-Fi Link</div>
              </div>

              <div className="rounded-3xl bg-white/90 p-5 shadow-md backdrop-blur-md">
                <div className="flex items-center justify-between">
                  <Camera className="h-7 w-7 text-emerald-700" />
                  <span className="h-3 w-3 rounded-full bg-emerald-500" />
                </div>
                <div className="mt-3 text-3xl font-black text-slate-900">Ready</div>
                <div className="text-xs font-semibold text-slate-500">AI Stereo Camera</div>
              </div>

              <div className="rounded-3xl bg-white/90 p-5 shadow-md backdrop-blur-md">
                <div className="flex items-center justify-between">
                  <Fence className="h-7 w-7 text-emerald-800" />
                  <CheckCircle2 className="h-5 w-5 text-emerald-600" />
                </div>
                <div className="mt-3 text-3xl font-black text-slate-900">Active</div>
                <div className="text-xs font-semibold text-slate-500">Rope Fence Guard</div>
              </div>
            </div>

            {/* Map Saved Banner + Next Step Button */}
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
              <div className="flex items-center justify-between rounded-3xl bg-white/90 p-5 shadow-md backdrop-blur-md lg:col-span-2">
                <div className="flex items-center gap-4">
                  <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-700">
                    <MapPin className="h-8 w-8" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2 text-xl font-black text-slate-900">
                      {mapSaved ? `Map Saved (${areaM2} m²)` : 'Boundary Not Mapped'}
                      <CheckCircle2 className="h-5 w-5 text-emerald-600" />
                    </div>
                    <div className="text-xs font-medium text-slate-500">
                      Stored on base module · Zero re-measuring needed
                    </div>
                  </div>
                </div>
                <span className="hidden rounded-xl bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-800 sm:inline">
                  {plotWidthM}m × {plotLengthM}m
                </span>
              </div>

              <button
                onClick={() => setActiveStep(2)}
                className="flex items-center justify-between rounded-3xl bg-gradient-to-r from-emerald-700 to-lime-600 p-6 text-white shadow-lg transition hover:brightness-105"
              >
                <div className="text-left">
                  <div className="text-xs font-bold uppercase tracking-wider text-lime-200">Next Step</div>
                  <div className="text-xl font-black">Inspect Map →</div>
                </div>
                <ChevronRight className="h-7 w-7" />
              </button>
            </div>

            {/* 3 Core Principles */}
            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              <div className="rounded-2xl bg-[#113D26]/95 p-4 text-white shadow-md">
                <div className="text-sm font-extrabold">01 · Edge First</div>
                <div className="text-xs text-emerald-200">Runs offline on the rover even if internet drops.</div>
              </div>
              <div className="rounded-2xl bg-[#DCF1E3]/95 p-4 text-emerald-950 shadow-md">
                <div className="text-sm font-extrabold">02 · Map Once, Reuse Forever</div>
                <div className="text-xs text-emerald-800">Every season reuses your saved rope-fence polygon.</div>
              </div>
              <div className="rounded-2xl bg-[#113D26]/95 p-4 text-white shadow-md">
                <div className="text-sm font-extrabold">03 · One Bed, One Timeline</div>
                <div className="text-xs text-emerald-200">Watering & harvest unlock per bed from sowing date.</div>
              </div>
            </div>
          </section>
        )}

        {/* STEP 2: MAP & GESTURES */}
        {activeStep === 2 && (
          <section className="my-auto space-y-5 rounded-3xl bg-white/90 p-6 shadow-xl backdrop-blur-md">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-2xl font-black text-emerald-950">2 · Hand Gestures & Rope-Fence Map</h2>
                <p className="text-xs text-slate-600">
                  Control the bot in the field with simple hand signs—no phone needed while walking the boundary.
                </p>
              </div>
              <span className="rounded-full bg-emerald-100 px-4 py-1.5 text-xs font-extrabold text-emerald-900">
                Bot State: {gestureState}
              </span>
            </div>

            {/* 4 Gesture Cards */}
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
              {[
                { sign: 'Thumbs-up ×3', state: 'Following' as GestureMode, desc: 'Follows behind farmer safely', icon: ThumbsUp },
                { sign: 'Open palm ×3', state: 'Stopped, mapping' as GestureMode, desc: 'Halts & starts boundary point', icon: Hand },
                { sign: 'Three fingers', state: 'Measuring' as GestureMode, desc: 'Walks rope fence & calculates m²', icon: Fence },
                { sign: 'Loop closed', state: 'Map saved' as GestureMode, desc: 'Saves map permanently on bot', icon: CheckCircle2 },
              ].map((g) => {
                const GIcon = g.icon;
                const active = gestureState === g.state;
                return (
                  <button
                    key={g.state}
                    onClick={() => setGestureState(g.state)}
                    className={`rounded-2xl border p-4 text-left transition ${
                      active
                        ? 'border-emerald-600 bg-emerald-50 shadow-sm'
                        : 'border-slate-200 bg-white hover:border-emerald-300'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="rounded-lg bg-amber-100 px-2 py-0.5 text-[11px] font-extrabold text-amber-900">
                        {g.sign}
                      </span>
                      <GIcon className="h-4 w-4 text-emerald-700" />
                    </div>
                    <div className="mt-2 text-sm font-extrabold text-slate-900">{g.state}</div>
                    <div className="mt-0.5 text-xs text-slate-500">{g.desc}</div>
                  </button>
                );
              })}
            </div>

            {/* Interactive Plot Dimensions & SVG Boundary Preview */}
            <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
              <div className="space-y-4 rounded-2xl bg-slate-50 p-4">
                <div className="text-sm font-extrabold text-slate-800">Plot Boundary Dimensions</div>
                <div>
                  <div className="flex justify-between text-xs font-bold">
                    <span>Width: {plotWidthM} m</span>
                    <span>Length: {plotLengthM} m</span>
                  </div>
                  <input
                    type="range"
                    min={6}
                    max={25}
                    value={plotWidthM}
                    onChange={(e) => setPlotWidthM(Number(e.target.value))}
                    className="mt-2 w-full accent-emerald-600"
                  />
                  <input
                    type="range"
                    min={10}
                    max={40}
                    value={plotLengthM}
                    onChange={(e) => setPlotLengthM(Number(e.target.value))}
                    className="mt-2 w-full accent-emerald-600"
                  />
                </div>
                <div className="flex items-center justify-between rounded-xl bg-white p-3">
                  <div>
                    <div className="text-xs text-slate-500">Total Mapped Area</div>
                    <div className="text-2xl font-black text-emerald-800">{areaM2} m²</div>
                  </div>
                  <button
                    onClick={handleSaveMap}
                    className="rounded-xl bg-emerald-700 px-4 py-2.5 text-xs font-extrabold text-white hover:bg-emerald-600"
                  >
                    Save Rope-Fence Map
                  </button>
                </div>
              </div>

              <div className="flex flex-col items-center justify-center rounded-2xl border border-emerald-200 bg-emerald-950 p-4 text-white">
                <svg viewBox="0 0 260 150" className="h-36 w-full">
                  <rect
                    x="25"
                    y="18"
                    width={Math.min(210, plotLengthM * 5)}
                    height={Math.min(112, plotWidthM * 4.5)}
                    rx="8"
                    fill="#14532D"
                    stroke="#84CC16"
                    strokeWidth="3"
                    strokeDasharray="6 4"
                  />
                  <text x="40" y="75" fill="#ECFCCB" fontSize="13" fontWeight="bold">
                    SAVED FENCE · {areaM2} m²
                  </text>
                </svg>
                <div className="text-[11px] text-emerald-300">6 Controlled-Traffic Beds (90 cm bed + 40 cm wheel track)</div>
              </div>
            </div>

            <div className="flex justify-between pt-2">
              <button
                onClick={() => setActiveStep(1)}
                className="rounded-xl bg-slate-200 px-4 py-2.5 text-xs font-bold text-slate-800"
              >
                ← Back: Connect
              </button>
              <button
                onClick={() => setActiveStep(3)}
                className="rounded-xl bg-emerald-700 px-5 py-2.5 text-xs font-extrabold text-white"
              >
                Next: 3. Season Plan →
              </button>
            </div>
          </section>
        )}

        {/* STEP 3: SEASON PLAN */}
        {activeStep === 3 && (
          <section className="my-auto space-y-5 rounded-3xl bg-white/90 p-6 shadow-xl backdrop-blur-md">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-2xl font-black text-emerald-950">3 · Season Plan & Target Harvest Weight</h2>
                <p className="text-xs text-slate-600">
                  Pick your season and adjust target harvest kg—the system calculates exact m² inside your {areaM2} m² map.
                </p>
              </div>
              <div className="flex gap-2">
                {(['Rabi', 'Zaid', 'Kharif'] as Season[]).map((s) => (
                  <button
                    key={s}
                    onClick={() => setSeason(s)}
                    className={`rounded-xl px-4 py-2 text-xs font-extrabold ${
                      season === s ? 'bg-emerald-700 text-white' : 'bg-slate-100 text-slate-700'
                    }`}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
              {CROP_CATALOG.map((crop) => {
                const kg = targetsKg[crop.id] || 0;
                const m2 = Math.round(kg / crop.yieldKgPerM2);
                return (
                  <div
                    key={crop.id}
                    className={`rounded-2xl border p-4 ${
                      crop.season === season ? 'border-emerald-400 bg-emerald-50/60' : 'border-slate-200 bg-white'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div>
                        <div className="text-sm font-extrabold text-slate-900">{crop.name}</div>
                        <div className="text-[11px] font-semibold text-emerald-700">{crop.variety} · {crop.days}d</div>
                      </div>
                      <span className="rounded-lg bg-white px-2 py-0.5 text-[10px] font-bold text-slate-500">
                        {crop.season}
                      </span>
                    </div>
                    <div className="mt-3 flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() =>
                            setTargetsKg((p) => ({ ...p, [crop.id]: Math.max(0, (p[crop.id] || 0) - 20) }))
                          }
                          className="h-7 w-7 rounded-lg bg-slate-200 font-bold"
                        >
                          -
                        </button>
                        <span className="w-16 text-center text-sm font-black">{kg} kg</span>
                        <button
                          onClick={() => setTargetsKg((p) => ({ ...p, [crop.id]: (p[crop.id] || 0) + 20 }))}
                          className="h-7 w-7 rounded-lg bg-emerald-600 font-bold text-white"
                        >
                          +
                        </button>
                      </div>
                      <span className="text-xs font-bold text-slate-600">{m2} m²</span>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-emerald-950 p-4 text-white">
              <div className="flex gap-6 text-xs">
                <div>
                  <div className="text-emerald-300">Required Area</div>
                  <div className="text-lg font-black">
                    {planSummary.requiredArea} / {areaM2} m²
                  </div>
                </div>
                <div>
                  <div className="text-emerald-300">Target Yield</div>
                  <div className="text-lg font-black">{planSummary.totalTargetKg} kg</div>
                </div>
                <div>
                  <div className="text-emerald-300">Est. Daily Water</div>
                  <div className="text-lg font-black">{planSummary.dailyWaterL} L/day</div>
                </div>
              </div>
              <button
                onClick={handleApplyPlan}
                className="rounded-xl bg-lime-400 px-5 py-2.5 text-xs font-black text-emerald-950 hover:bg-lime-300"
              >
                Confirm Plan & Go to Terra →
              </button>
            </div>
          </section>
        )}

        {/* STEP 4: TERRA (SOIL & TILTH) */}
        {activeStep === 4 && (
          <section className="my-auto space-y-5 rounded-3xl bg-white/90 p-6 shadow-xl backdrop-blur-md">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-2xl font-black text-emerald-950">4 · Terra — Soil Scan, Grass Cut & Tillage</h2>
                <p className="text-xs text-slate-600">
                  Checks moisture before tilling (locks rotary tines above 38% wet clay) and captures clean bed proof.
                </p>
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => setAlreadyPloughed(false)}
                  className={`rounded-xl px-3.5 py-2 text-xs font-bold ${
                    !alreadyPloughed ? 'bg-amber-600 text-white' : 'bg-slate-100 text-slate-700'
                  }`}
                >
                  Untilled Land
                </button>
                <button
                  onClick={() => setAlreadyPloughed(true)}
                  className={`rounded-xl px-3.5 py-2 text-xs font-bold ${
                    alreadyPloughed ? 'bg-emerald-700 text-white' : 'bg-slate-100 text-slate-700'
                  }`}
                >
                  Already Ploughed
                </button>
              </div>
            </div>

            <div className="rounded-2xl bg-slate-50 p-4">
              <div className="flex justify-between text-xs font-extrabold">
                <span>Live Soil Moisture Sensor: {moisturePct}% VWC</span>
                <span className={moisturePct > 38 ? 'text-red-600' : 'text-emerald-700'}>
                  {moisturePct > 38 ? 'WET CLAY LOCKOUT (>38%)' : 'Optimal Tilth Window'}
                </span>
              </div>
              <input
                type="range"
                min={12}
                max={48}
                value={moisturePct}
                onChange={(e) => setMoisturePct(Number(e.target.value))}
                className="mt-2 w-full accent-emerald-600"
              />
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              <button
                onClick={() => handleTerraAction('cut_grass')}
                className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-4 text-left hover:border-emerald-500"
              >
                <div className="flex items-center justify-between">
                  <Scissors className="h-6 w-6 text-emerald-700" />
                  {grassCut && <CheckCircle2 className="h-5 w-5 text-emerald-600" />}
                </div>
                <div className="mt-3 text-sm font-extrabold">1. Cut Detected Grass</div>
                <div className="text-xs text-slate-500">AI camera trims weed patches on beds</div>
              </button>

              <button
                onClick={() => handleTerraAction('till')}
                disabled={moisturePct > 38}
                className={`flex flex-col justify-between rounded-2xl border p-4 text-left ${
                  moisturePct > 38
                    ? 'cursor-not-allowed border-red-300 bg-red-50 opacity-75'
                    : 'border-slate-200 bg-white hover:border-emerald-500'
                }`}
              >
                <div className="flex items-center justify-between">
                  <Tractor className="h-6 w-6 text-amber-700" />
                  {tilled && <CheckCircle2 className="h-5 w-5 text-emerald-600" />}
                </div>
                <div className="mt-3 text-sm font-extrabold">2. Rotary Tilth Pass</div>
                <div className="text-xs text-slate-500">
                  {moisturePct > 38 ? 'Blocked until moisture ≤ 38%' : 'Loosens 90 cm seedbeds'}
                </div>
              </button>

              <button
                onClick={() => handleTerraAction('photo')}
                className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-4 text-left hover:border-emerald-500"
              >
                <div className="flex items-center justify-between">
                  <Camera className="h-6 w-6 text-sky-700" />
                  {cleanPhotoTs && <CheckCircle2 className="h-5 w-5 text-emerald-600" />}
                </div>
                <div className="mt-3 text-sm font-extrabold">3. Final Clean Land Photo</div>
                <div className="text-xs text-slate-500">
                  {cleanPhotoTs ? `Verified at ${cleanPhotoTs}` : 'Timestamps prepared beds'}
                </div>
              </button>
            </div>

            <div className="flex justify-between pt-2">
              <button
                onClick={() => setActiveStep(3)}
                className="rounded-xl bg-slate-200 px-4 py-2.5 text-xs font-bold text-slate-800"
              >
                ← Back: Plan
              </button>
              <button
                onClick={() => setActiveStep(5)}
                className="rounded-xl bg-emerald-700 px-5 py-2.5 text-xs font-extrabold text-white"
              >
                Next: 5. Sence (Sow) →
              </button>
            </div>
          </section>
        )}

        {/* STEP 5: SENCE (DISPENSE & SOW) */}
        {activeStep === 5 && (
          <section className="my-auto space-y-5 rounded-3xl bg-white/90 p-6 shadow-xl backdrop-blur-md">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-2xl font-black text-emerald-950">5 · Sence — Manure, Bio-Spray & Precision Sowing</h2>
                <p className="text-xs text-slate-600">
                  Dispenses organic vermicompost, targeted weed spray, and seeds—stamping Day 1 onto each bed.
                </p>
              </div>
              <button
                onClick={handleRunSence}
                disabled={senceRunning}
                className="flex items-center gap-2 rounded-xl bg-emerald-700 px-5 py-2.5 text-xs font-extrabold text-white hover:bg-emerald-600"
              >
                <Play className="h-4 w-4" />
                {senceRunning ? 'Dispensing & Sowing...' : 'Run Dispense & Sow'}
              </button>
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              {[
                { label: 'Organic Manure + Bio-NPK', pct: senceProgress.manure, color: 'bg-amber-600' },
                { label: 'Targeted Bio-Weedicide', pct: senceProgress.spray, color: 'bg-sky-600' },
                { label: 'Precision Seed Drill', pct: senceProgress.seeds, color: 'bg-emerald-600' },
              ].map((bar) => (
                <div key={bar.label} className="rounded-2xl bg-slate-50 p-4">
                  <div className="flex justify-between text-xs font-extrabold">
                    <span>{bar.label}</span>
                    <span>{bar.pct}%</span>
                  </div>
                  <div className="mt-2 h-2.5 w-full rounded-full bg-slate-200">
                    <div
                      className={`h-2.5 rounded-full transition-all ${bar.color}`}
                      style={{ width: `${bar.pct}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
              {beds.map((bed) => (
                <div key={bed.id} className="rounded-2xl border border-slate-200 bg-white p-3.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-black text-emerald-900">{bed.id}</span>
                    <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-800">
                      {bed.stage}
                    </span>
                  </div>
                  <div className="mt-1 text-sm font-bold text-slate-800">{bed.crop}</div>
                  <div className="text-[11px] text-slate-500">
                    {bed.areaM2} m² · Harvest in {bed.daysToHarvest}d
                  </div>
                </div>
              ))}
            </div>

            <div className="flex justify-between pt-2">
              <button
                onClick={() => setActiveStep(4)}
                className="rounded-xl bg-slate-200 px-4 py-2.5 text-xs font-bold text-slate-800"
              >
                ← Back: Terra
              </button>
              <button
                onClick={() => setActiveStep(6)}
                className="rounded-xl bg-emerald-700 px-5 py-2.5 text-xs font-extrabold text-white"
              >
                Next: 6. Water (Drip) →
              </button>
            </div>
          </section>
        )}

        {/* STEP 6: WATER (PER-BED DRIP VALVES) */}
        {activeStep === 6 && (
          <section className="my-auto space-y-5 rounded-3xl bg-white/90 p-6 shadow-xl backdrop-blur-md">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-2xl font-black text-emerald-950">6 · Water — Per-Bed Drip Valves & Timeline</h2>
                <p className="text-xs text-slate-600">
                  Open or close individual solenoid valves over LoRa 865 MHz and advance growth days to harvest.
                </p>
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => advanceDays(20)}
                  className="rounded-xl bg-slate-100 px-3.5 py-2 text-xs font-bold text-slate-800 hover:bg-slate-200"
                >
                  +20 Days
                </button>
                <button
                  onClick={() => advanceDays(70)}
                  className="rounded-xl bg-emerald-700 px-4 py-2 text-xs font-extrabold text-white hover:bg-emerald-600"
                >
                  Jump to Harvest Date →
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
              {beds.map((bed) => (
                <div key={bed.id} className="rounded-2xl border border-slate-200 bg-white p-4">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-black text-slate-900">{bed.id}</span>
                    <span className="flex items-center gap-1 text-xs font-bold text-sky-700">
                      <Clock className="h-3.5 w-3.5" /> Day {bed.currentDay}/{bed.daysToHarvest}
                    </span>
                  </div>
                  <div className="mt-1 text-sm font-bold text-slate-800">{bed.crop}</div>
                  <div className="mt-2 flex items-center justify-between text-xs">
                    <span className="text-slate-500">Soil Moisture: {bed.moisturePct}%</span>
                    <button
                      onClick={() => toggleValve(bed.id)}
                      className={`rounded-xl px-3 py-1.5 text-xs font-extrabold ${
                        bed.valveOpen
                          ? 'bg-sky-600 text-white'
                          : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                      }`}
                    >
                      {bed.valveOpen ? 'Valve OPEN' : 'Valve CLOSED'}
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <div className="flex justify-between pt-2">
              <button
                onClick={() => setActiveStep(5)}
                className="rounded-xl bg-slate-200 px-4 py-2.5 text-xs font-bold text-slate-800"
              >
                ← Back: Sence
              </button>
              <button
                onClick={() => setActiveStep(7)}
                className="rounded-xl bg-emerald-700 px-5 py-2.5 text-xs font-extrabold text-white"
              >
                Next: 7. Harvest →
              </button>
            </div>
          </section>
        )}

        {/* STEP 7: HARVEST & RETURN TO STEP 1 */}
        {activeStep === 7 && (
          <section className="my-auto space-y-5 rounded-3xl bg-white/90 p-6 shadow-xl backdrop-blur-md">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-2xl font-black text-emerald-950">7 · Harvest — Pick, Video Check & Loop Back</h2>
                <p className="text-xs text-slate-600">
                  Verifies 0% produce left on every bed, logs harvested kg, and resets the cycle back to Step 1.
                </p>
              </div>
              {!allBedsHarvested && (
                <button
                  onClick={harvestAllReady}
                  className="rounded-xl bg-emerald-700 px-4 py-2.5 text-xs font-extrabold text-white hover:bg-emerald-600"
                >
                  Harvest All 6 Beds
                </button>
              )}
            </div>

            {allBedsHarvested && (
              <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border-2 border-emerald-500 bg-emerald-50 p-5">
                <div>
                  <div className="text-base font-black text-emerald-950">
                    All Beds Harvested ({totalHarvestedKg} kg Total) · 0% Produce Left Verified!
                  </div>
                  <div className="text-xs font-semibold text-emerald-800">
                    {autoReturnSec !== null
                      ? `Automatically returning to Step 1 (Connect) in ${autoReturnSec}s...`
                      : 'Ready to begin next seasonal crop rotation.'}
                  </div>
                </div>
                <button
                  onClick={handleCompleteCycleAndReturn}
                  className="flex items-center gap-2 rounded-xl bg-emerald-800 px-5 py-3 text-xs font-black text-white shadow-md hover:bg-emerald-700"
                >
                  <RotateCcw className="h-4 w-4" />
                  Complete Cycle & Return to Step 1
                </button>
              </div>
            )}

            <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
              {beds.map((bed) => {
                const harvested = bed.stage === 'Harvested';
                return (
                  <div
                    key={bed.id}
                    className={`rounded-2xl border p-4 ${
                      harvested ? 'border-emerald-400 bg-emerald-50/70' : 'border-slate-200 bg-white'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-black">{bed.id}</span>
                      <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-900">
                        {bed.stage}
                      </span>
                    </div>
                    <div className="mt-1 text-sm font-bold">{bed.crop}</div>
                    {harvested ? (
                      <div className="mt-3 flex items-center justify-between text-xs font-bold text-emerald-800">
                        <span>{bed.harvestedKg} kg Picked</span>
                        <span className="flex items-center gap-1">
                          <Video className="h-3.5 w-3.5" /> 0% Left
                        </span>
                      </div>
                    ) : (
                      <button
                        onClick={() => harvestBed(bed.id)}
                        className="mt-3 w-full rounded-xl bg-emerald-700 py-2 text-xs font-extrabold text-white hover:bg-emerald-600"
                      >
                        Harvest Bed Now
                      </button>
                    )}
                  </div>
                );
              })}
            </div>

            <div className="flex justify-between pt-2">
              <button
                onClick={() => setActiveStep(6)}
                className="rounded-xl bg-slate-200 px-4 py-2.5 text-xs font-bold text-slate-800"
              >
                ← Back: Water
              </button>
              <button
                onClick={handleCompleteCycleAndReturn}
                className="rounded-xl bg-emerald-950 px-5 py-2.5 text-xs font-extrabold text-lime-300"
              >
                Finish & Return to Step 1 (Connect) ↺
              </button>
            </div>
          </section>
        )}

        {/* Subtle Footer */}
        <footer className="flex items-center justify-between pt-3 text-[11px] font-semibold text-white/90 drop-shadow">
          <span>FARMPILOT · AIRBOTS Agro-OS · ICAR-IIVR Kashi Crop Presets</span>
          <span>Saved Boundary: {areaM2} m² · Cycle #{completedCycles.length + 1}</span>
        </footer>
      </main>

      {/* TELEMETRY & LOGS DRAWER MODAL */}
      {showLogsModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
          <div className="w-full max-w-lg rounded-3xl bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-base font-black text-emerald-950">
                <Cpu className="h-5 w-5 text-emerald-600" />
                Live Telemetry & LoRa Gateway Logs
              </div>
              <button
                onClick={() => setShowLogsModal(false)}
                className="rounded-lg bg-slate-100 px-3 py-1 text-xs font-bold"
              >
                Close
              </button>
            </div>
            <div className="mt-4 max-h-64 space-y-2 overflow-y-auto rounded-2xl bg-slate-950 p-4 font-mono text-xs text-emerald-300">
              {logs.map((line, i) => (
                <div key={i}>{line}</div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
