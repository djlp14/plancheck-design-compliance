import React, { useMemo, useState, useEffect } from 'react';
import {
  ShieldCheck,
  FileSpreadsheet,
  Layers,
  Globe2,
  Building2,
  Home,
  Flame,
  Save,
  History,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Upload,
} from 'lucide-react';
import {
  COUNTRY_STANDARDS,
  SAMPLE_PRESETS,
  type CountryCode,
  type DesignPlanInputs,
  type UnitSystem,
} from './data/standards';
import {
  evaluateAllCountries,
  evaluateDesignPlan,
  formatMeasurement,
  parseScheduleText,
} from './utils/complianceEngine';
import { ComplianceResults } from './components/ComplianceResults';
import { PlanCanvas } from './components/PlanCanvas';

interface SavedAudit {
  id: string;
  savedAt: string;
  country: CountryCode;
  scorePct: number;
  inputs: DesignPlanInputs;
}

type ActiveTab = 'audit' | 'drawing' | 'matrix';

const COUNTRIES: CountryCode[] = ['US', 'PH', 'NZ', 'AU'];

export default function App() {
  const [selectedCountry, setSelectedCountry] = useState<CountryCode>('PH');
  const [unitSystem, setUnitSystem] = useState<UnitSystem>('metric');
  const [activeTab, setActiveTab] = useState<ActiveTab>('audit');
  const [inputs, setInputs] = useState<DesignPlanInputs>(SAMPLE_PRESETS[0].inputs);
  const [scheduleModalOpen, setScheduleModalOpen] = useState(false);
  const [scheduleText, setScheduleText] = useState('');
  const [savedAudits, setSavedAudits] = useState<SavedAudit[]>([]);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);

  useEffect(() => {
    try {
      const local = localStorage.getItem('plancheck_saved_audits');
      if (local) {
        const parsed = JSON.parse(local);
        if (Array.isArray(parsed)) setSavedAudits(parsed);
      }
    } catch {
      // ignore storage errors
    }
    fetch('/api/reports')
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (Array.isArray(data) && data.length > 0) setSavedAudits(data);
      })
      .catch(() => {});
  }, []);

  const allSummaries = useMemo(() => evaluateAllCountries(inputs), [inputs]);
  const activeSummary = allSummaries[selectedCountry];

  const handleCountrySelect = (code: CountryCode) => {
    setSelectedCountry(code);
    setUnitSystem(COUNTRY_STANDARDS[code].defaultUnit);
  };

  const updateNumber = (field: keyof DesignPlanInputs, raw: string) => {
    const val = parseFloat(raw);
    if (!Number.isNaN(val)) {
      setInputs((prev) => ({ ...prev, [field]: val }));
    }
  };

  const handleApplySchedule = () => {
    const parsed = parseScheduleText(scheduleText);
    if (Object.keys(parsed).length > 0) {
      setInputs((prev) => ({ ...prev, ...parsed }));
      setScheduleModalOpen(false);
      setScheduleText('');
    }
  };

  const handleScheduleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    const parsed = parseScheduleText(text);
    if (Object.keys(parsed).length > 0) {
      setInputs((prev) => ({ ...prev, ...parsed }));
      setScheduleModalOpen(false);
    } else {
      setScheduleText(text);
    }
  };

  const handleSaveAudit = async () => {
    const summary = evaluateDesignPlan(inputs, selectedCountry);
    const localEntry: SavedAudit = {
      id: `audit_${Date.now()}`,
      savedAt: new Date().toISOString(),
      country: selectedCountry,
      scorePct: summary.scorePct,
      inputs,
    };
    const next = [localEntry, ...savedAudits].slice(0, 25);
    setSavedAudits(next);
    try {
      localStorage.setItem('plancheck_saved_audits', JSON.stringify(next));
    } catch {
      // ignore storage errors
    }
    try {
      await fetch('/api/reports', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          country: selectedCountry,
          scorePct: summary.scorePct,
          inputs,
        }),
      });
    } catch {
      // static host fallback already saved to localStorage
    }
    setSaveMessage('Audit saved');
    setTimeout(() => setSaveMessage(null), 2500);
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      {/* Top Bar */}
      <header className="bg-slate-900 text-white border-b border-slate-800 no-print">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-indigo-600 shadow-lg shadow-indigo-600/30">
              <ShieldCheck className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-lg font-bold tracking-tight">
                PlanCheck — Design Standard Compliance
              </h1>
              <p className="text-xs text-slate-400">
                Automated Building Code &amp; Accessibility Verification (US · PH · NZ · AU)
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Unit Toggle */}
            <div className="inline-flex rounded-lg bg-slate-800 p-0.5 border border-slate-700 text-xs">
              <button
                type="button"
                onClick={() => setUnitSystem('metric')}
                className={`px-2.5 py-1 rounded-md font-medium transition ${
                  unitSystem === 'metric'
                    ? 'bg-indigo-600 text-white'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                Metric (mm / m)
              </button>
              <button
                type="button"
                onClick={() => setUnitSystem('imperial')}
                className={`px-2.5 py-1 rounded-md font-medium transition ${
                  unitSystem === 'imperial'
                    ? 'bg-indigo-600 text-white'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                Imperial (ft / in)
              </button>
            </div>

            <button
              type="button"
              onClick={() => setScheduleModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-medium"
            >
              <FileSpreadsheet className="w-3.5 h-3.5 text-sky-400" />
              Import JSON / CSV
            </button>

            <button
              type="button"
              onClick={handleSaveAudit}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-xs font-medium"
            >
              <Save className="w-3.5 h-3.5" />
              {saveMessage ?? 'Save Audit'}
            </button>

            <button
              type="button"
              onClick={() => setHistoryOpen((v) => !v)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-medium"
            >
              <History className="w-3.5 h-3.5 text-amber-400" />
              Saved ({savedAudits.length})
            </button>
          </div>
        </div>

        {/* Country Selector Bar */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 pb-3 flex flex-wrap items-center justify-between gap-3">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 w-full lg:w-auto">
            {COUNTRIES.map((code) => {
              const std = COUNTRY_STANDARDS[code];
              const sum = allSummaries[code];
              const isSelected = selectedCountry === code;
              return (
                <button
                  key={code}
                  type="button"
                  onClick={() => handleCountrySelect(code)}
                  className={`flex items-center justify-between gap-3 px-3.5 py-2 rounded-xl border text-left transition ${
                    isSelected
                      ? 'bg-slate-800 border-indigo-400 ring-1 ring-indigo-400'
                      : 'bg-slate-900/60 border-slate-800 hover:bg-slate-800/70'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <span className="text-xl">{std.flag}</span>
                    <div>
                      <div className="text-xs font-bold text-white">{std.code}</div>
                      <div className="text-[11px] text-slate-400 truncate max-w-[90px]">
                        {std.name}
                      </div>
                    </div>
                  </div>
                  <span
                    className={`text-xs font-bold px-2 py-0.5 rounded-full ${
                      sum.scorePct >= 90
                        ? 'bg-emerald-500/20 text-emerald-300'
                        : sum.scorePct >= 70
                        ? 'bg-amber-500/20 text-amber-300'
                        : 'bg-rose-500/20 text-rose-300'
                    }`}
                  >
                    {sum.scorePct}%
                  </span>
                </button>
              );
            })}
          </div>

          {/* Tabs */}
          <div className="flex items-center gap-1 bg-slate-800/80 p-1 rounded-xl border border-slate-700">
            <button
              type="button"
              onClick={() => setActiveTab('audit')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition ${
                activeTab === 'audit'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              Compliance Audit
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('drawing')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition ${
                activeTab === 'drawing'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              Plan Drawing Inspector
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('matrix')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition ${
                activeTab === 'matrix'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <Globe2 className="w-3.5 h-3.5" />
              US / PH / NZ / AU Matrix
            </button>
          </div>
        </div>
      </header>

      {/* Saved Audits Drawer */}
      {historyOpen && (
        <div className="bg-indigo-50 border-b border-indigo-200 px-4 sm:px-6 py-3 no-print">
          <div className="max-w-7xl mx-auto">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-bold uppercase tracking-wider text-indigo-900">
                Saved Audit Snapshots
              </span>
              <button
                type="button"
                onClick={() => setHistoryOpen(false)}
                className="text-xs text-indigo-700 hover:underline"
              >
                Close
              </button>
            </div>
            {savedAudits.length === 0 ? (
              <p className="text-xs text-indigo-700">
                No saved audits yet. Click "Save Audit" to store a snapshot.
              </p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {savedAudits.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setInputs(item.inputs);
                      setSelectedCountry(item.country);
                      setHistoryOpen(false);
                    }}
                    className="px-3 py-1.5 rounded-lg bg-white border border-indigo-200 hover:border-indigo-400 text-left text-xs shadow-xs"
                  >
                    <div className="font-semibold text-slate-900">
                      {item.inputs.projectName}
                    </div>
                    <div className="text-[11px] text-slate-500">
                      {item.country} · {item.scorePct}% ·{' '}
                      {new Date(item.savedAt).toLocaleTimeString()}
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Main Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6">
        {activeTab === 'drawing' && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  Interactive Design Plan Inspector
                </h2>
                <p className="text-xs text-slate-500">
                  Upload a floor plan image or PDF, calibrate scale, measure dimensions, and apply values directly to your {selectedCountry} compliance audit.
                </p>
              </div>
            </div>
            <PlanCanvas
              onApplyMeasurement={(field, valueMm) => {
                setInputs((prev) => ({ ...prev, [field]: valueMm }));
                setActiveTab('audit');
              }}
            />
          </div>
        )}

        {activeTab === 'matrix' && (
          <div className="space-y-4">
            <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
              <div className="p-5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-lg font-bold text-slate-900">
                    Multi-Jurisdiction Compliance Matrix (US vs PH vs NZ vs AU)
                  </h2>
                  <p className="text-xs text-slate-500">
                    Evaluating <strong>{inputs.projectName}</strong> ({inputs.occupancy},{' '}
                    {inputs.sprinklered ? 'sprinklered' : 'unsprinklered'}) across all 4 standards simultaneously.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  {COUNTRIES.map((c) => {
                    const sum = allSummaries[c];
                    return (
                      <span
                        key={c}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-100 border border-slate-200 text-slate-700"
                      >
                        <span>{COUNTRY_STANDARDS[c].flag}</span>
                        <span className="font-semibold">{c}:</span>
                        <span className="text-emerald-700 font-medium">{sum.passed}P</span>
                        {sum.warnings > 0 && (
                          <span className="text-amber-700 font-semibold">{sum.warnings}W</span>
                        )}
                        {sum.failed > 0 && (
                          <span className="text-rose-700 font-semibold">{sum.failed}F</span>
                        )}
                      </span>
                    );
                  })}
                </div>
              </div>

              {/* Active Warnings Callout */}
              {COUNTRIES.some((c) => allSummaries[c].warnings > 0) && (
                <div className="px-5 py-3.5 bg-amber-50/70 border-b border-amber-200">
                  <div className="flex items-center gap-2 text-xs font-bold text-amber-900 mb-2">
                    <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                    Warning Details (Parameters At or Near Code Limits)
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                    {COUNTRIES.flatMap((c) =>
                      allSummaries[c].results
                        .filter((r) => r.status === 'warning')
                        .map((r) => (
                          <div
                            key={`${c}-${r.ruleId}`}
                            className="bg-white/90 border border-amber-200 rounded-lg p-2.5 text-xs space-y-1"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-semibold text-slate-900">
                                {COUNTRY_STANDARDS[c].flag} {c} · {r.label}
                              </span>
                              <span className="px-1.5 py-0.5 rounded bg-amber-100 text-amber-900 font-mono text-[11px] font-semibold">
                                {r.deltaText}
                              </span>
                            </div>
                            <div className="text-[11px] text-slate-600">
                              <strong>Code ({r.codeRef}):</strong> {r.thresholdNote}
                            </div>
                            <div className="text-[11px] text-amber-900">
                              <strong>Tip:</strong> {r.remediation}
                            </div>
                          </div>
                        ))
                    )}
                  </div>
                </div>
              )}

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-slate-600">
                      <th className="py-3 px-4 font-semibold">Design Parameter</th>
                      <th className="py-3 px-4 font-semibold">Your Plan</th>
                      {COUNTRIES.map((c) => (
                        <th key={c} className="py-3 px-4 font-semibold">
                          {COUNTRY_STANDARDS[c].flag} {c} ({allSummaries[c].scorePct}%)
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {allSummaries.US.results.map((usRule, idx) => (
                      <tr key={usRule.field} className="hover:bg-slate-50/70 align-top">
                        <td className="py-3 px-4 font-medium text-slate-900">
                          {usRule.label}
                          <div className="text-[11px] text-slate-400">{usRule.category}</div>
                        </td>
                        <td className="py-3 px-4 font-mono font-semibold text-slate-800 whitespace-nowrap">
                          {formatMeasurement(usRule.actualValue, usRule.unit, unitSystem)}
                        </td>
                        {COUNTRIES.map((c) => {
                          const r = allSummaries[c].results[idx];
                          return (
                            <td
                              key={c}
                              className={`py-3 px-4 min-w-[175px] ${
                                r.status === 'warning'
                                  ? 'bg-amber-50/40'
                                  : r.status === 'fail'
                                  ? 'bg-rose-50/35'
                                  : ''
                              }`}
                            >
                              <div className="flex items-center gap-1.5">
                                {r.status === 'pass' && (
                                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                                )}
                                {r.status === 'warning' && (
                                  <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0" />
                                )}
                                {r.status === 'fail' && (
                                  <XCircle className="w-4 h-4 text-rose-600 shrink-0" />
                                )}
                                <span
                                  className={`font-semibold ${
                                    r.status === 'pass'
                                      ? 'text-emerald-700'
                                      : r.status === 'warning'
                                      ? 'text-amber-800'
                                      : 'text-rose-700'
                                  }`}
                                >
                                  {r.status === 'warning' ? 'WARNING' : r.status.toUpperCase()}
                                </span>
                              </div>
                              <div className="text-[11px] text-slate-500 mt-0.5 font-mono">
                                {r.codeRef}
                              </div>
                              {r.status !== 'pass' && (
                                <div className="mt-1.5 space-y-1 text-[11px] leading-snug">
                                  <div
                                    className={`font-medium ${
                                      r.status === 'warning' ? 'text-amber-900' : 'text-rose-800'
                                    }`}
                                  >
                                    {r.deltaText}
                                  </div>
                                  {r.thresholdNote && (
                                    <div className="text-slate-600">
                                      Req: {r.thresholdNote}
                                    </div>
                                  )}
                                  {r.status === 'warning' && (
                                    <div className="text-amber-800/90 italic">
                                      {r.remediation}
                                    </div>
                                  )}
                                </div>
                              )}
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'audit' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Left Panel: Plan Inputs */}
            <aside className="lg:col-span-4 space-y-4 no-print">
              {/* Sample Presets */}
              <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-4 space-y-3">
                <div className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Load Sample Design Plan
                </div>
                <div className="space-y-1.5">
                  {SAMPLE_PRESETS.map((preset) => (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => setInputs(preset.inputs)}
                      className={`w-full text-left px-3 py-2 rounded-lg border text-xs transition ${
                        inputs.projectName === preset.inputs.projectName
                          ? 'bg-indigo-50 border-indigo-300 text-indigo-950'
                          : 'bg-slate-50 border-slate-200 hover:bg-slate-100 text-slate-700'
                      }`}
                    >
                      <div className="font-semibold">{preset.name}</div>
                      <div className="text-[11px] text-slate-500">{preset.description}</div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Parameters Form */}
              <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-4 space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Project / Plan Name
                  </label>
                  <input
                    type="text"
                    value={inputs.projectName}
                    onChange={(e) =>
                      setInputs((prev) => ({ ...prev, projectName: e.target.value }))
                    }
                    className="w-full px-3 py-1.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>

                {/* Occupancy & Sprinkler */}
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setInputs((p) => ({ ...p, occupancy: 'commercial' }))}
                    className={`flex items-center justify-center gap-1.5 py-2 rounded-lg border text-xs font-medium ${
                      inputs.occupancy === 'commercial'
                        ? 'bg-indigo-600 text-white border-indigo-600'
                        : 'bg-white text-slate-700 border-slate-300'
                    }`}
                  >
                    <Building2 className="w-3.5 h-3.5" />
                    Commercial
                  </button>
                  <button
                    type="button"
                    onClick={() => setInputs((p) => ({ ...p, occupancy: 'residential' }))}
                    className={`flex items-center justify-center gap-1.5 py-2 rounded-lg border text-xs font-medium ${
                      inputs.occupancy === 'residential'
                        ? 'bg-indigo-600 text-white border-indigo-600'
                        : 'bg-white text-slate-700 border-slate-300'
                    }`}
                  >
                    <Home className="w-3.5 h-3.5" />
                    Residential
                  </button>
                </div>

                <label className="flex items-center justify-between p-2.5 rounded-lg bg-slate-50 border border-slate-200 cursor-pointer">
                  <span className="flex items-center gap-2 text-xs font-medium text-slate-700">
                    <Flame className="w-4 h-4 text-orange-500" />
                    Automatic Fire Sprinkler System
                  </span>
                  <input
                    type="checkbox"
                    checked={inputs.sprinklered}
                    onChange={(e) =>
                      setInputs((p) => ({ ...p, sprinklered: e.target.checked }))
                    }
                    className="w-4 h-4 accent-indigo-600"
                  />
                </label>

                {/* Numeric Specifications */}
                <div className="space-y-3 pt-2 border-t border-slate-100">
                  <div className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    Plan Dimensions (Base Metric)
                  </div>

                  {(
                    [
                      ['ceilingHeightMm', 'Ceiling Height (mm)'],
                      ['minRoomAreaSqm', 'Min Habitable Room Area (m²)'],
                      ['corridorWidthMm', 'Corridor Clear Width (mm)'],
                      ['doorClearWidthMm', 'Door Clear Opening Width (mm)'],
                      ['stairRiserMm', 'Stair Riser Height (mm)'],
                      ['stairTreadMm', 'Stair Tread Depth (mm)'],
                      ['stairWidthMm', 'Stairway Clear Width (mm)'],
                      ['rampSlopePct', 'Ramp Slope (%)'],
                      ['guardrailHeightMm', 'Guardrail / Balustrade Height (mm)'],
                      ['handrailHeightMm', 'Handrail Height (mm)'],
                      ['accessibleParkingWidthMm', 'Accessible Parking + Aisle (mm)'],
                      ['exitTravelDistanceM', 'Max Exit Travel Distance (m)'],
                      ['windowToFloorPct', 'Window-to-Floor Ratio (%)'],
                      ['frontSetbackM', 'Front Yard Setback (m)'],
                    ] as [keyof DesignPlanInputs, string][]
                  ).map(([field, label]) => (
                    <div key={field} className="flex items-center justify-between gap-2">
                      <label className="text-xs text-slate-700">{label}</label>
                      <input
                        type="number"
                        step="any"
                        value={inputs[field] as number}
                        onChange={(e) => updateNumber(field, e.target.value)}
                        className="w-24 px-2.5 py-1 rounded-md border border-slate-300 text-xs font-mono text-right focus:outline-none focus:ring-2 focus:ring-indigo-500"
                      />
                    </div>
                  ))}
                </div>
              </div>
            </aside>

            {/* Right Panel: Compliance Results */}
            <section className="lg:col-span-8">
              <ComplianceResults
                summary={activeSummary}
                unitSystem={unitSystem}
                projectName={inputs.projectName}
              />
            </section>
          </div>
        )}
      </main>

      {/* Import JSON / CSV Modal */}
      {scheduleModalOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-5 shadow-xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">
                Import Design Schedule (JSON or CSV)
              </h3>
              <button
                type="button"
                onClick={() => setScheduleModalOpen(false)}
                className="text-xs text-slate-500 hover:text-slate-800"
              >
                Close
              </button>
            </div>
            <p className="text-xs text-slate-600">
              Upload a BIM/CAD schedule file or paste JSON / CSV key-value pairs (e.g.{' '}
              <code className="bg-slate-100 px-1 rounded">corridorWidthMm, 1250</code>).
            </p>
            <label className="inline-flex items-center gap-2 px-3 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-xs font-medium text-slate-800 cursor-pointer">
              <Upload className="w-4 h-4" />
              Choose .json or .csv file
              <input
                type="file"
                accept=".json,.csv,.txt"
                onChange={handleScheduleFile}
                className="hidden"
              />
            </label>
            <textarea
              rows={6}
              value={scheduleText}
              onChange={(e) => setScheduleText(e.target.value)}
              placeholder={`ceilingHeightMm, 2750\ncorridorWidthMm, 1250\ndoorClearWidthMm, 850\nrampSlopePct, 7.0`}
              className="w-full p-3 rounded-lg border border-slate-300 font-mono text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setScheduleModalOpen(false)}
                className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-medium text-slate-700"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleApplySchedule}
                className="px-4 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-xs font-medium text-white"
              >
                Parse &amp; Check Plan
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
