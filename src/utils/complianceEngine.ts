import {
  COUNTRY_STANDARDS,
  type CountryCode,
  type DesignPlanInputs,
  type RuleCategory,
  type UnitSystem,
} from '../data/standards';

export type CheckStatus = 'pass' | 'warning' | 'fail';

export interface RuleCheckResult {
  ruleId: string;
  field: keyof DesignPlanInputs;
  label: string;
  category: RuleCategory;
  actualValue: number;
  unit: 'mm' | 'm' | '%' | 'sqm';
  operator: 'min' | 'max' | 'range';
  minThreshold?: number;
  maxThreshold?: number;
  thresholdNote?: string;
  status: CheckStatus;
  deltaText: string;
  codeRef: string;
  remediation: string;
}

export interface ComplianceSummary {
  country: CountryCode;
  countryName: string;
  flag: string;
  totalChecks: number;
  passed: number;
  warnings: number;
  failed: number;
  scorePct: number;
  overallStatus: CheckStatus;
  results: RuleCheckResult[];
}

export function formatMeasurement(
  value: number,
  unit: 'mm' | 'm' | '%' | 'sqm',
  unitSystem: UnitSystem
): string {
  if (unit === '%') return `${Number(value.toFixed(2))}%`;
  if (unitSystem === 'metric') {
    if (unit === 'mm') return `${Math.round(value).toLocaleString()} mm`;
    if (unit === 'm') return `${Number(value.toFixed(2))} m`;
    if (unit === 'sqm') return `${Number(value.toFixed(1))} m²`;
  } else {
    if (unit === 'mm') {
      const inches = value / 25.4;
      if (inches >= 36) {
        const feet = Math.floor(inches / 12);
        const remIn = Math.round(inches % 12);
        return `${feet}'-${remIn}" (${Math.round(value)} mm)`;
      }
      return `${inches.toFixed(1)}" (${Math.round(value)} mm)`;
    }
    if (unit === 'm') {
      const feet = value * 3.28084;
      return `${feet.toFixed(1)} ft (${value.toFixed(1)} m)`;
    }
    if (unit === 'sqm') {
      const sqft = value * 10.7639;
      return `${Math.round(sqft)} sq ft (${value.toFixed(1)} m²)`;
    }
  }
  return `${value} ${unit}`;
}

export function evaluateDesignPlan(
  inputs: DesignPlanInputs,
  country: CountryCode
): ComplianceSummary {
  const std = COUNTRY_STANDARDS[country];
  const results: RuleCheckResult[] = std.rules.map((rule) => {
    const actual = Number(inputs[rule.field]);
    const thresh = rule.getThreshold(inputs.occupancy, inputs.sprinklered);
    let status: CheckStatus = 'pass';
    let deltaText = 'Compliant';

    if (rule.operator === 'min' && thresh.min !== undefined) {
      const diff = actual - thresh.min;
      if (diff < 0) {
        status = 'fail';
        deltaText = `Short by ${Math.abs(Number(diff.toFixed(2)))} ${rule.unit}`;
      } else if (diff === 0 || (rule.unit === 'mm' && diff < 25) || (rule.unit === 'm' && diff < 0.2)) {
        status = 'warning';
        deltaText = `At minimum (+${Number(diff.toFixed(2))} ${rule.unit})`;
      } else {
        deltaText = `+${Number(diff.toFixed(2))} ${rule.unit} margin`;
      }
    } else if (rule.operator === 'max' && thresh.max !== undefined) {
      const diff = thresh.max - actual;
      if (diff < 0) {
        status = 'fail';
        deltaText = `Exceeds by ${Math.abs(Number(diff.toFixed(2)))} ${rule.unit}`;
      } else if (diff === 0 || (rule.unit === 'mm' && diff < 5) || (rule.unit === '%' && diff < 0.25)) {
        status = 'warning';
        deltaText = `At limit (${Number(diff.toFixed(2))} ${rule.unit} margin)`;
      } else {
        deltaText = `${Number(diff.toFixed(2))} ${rule.unit} below max`;
      }
    } else if (rule.operator === 'range' && thresh.min !== undefined && thresh.max !== undefined) {
      if (actual < thresh.min) {
        status = 'fail';
        deltaText = `Below range by ${Number((thresh.min - actual).toFixed(1))} ${rule.unit}`;
      } else if (actual > thresh.max) {
        status = 'fail';
        deltaText = `Above range by ${Number((actual - thresh.max).toFixed(1))} ${rule.unit}`;
      } else {
        deltaText = 'Within range';
      }
    }

    return {
      ruleId: rule.id,
      field: rule.field,
      label: rule.label,
      category: rule.category,
      actualValue: actual,
      unit: rule.unit,
      operator: rule.operator,
      minThreshold: thresh.min,
      maxThreshold: thresh.max,
      thresholdNote: thresh.note,
      status,
      deltaText,
      codeRef: rule.codeRef,
      remediation: rule.remediation,
    };
  });

  const passed = results.filter((r) => r.status === 'pass').length;
  const warnings = results.filter((r) => r.status === 'warning').length;
  const failed = results.filter((r) => r.status === 'fail').length;
  const totalChecks = results.length;
  const scorePct = Math.round(((passed + warnings * 0.75) / totalChecks) * 100);
  const overallStatus: CheckStatus =
    failed > 0 ? 'fail' : warnings > 0 ? 'warning' : 'pass';

  return {
    country,
    countryName: std.name,
    flag: std.flag,
    totalChecks,
    passed,
    warnings,
    failed,
    scorePct,
    overallStatus,
    results,
  };
}

export function evaluateAllCountries(
  inputs: DesignPlanInputs
): Record<CountryCode, ComplianceSummary> {
  return {
    US: evaluateDesignPlan(inputs, 'US'),
    PH: evaluateDesignPlan(inputs, 'PH'),
    NZ: evaluateDesignPlan(inputs, 'NZ'),
    AU: evaluateDesignPlan(inputs, 'AU'),
  };
}

/**
 * Parses a JSON or CSV design schedule into partial DesignPlanInputs.
 */
export function parseScheduleText(raw: string): Partial<DesignPlanInputs> {
  const trimmed = raw.trim();
  const parsed: Partial<DesignPlanInputs> = {};

  if (trimmed.startsWith('{')) {
    try {
      const obj = JSON.parse(trimmed) as Record<string, unknown>;
      const numKeys: (keyof DesignPlanInputs)[] = [
        'ceilingHeightMm',
        'corridorWidthMm',
        'doorClearWidthMm',
        'stairRiserMm',
        'stairTreadMm',
        'stairWidthMm',
        'rampSlopePct',
        'guardrailHeightMm',
        'handrailHeightMm',
        'accessibleParkingWidthMm',
        'exitTravelDistanceM',
        'windowToFloorPct',
        'minRoomAreaSqm',
        'frontSetbackM',
      ];
      for (const k of numKeys) {
        if (typeof obj[k] === 'number' && !Number.isNaN(obj[k])) {
          (parsed as Record<string, unknown>)[k] = obj[k];
        }
      }
      if (typeof obj.projectName === 'string') parsed.projectName = obj.projectName;
      if (obj.occupancy === 'residential' || obj.occupancy === 'commercial') {
        parsed.occupancy = obj.occupancy;
      }
      if (typeof obj.sprinklered === 'boolean') parsed.sprinklered = obj.sprinklered;
      return parsed;
    } catch {
      // fall through to key-value / CSV parsing
    }
  }

  // CSV or key:value / key=value lines
  const lines = trimmed.split(/\r?\n/);
  const aliasMap: Record<string, keyof DesignPlanInputs> = {
    ceiling: 'ceilingHeightMm',
    ceilingheight: 'ceilingHeightMm',
    ceilingheightmm: 'ceilingHeightMm',
    corridor: 'corridorWidthMm',
    corridorwidth: 'corridorWidthMm',
    corridorwidthmm: 'corridorWidthMm',
    door: 'doorClearWidthMm',
    doorwidth: 'doorClearWidthMm',
    doorclearwidthmm: 'doorClearWidthMm',
    riser: 'stairRiserMm',
    stairriser: 'stairRiserMm',
    stairrisermm: 'stairRiserMm',
    tread: 'stairTreadMm',
    stairtread: 'stairTreadMm',
    stairtreadmm: 'stairTreadMm',
    stairwidth: 'stairWidthMm',
    stairwidthmm: 'stairWidthMm',
    ramp: 'rampSlopePct',
    rampslope: 'rampSlopePct',
    rampslopepct: 'rampSlopePct',
    guardrail: 'guardrailHeightMm',
    guardrailheightmm: 'guardrailHeightMm',
    handrail: 'handrailHeightMm',
    handrailheightmm: 'handrailHeightMm',
    parking: 'accessibleParkingWidthMm',
    accessibleparkingwidthmm: 'accessibleParkingWidthMm',
    exittravel: 'exitTravelDistanceM',
    exittraveldistancem: 'exitTravelDistanceM',
    windowratio: 'windowToFloorPct',
    windowtofloorpct: 'windowToFloorPct',
    roomarea: 'minRoomAreaSqm',
    minroomareasqm: 'minRoomAreaSqm',
    setback: 'frontSetbackM',
    frontsetbackm: 'frontSetbackM',
  };

  for (const line of lines) {
    const parts = line.split(/[,:=]/).map((s) => s.trim());
    if (parts.length < 2) continue;
    const keyNorm = parts[0].toLowerCase().replace(/[^a-z0-9]/g, '');
    const mapped = aliasMap[keyNorm];
    if (mapped) {
      const val = parseFloat(parts[1]);
      if (!Number.isNaN(val)) {
        (parsed as Record<string, unknown>)[mapped] = val;
      }
    }
  }

  return parsed;
}
