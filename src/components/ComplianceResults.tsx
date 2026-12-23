import React, { useState } from 'react';
import {
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Download,
  Printer,
  Filter,
  BookOpen,
} from 'lucide-react';
import {
  COUNTRY_STANDARDS,
  type UnitSystem,
} from '../data/standards';
import {
  formatMeasurement,
  type CheckStatus,
  type ComplianceSummary,
} from '../utils/complianceEngine';

interface ComplianceResultsProps {
  summary: ComplianceSummary;
  unitSystem: UnitSystem;
  projectName: string;
}

export const ComplianceResults: React.FC<ComplianceResultsProps> = ({
  summary,
  unitSystem,
  projectName,
}) => {
  const [statusFilter, setStatusFilter] = useState<'all' | CheckStatus>('all');
  const std = COUNTRY_STANDARDS[summary.country];

  const filtered = summary.results.filter((r) =>
    statusFilter === 'all' ? true : r.status === statusFilter
  );

  const exportJson = () => {
    const blob = new Blob(
      [JSON.stringify({ projectName, generatedAt: new Date().toISOString(), ...summary }, null, 2)],
      { type: 'application/json' }
    );
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${projectName.replace(/\s+/g, '_')}_${summary.country}_compliance.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const exportCsv = () => {
    const header = 'Category,Rule,Code Reference,Status,Actual,Delta,Remediation\n';
    const rows = summary.results
      .map(
        (r) =>
          `"${r.category}","${r.label}","${r.codeRef}","${r.status.toUpperCase()}","${formatMeasurement(
            r.actualValue,
            r.unit,
            unitSystem
          )}","${r.deltaText}","${r.remediation.replace(/"/g, '""')}"`
      )
      .join('\n');
    const blob = new Blob([header + rows], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${projectName.replace(/\s+/g, '_')}_${summary.country}_compliance.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-5">
      {/* Top Summary Card */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2.5">
              <span className="text-2xl">{summary.flag}</span>
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  {summary.countryName} Standard Compliance
                </h2>
                <p className="text-xs text-slate-500">{std.summary}</p>
              </div>
            </div>
            <div className="flex flex-wrap gap-1.5 mt-3">
              {std.primaryCodes.map((code) => (
                <span
                  key={code}
                  className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-slate-100 text-slate-700 border border-slate-200"
                >
                  <BookOpen className="w-3 h-3 text-indigo-600" />
                  {code}
                </span>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-4">
            <div className="text-right">
              <div className="text-xs uppercase tracking-wider text-slate-500 font-semibold">
                Compliance Score
              </div>
              <div
                className={`text-3xl font-extrabold ${
                  summary.scorePct >= 90
                    ? 'text-emerald-600'
                    : summary.scorePct >= 70
                    ? 'text-amber-600'
                    : 'text-rose-600'
                }`}
              >
                {summary.scorePct}%
              </div>
            </div>

            <div className="flex gap-2 no-print">
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-medium text-slate-700"
              >
                <Printer className="w-3.5 h-3.5" />
                Print / PDF
              </button>
              <button
                type="button"
                onClick={exportCsv}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-medium text-slate-700"
              >
                <Download className="w-3.5 h-3.5" />
                CSV
              </button>
              <button
                type="button"
                onClick={exportJson}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-xs font-medium text-white"
              >
                <Download className="w-3.5 h-3.5" />
                JSON
              </button>
            </div>
          </div>
        </div>

        {/* Metrics strip */}
        <div className="grid grid-cols-3 gap-3 mt-5 pt-4 border-t border-slate-100">
          <button
            type="button"
            onClick={() => setStatusFilter(statusFilter === 'pass' ? 'all' : 'pass')}
            className={`flex items-center justify-between p-3 rounded-lg border text-left transition ${
              statusFilter === 'pass'
                ? 'bg-emerald-50 border-emerald-400'
                : 'bg-emerald-50/50 border-emerald-200 hover:bg-emerald-50'
            }`}
          >
            <div>
              <div className="text-xs text-emerald-700 font-medium">Passed Checks</div>
              <div className="text-xl font-bold text-emerald-800">{summary.passed}</div>
            </div>
            <CheckCircle2 className="w-6 h-6 text-emerald-600" />
          </button>

          <button
            type="button"
            onClick={() => setStatusFilter(statusFilter === 'warning' ? 'all' : 'warning')}
            className={`flex items-center justify-between p-3 rounded-lg border text-left transition ${
              statusFilter === 'warning'
                ? 'bg-amber-50 border-amber-400'
                : 'bg-amber-50/50 border-amber-200 hover:bg-amber-50'
            }`}
          >
            <div>
              <div className="text-xs text-amber-700 font-medium">At Limit / Warnings</div>
              <div className="text-xl font-bold text-amber-800">{summary.warnings}</div>
            </div>
            <AlertTriangle className="w-6 h-6 text-amber-600" />
          </button>

          <button
            type="button"
            onClick={() => setStatusFilter(statusFilter === 'fail' ? 'all' : 'fail')}
            className={`flex items-center justify-between p-3 rounded-lg border text-left transition ${
              statusFilter === 'fail'
                ? 'bg-rose-50 border-rose-400'
                : 'bg-rose-50/50 border-rose-200 hover:bg-rose-50'
            }`}
          >
            <div>
              <div className="text-xs text-rose-700 font-medium">Code Violations</div>
              <div className="text-xl font-bold text-rose-800">{summary.failed}</div>
            </div>
            <XCircle className="w-6 h-6 text-rose-600" />
          </button>
        </div>
      </div>

      {/* Filter Header */}
      <div className="flex items-center justify-between no-print">
        <div className="flex items-center gap-2 text-xs text-slate-600">
          <Filter className="w-3.5 h-3.5" />
          <span>
            Showing <strong>{filtered.length}</strong> of {summary.totalChecks} checks
          </span>
        </div>
        {statusFilter !== 'all' && (
          <button
            type="button"
            onClick={() => setStatusFilter('all')}
            className="text-xs text-indigo-600 hover:underline font-medium"
          >
            Show all checks
          </button>
        )}
      </div>

      {/* Detailed Results Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="divide-y divide-slate-100">
          {filtered.map((item) => (
            <div
              key={item.ruleId}
              className={`p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                item.status === 'fail'
                  ? 'bg-rose-50/30'
                  : item.status === 'warning'
                  ? 'bg-amber-50/20'
                  : ''
              }`}
            >
              <div className="space-y-1 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  {item.status === 'pass' && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      PASS
                    </span>
                  )}
                  {item.status === 'warning' && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold bg-amber-100 text-amber-900">
                      <AlertTriangle className="w-3.5 h-3.5" />
                      AT LIMIT
                    </span>
                  )}
                  {item.status === 'fail' && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold bg-rose-100 text-rose-800">
                      <XCircle className="w-3.5 h-3.5" />
                      FAIL
                    </span>
                  )}
                  <span className="font-semibold text-sm text-slate-900">
                    {item.label}
                  </span>
                  <span className="text-xs px-2 py-0.5 rounded bg-slate-100 text-slate-600 font-mono">
                    {item.codeRef}
                  </span>
                  <span className="text-xs text-slate-400">{item.category}</span>
                </div>

                <p className="text-xs text-slate-600">
                  Requirement: <span className="font-medium">{item.thresholdNote}</span>
                </p>

                {item.status !== 'pass' && (
                  <p className="text-xs text-rose-700 bg-rose-50 border border-rose-100 rounded px-2.5 py-1.5 mt-1">
                    <strong>Remediation:</strong> {item.remediation}
                  </p>
                )}
              </div>

              <div className="sm:text-right shrink-0">
                <div className="text-sm font-bold font-mono text-slate-900">
                  {formatMeasurement(item.actualValue, item.unit, unitSystem)}
                </div>
                <div
                  className={`text-xs font-medium ${
                    item.status === 'pass'
                      ? 'text-emerald-600'
                      : item.status === 'warning'
                      ? 'text-amber-600'
                      : 'text-rose-600'
                  }`}
                >
                  {item.deltaText}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
