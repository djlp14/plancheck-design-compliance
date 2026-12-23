import React, { useRef, useState } from 'react';
import {
  Upload,
  Ruler,
  MapPin,
  ZoomIn,
  ZoomOut,
  RotateCcw,
  Trash2,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Compass,
} from 'lucide-react';
import type { DesignPlanInputs } from '../data/standards';

export interface PlanPin {
  id: string;
  xPct: number;
  yPct: number;
  status: 'pass' | 'warning' | 'fail';
  label: string;
}

interface Point {
  x: number; // percentage 0..100
  y: number; // percentage 0..100
}

interface PlanCanvasProps {
  onApplyMeasurement: (field: keyof DesignPlanInputs, valueMm: number) => void;
}

const SAMPLE_BLUEPRINT_SVG = `data:image/svg+xml;utf8,${encodeURIComponent(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 640" width="1000" height="640">
  <rect width="1000" height="640" fill="#0f172a"/>
  <g stroke="#1e293b" stroke-width="1">
    <path d="M0 40H1000M0 80H1000M0 120H1000M0 160H1000M0 200H1000M0 240H1000M0 280H1000M0 320H1000M0 360H1000M0 400H1000M0 440H1000M0 480H1000M0 520H1000M0 560H1000M0 600H1000"/>
    <path d="M40 0V640M80 0V640M120 0V640M160 0V640M200 0V640M240 0V640M280 0V640M320 0V640M360 0V640M400 0V640M440 0V640M480 0V640M520 0V640M560 0V640M600 0V640M640 0V640M680 0V640M720 0V640M760 0V640M800 0V640M840 0V640M880 0V640M920 0V640M960 0V640"/>
  </g>
  <!-- Outer walls -->
  <rect x="80" y="80" width="840" height="460" fill="none" stroke="#38bdf8" stroke-width="6"/>
  <!-- Interior partitions -->
  <line x1="80" y1="280" x2="440" y2="280" stroke="#38bdf8" stroke-width="4"/>
  <line x1="560" y1="280" x2="920" y2="280" stroke="#38bdf8" stroke-width="4"/>
  <line x1="440" y1="80" x2="440" y2="220" stroke="#38bdf8" stroke-width="4"/>
  <line x1="560" y1="80" x2="560" y2="220" stroke="#38bdf8" stroke-width="4"/>
  <line x1="440" y1="340" x2="440" y2="540" stroke="#38bdf8" stroke-width="4"/>
  <line x1="680" y1="280" x2="680" y2="540" stroke="#38bdf8" stroke-width="4"/>
  <!-- Corridor -->
  <line x1="80" y1="220" x2="440" y2="220" stroke="#7dd3fc" stroke-width="2" stroke-dasharray="6 4"/>
  <line x1="560" y1="220" x2="920" y2="220" stroke="#7dd3fc" stroke-width="2" stroke-dasharray="6 4"/>
  <!-- Stairwell -->
  <rect x="700" y="310" width="190" height="200" fill="#1e293b" stroke="#38bdf8" stroke-width="2"/>
  <g stroke="#94a3b8" stroke-width="1.5">
    <line x1="720" y1="310" x2="720" y2="510"/>
    <line x1="740" y1="310" x2="740" y2="510"/>
    <line x1="760" y1="310" x2="760" y2="510"/>
    <line x1="780" y1="310" x2="780" y2="510"/>
    <line x1="800" y1="310" x2="800" y2="510"/>
    <line x1="820" y1="310" x2="820" y2="510"/>
    <line x1="840" y1="310" x2="840" y2="510"/>
  </g>
  <!-- Door arcs -->
  <path d="M440 220 A 45 45 0 0 1 485 265" fill="none" stroke="#f59e0b" stroke-width="2"/>
  <line x1="440" y1="220" x2="440" y2="265" stroke="#f59e0b" stroke-width="2"/>
  <!-- Labels -->
  <text x="120" y="150" fill="#e2e8f0" font-family="monospace" font-size="16">OFFICE SUITE A (48 m²)</text>
  <text x="600" y="150" fill="#e2e8f0" font-family="monospace" font-size="16">CONFERENCE ROOM (42 m²)</text>
  <text x="160" y="410" fill="#e2e8f0" font-family="monospace" font-size="16">OPEN WORKSPACE</text>
  <text x="735" y="415" fill="#38bdf8" font-family="monospace" font-size="14">EGRESS STAIR</text>
  <text x="200" y="255" fill="#7dd3fc" font-family="monospace" font-size="13">MAIN CORRIDOR (1,350 mm)</text>
  <!-- Scale bar -->
  <line x1="80" y1="590" x2="280" y2="590" stroke="#38bdf8" stroke-width="3"/>
  <line x1="80" y1="582" x2="80" y2="598" stroke="#38bdf8" stroke-width="3"/>
  <line x1="280" y1="582" x2="280" y2="598" stroke="#38bdf8" stroke-width="3"/>
  <text x="135" y="580" fill="#38bdf8" font-family="monospace" font-size="13">5,000 mm (5.0 m)</text>
</svg>
`)}`;

export const PlanCanvas: React.FC<PlanCanvasProps> = ({ onApplyMeasurement }) => {
  const [imageUrl, setImageUrl] = useState<string>(SAMPLE_BLUEPRINT_SVG);
  const [fileName, setFileName] = useState<string>('Sample_Commercial_FloorPlan.svg');
  const [isPdf, setIsPdf] = useState<boolean>(false);
  const [zoom, setZoom] = useState<number>(1);
  const [mode, setMode] = useState<'pin' | 'measure' | 'calibrate'>('measure');
  const [pinStatus, setPinStatus] = useState<'pass' | 'warning' | 'fail'>('fail');
  const [pinLabel, setPinLabel] = useState<string>('Check corridor width');
  const [pins, setPins] = useState<PlanPin[]>([
    { id: '1', xPct: 30, yPct: 39, status: 'pass', label: 'Corridor 1,350 mm OK' },
    { id: '2', xPct: 79, yPct: 64, status: 'warning', label: 'Verify stair handrail height' },
  ]);

  // Calibration & Measurement in % coordinates (normalized to 1000x640 reference)
  const [points, setPoints] = useState<Point[]>([]);
  const [mmPerPct, setMmPerPct] = useState<number>(250); // 20% scale bar = 5000mm -> 250 mm/%
  const [calibInputMm, setCalibInputMm] = useState<string>('5000');
  const [lastMeasuredMm, setLastMeasuredMm] = useState<number | null>(null);
  const [targetField, setTargetField] = useState<keyof DesignPlanInputs>('corridorWidthMm');

  const containerRef = useRef<HTMLDivElement>(null);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const url = URL.createObjectURL(file);
    setFileName(file.name);
    setIsPdf(file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf'));
    setImageUrl(url);
    setPoints([]);
    setLastMeasuredMm(null);
  };

  const handleCanvasClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!containerRef.current || isPdf) return;
    const rect = containerRef.current.getBoundingClientRect();
    const xPct = ((e.clientX - rect.left) / rect.width) * 100;
    const yPct = ((e.clientY - rect.top) / rect.height) * 100;

    if (mode === 'pin') {
      setPins((prev) => [
        ...prev,
        {
          id: `${Date.now()}`,
          xPct,
          yPct,
          status: pinStatus,
          label: pinLabel.trim() || 'Inspection point',
        },
      ]);
      return;
    }

    if (points.length === 0 || points.length === 2) {
      setPoints([{ x: xPct, y: yPct }]);
      setLastMeasuredMm(null);
    } else {
      const p1 = points[0];
      const p2 = { x: xPct, y: yPct };
      setPoints([p1, p2]);
      const distPct = Math.hypot(p2.x - p1.x, p2.y - p1.y);
      if (mode === 'calibrate') {
        const known = parseFloat(calibInputMm);
        if (!Number.isNaN(known) && known > 0 && distPct > 0.1) {
          setMmPerPct(known / distPct);
          setMode('measure');
        }
      } else {
        setLastMeasuredMm(Math.round(distPct * mmPerPct));
      }
    }
  };

  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
      {/* Toolbar */}
      <div className="p-4 border-b border-slate-200 bg-slate-50 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <label className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-indigo-600 text-white text-sm font-medium hover:bg-indigo-700 cursor-pointer transition">
            <Upload className="w-4 h-4" />
            Upload Plan (PNG/JPG/SVG/PDF)
            <input
              type="file"
              accept="image/*,.pdf"
              onChange={handleFileUpload}
              className="hidden"
            />
          </label>
          <span className="text-xs text-slate-500 font-mono truncate max-w-[200px]">
            {fileName}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setMode('calibrate');
              setPoints([]);
            }}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border transition ${
              mode === 'calibrate'
                ? 'bg-amber-100 border-amber-400 text-amber-900'
                : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-100'
            }`}
          >
            <Compass className="w-3.5 h-3.5" />
            Calibrate Scale
          </button>

          <button
            type="button"
            onClick={() => {
              setMode('measure');
              setPoints([]);
            }}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border transition ${
              mode === 'measure'
                ? 'bg-sky-100 border-sky-400 text-sky-900'
                : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-100'
            }`}
          >
            <Ruler className="w-3.5 h-3.5" />
            Measure
          </button>

          <button
            type="button"
            onClick={() => setMode('pin')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border transition ${
              mode === 'pin'
                ? 'bg-indigo-100 border-indigo-400 text-indigo-900'
                : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-100'
            }`}
          >
            <MapPin className="w-3.5 h-3.5" />
            Drop Pin
          </button>

          <div className="flex items-center border border-slate-300 rounded-lg bg-white overflow-hidden">
            <button
              type="button"
              onClick={() => setZoom((z) => Math.max(0.6, +(z - 0.2).toFixed(1)))}
              className="p-1.5 hover:bg-slate-100 text-slate-700"
              title="Zoom Out"
            >
              <ZoomOut className="w-3.5 h-3.5" />
            </button>
            <span className="px-2 text-xs font-mono text-slate-600">
              {Math.round(zoom * 100)}%
            </span>
            <button
              type="button"
              onClick={() => setZoom((z) => Math.min(2.4, +(z + 0.2).toFixed(1)))}
              className="p-1.5 hover:bg-slate-100 text-slate-700"
              title="Zoom In"
            >
              <ZoomIn className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setZoom(1)}
              className="p-1.5 hover:bg-slate-100 text-slate-700 border-l border-slate-200"
              title="Reset Zoom"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Mode helper bar */}
      <div className="px-4 py-2.5 bg-slate-900 text-slate-100 text-xs flex flex-wrap items-center justify-between gap-3">
        {mode === 'calibrate' && (
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-amber-300 font-semibold">Scale Calibration:</span>
            <span>Enter known distance (mm):</span>
            <input
              type="number"
              value={calibInputMm}
              onChange={(e) => setCalibInputMm(e.target.value)}
              className="w-24 px-2 py-0.5 rounded bg-slate-800 border border-slate-600 text-white font-mono"
            />
            <span className="text-slate-300">
              then click two endpoints of that dimension on the plan ({points.length}/2 points).
            </span>
          </div>
        )}

        {mode === 'measure' && (
          <div className="flex flex-wrap items-center gap-3">
            <span className="text-sky-300 font-semibold">Measure Tool:</span>
            <span>Click two points on the drawing ({points.length}/2).</span>
            {lastMeasuredMm !== null && (
              <div className="flex items-center gap-2 bg-slate-800 px-2.5 py-1 rounded border border-sky-500/40">
                <span className="font-mono text-sky-300 font-bold">
                  {lastMeasuredMm.toLocaleString()} mm ({(lastMeasuredMm / 1000).toFixed(2)} m)
                </span>
                <select
                  value={targetField}
                  onChange={(e) => setTargetField(e.target.value as keyof DesignPlanInputs)}
                  className="bg-slate-900 border border-slate-600 rounded px-1.5 py-0.5 text-xs"
                >
                  <option value="corridorWidthMm">Corridor Width</option>
                  <option value="doorClearWidthMm">Door Clear Width</option>
                  <option value="stairWidthMm">Stair Width</option>
                  <option value="accessibleParkingWidthMm">Accessible Parking</option>
                </select>
                <button
                  type="button"
                  onClick={() => onApplyMeasurement(targetField, lastMeasuredMm)}
                  className="px-2 py-0.5 rounded bg-sky-600 hover:bg-sky-500 text-white font-medium"
                >
                  Apply to Audit
                </button>
              </div>
            )}
          </div>
        )}

        {mode === 'pin' && (
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-indigo-300 font-semibold">Pin Mode:</span>
            <select
              value={pinStatus}
              onChange={(e) => setPinStatus(e.target.value as 'pass' | 'warning' | 'fail')}
              className="bg-slate-800 border border-slate-600 rounded px-2 py-0.5 text-white"
            >
              <option value="pass">Pass</option>
              <option value="warning">Warning</option>
              <option value="fail">Violation / Fail</option>
            </select>
            <input
              type="text"
              value={pinLabel}
              onChange={(e) => setPinLabel(e.target.value)}
              placeholder="Annotation note..."
              className="w-56 px-2 py-0.5 rounded bg-slate-800 border border-slate-600 text-white"
            />
            <span className="text-slate-400">Click anywhere on plan to place pin.</span>
          </div>
        )}

        {pins.length > 0 && (
          <button
            type="button"
            onClick={() => setPins([])}
            className="inline-flex items-center gap-1 text-slate-400 hover:text-rose-300"
          >
            <Trash2 className="w-3.5 h-3.5" />
            Clear Pins ({pins.length})
          </button>
        )}
      </div>

      {/* Canvas area */}
      <div className="overflow-auto bg-slate-950 p-4 flex justify-center min-h-[420px] max-h-[600px]">
        {isPdf ? (
          <iframe
            src={imageUrl}
            title="Uploaded PDF Design Plan"
            className="w-full h-[540px] rounded border border-slate-700 bg-white"
          />
        ) : (
          <div
            ref={containerRef}
            onClick={handleCanvasClick}
            style={{ transform: `scale(${zoom})`, transformOrigin: 'top center' }}
            className="relative inline-block cursor-crosshair select-none transition-transform duration-150"
          >
            <img
              src={imageUrl}
              alt="Design Plan"
              className="max-w-full h-auto block rounded shadow-lg"
              draggable={false}
            />

            {/* Measurement / Calibration SVG overlay */}
            {points.length > 0 && (
              <svg
                className="absolute inset-0 w-full h-full pointer-events-none"
                viewBox="0 0 100 100"
                preserveAspectRatio="none"
              >
                {points.map((pt, idx) => (
                  <circle
                    key={idx}
                    cx={pt.x}
                    cy={pt.y}
                    r="0.9"
                    fill={mode === 'calibrate' ? '#fbbf24' : '#38bdf8'}
                  />
                ))}
                {points.length === 2 && (
                  <line
                    x1={points[0].x}
                    y1={points[0].y}
                    x2={points[1].x}
                    y2={points[1].y}
                    stroke={mode === 'calibrate' ? '#fbbf24' : '#38bdf8'}
                    strokeWidth="0.45"
                    strokeDasharray="1 0.6"
                  />
                )}
              </svg>
            )}

            {/* Compliance Pins */}
            {pins.map((pin) => (
              <div
                key={pin.id}
                style={{ left: `${pin.xPct}%`, top: `${pin.yPct}%` }}
                className="absolute -translate-x-1/2 -translate-y-full group z-10"
                onClick={(e) => e.stopPropagation()}
              >
                <div
                  className={`flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium shadow-md border ${
                    pin.status === 'pass'
                      ? 'bg-emerald-600 text-white border-emerald-300'
                      : pin.status === 'warning'
                      ? 'bg-amber-500 text-slate-950 border-amber-200'
                      : 'bg-rose-600 text-white border-rose-300'
                  }`}
                >
                  {pin.status === 'pass' && <CheckCircle2 className="w-3 h-3" />}
                  {pin.status === 'warning' && <AlertTriangle className="w-3 h-3" />}
                  {pin.status === 'fail' && <XCircle className="w-3 h-3" />}
                  <span className="max-w-[140px] truncate">{pin.label}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
