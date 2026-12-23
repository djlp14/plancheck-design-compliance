export type CountryCode = 'US' | 'PH' | 'NZ' | 'AU';
export type OccupancyType = 'residential' | 'commercial';
export type UnitSystem = 'metric' | 'imperial';

export interface DesignPlanInputs {
  projectName: string;
  occupancy: OccupancyType;
  sprinklered: boolean;
  ceilingHeightMm: number;
  corridorWidthMm: number;
  doorClearWidthMm: number;
  stairRiserMm: number;
  stairTreadMm: number;
  stairWidthMm: number;
  rampSlopePct: number;
  guardrailHeightMm: number;
  handrailHeightMm: number;
  accessibleParkingWidthMm: number;
  exitTravelDistanceM: number;
  windowToFloorPct: number;
  minRoomAreaSqm: number;
  frontSetbackM: number;
}

export type RuleCategory =
  | 'Geometry & Rooms'
  | 'Doors & Corridors'
  | 'Stairs & Ramps'
  | 'Safety Barriers'
  | 'Fire & Egress'
  | 'Accessibility & Parking'
  | 'Light & Ventilation'
  | 'Site & Setbacks';

export interface StandardRule {
  id: string;
  field: keyof DesignPlanInputs;
  label: string;
  category: RuleCategory;
  operator: 'min' | 'max' | 'range';
  unit: 'mm' | 'm' | '%' | 'sqm';
  /** Evaluates the dynamic threshold based on occupancy & sprinkler status */
  getThreshold: (
    occupancy: OccupancyType,
    sprinklered: boolean
  ) => { min?: number; max?: number; note?: string };
  codeRef: string;
  remediation: string;
}

export interface CountryStandard {
  code: CountryCode;
  name: string;
  flag: string;
  primaryCodes: string[];
  summary: string;
  defaultUnit: UnitSystem;
  rules: StandardRule[];
}

export const COUNTRY_STANDARDS: Record<CountryCode, CountryStandard> = {
  US: {
    code: 'US',
    name: 'United States',
    flag: '🇺🇸',
    primaryCodes: ['IBC 2021/2024', 'ADA 2010', 'NFPA 101'],
    summary: 'International Building Code (IBC), ADA Accessibility Standards, and NFPA Life Safety.',
    defaultUnit: 'imperial',
    rules: [
      {
        id: 'us-ceiling',
        field: 'ceilingHeightMm',
        label: 'Habitable Ceiling Height',
        category: 'Geometry & Rooms',
        operator: 'min',
        unit: 'mm',
        getThreshold: () => ({ min: 2134, note: '7\'-0" minimum in habitable spaces' }),
        codeRef: 'IBC §1208.2',
        remediation: 'Increase clear ceiling height to at least 2,134 mm (7\'-0") or 2,286 mm (7\'-6") for primary commercial spaces.',
      },
      {
        id: 'us-room-area',
        field: 'minRoomAreaSqm',
        label: 'Minimum Habitable Room Area',
        category: 'Geometry & Rooms',
        operator: 'min',
        unit: 'sqm',
        getThreshold: () => ({ min: 6.5, note: '70 sq ft minimum net floor area' }),
        codeRef: 'IBC §1208.3',
        remediation: 'Expand room footprint to at least 6.5 m² (70 sq ft) with minimum 2,134 mm (7 ft) width.',
      },
      {
        id: 'us-corridor',
        field: 'corridorWidthMm',
        label: 'Corridor Clear Width',
        category: 'Doors & Corridors',
        operator: 'min',
        unit: 'mm',
        getThreshold: (occ) =>
          occ === 'commercial'
            ? { min: 1118, note: '44" min for commercial/occupancy ≥ 50' }
            : { min: 914, note: '36" min for residential / < 50 occupants' },
        codeRef: 'IBC Table 1020.3',
        remediation: 'Widen corridor clear width to at least 1,118 mm (44") for commercial or 914 mm (36") for residential.',
      },
      {
        id: 'us-door',
        field: 'doorClearWidthMm',
        label: 'Accessible Door Clear Width',
        category: 'Doors & Corridors',
        operator: 'min',
        unit: 'mm',
        getThreshold: () => ({ min: 813, note: '32" clear opening (typically 36" door leaf)' }),
        codeRef: 'IBC §1010.1.1 / ADA §404.2.3',
        remediation: 'Specify a wider door leaf (914 mm / 36" nominal) to achieve at least 813 mm (32") clear opening.',
      },
      {
        id: 'us-riser',
        field: 'stairRiserMm',
        label: 'Maximum Stair Riser Height',
        category: 'Stairs & Ramps',
        operator: 'max',
        unit: 'mm',
        getThreshold: (occ) =>
          occ === 'commercial'
            ? { max: 178, note: '7" max commercial riser (4" min)' }
            : { max: 197, note: '7-3/4" max residential (IRC R311.7.5.1)' },
        codeRef: 'IBC §1011.5.2 / IRC R311.7',
        remediation: 'Add steps or adjust floor-to-floor geometry so each riser does not exceed 178 mm (7") commercial or 197 mm (7.75") residential.',
      },
      {
        id: 'us-tread',
        field: 'stairTreadMm',
        label: 'Minimum Stair Tread Depth',
        category: 'Stairs & Ramps',
        operator: 'min',
        unit: 'mm',
        getThreshold: (occ) =>
          occ === 'commercial'
            ? { min: 279, note: '11" min tread depth' }
            : { min: 254, note: '10" min residential tread (IRC)' },
        codeRef: 'IBC §1011.5.2',
        remediation: 'Increase stair run/tread depth to at least 279 mm (11") commercial or 254 mm (10") residential.',
      },
      {
        id: 'us-stair-width',
        field: 'stairWidthMm',
        label: 'Minimum Stairway Width',
        category: 'Stairs & Ramps',
        operator: 'min',
        unit: 'mm',
        getThreshold: (occ) =>
          occ === 'commercial'
            ? { min: 1118, note: '44" min commercial egress stair' }
            : { min: 914, note: '36" min residential stair' },
        codeRef: 'IBC §1011.2',
        remediation: 'Widen stair clear width between walls/handrails to meet egress width.',
      },
      {
        id: 'us-ramp',
        field: 'rampSlopePct',
        label: 'Accessible Ramp Maximum Slope',
        category: 'Stairs & Ramps',
        operator: 'max',
        unit: '%',
        getThreshold: () => ({ max: 8.33, note: '1:12 max running slope (8.33%)' }),
        codeRef: 'ADA §405.2 / IBC §1012.2',
        remediation: 'Extend ramp length or add intermediate landings so running slope is ≤ 8.33% (1:12).',
      },
      {
        id: 'us-guardrail',
        field: 'guardrailHeightMm',
        label: 'Minimum Guardrail Height',
        category: 'Safety Barriers',
        operator: 'min',
        unit: 'mm',
        getThreshold: (occ) =>
          occ === 'commercial'
            ? { min: 1067, note: '42" min commercial guard' }
            : { min: 914, note: '36" min residential guard (IRC)' },
        codeRef: 'IBC §1015.3',
        remediation: 'Raise protective guardrails/balustrades to 1,067 mm (42") commercial or 914 mm (36") residential.',
      },
      {
        id: 'us-handrail',
        field: 'handrailHeightMm',
        label: 'Handrail Gripping Height',
        category: 'Safety Barriers',
        operator: 'range',
        unit: 'mm',
        getThreshold: () => ({ min: 864, max: 965, note: '34" to 38" above stair nosings/ramp' }),
        codeRef: 'IBC §1014.2 / ADA §505.4',
        remediation: 'Mount continuous handrail between 864 mm (34") and 965 mm (38") above nosing line.',
      },
      {
        id: 'us-parking',
        field: 'accessibleParkingWidthMm',
        label: 'Accessible Parking + Aisle Width',
        category: 'Accessibility & Parking',
        operator: 'min',
        unit: 'mm',
        getThreshold: () => ({ min: 3962, note: '8\'-0" stall + 5\'-0" access aisle (13\'-0" total)' }),
        codeRef: 'ADA §502.2 / §502.3',
        remediation: 'Provide at least 2,438 mm (8 ft) stall + 1,524 mm (5 ft) striped access aisle (3,962 mm total).',
      },
      {
        id: 'us-egress',
        field: 'exitTravelDistanceM',
        label: 'Max Exit Access Travel Distance',
        category: 'Fire & Egress',
        operator: 'max',
        unit: 'm',
        getThreshold: (_occ, spr) =>
          spr
            ? { max: 76.2, note: '250 ft max (sprinklered Business/Res)' }
            : { max: 61.0, note: '200 ft max (unsprinklered)' },
        codeRef: 'IBC Table 1017.2',
        remediation: 'Relocate exit stair/door or add an additional fire exit to reduce travel distance.',
      },
      {
        id: 'us-light-vent',
        field: 'windowToFloorPct',
        label: 'Natural Light Glazing Ratio',
        category: 'Light & Ventilation',
        operator: 'min',
        unit: '%',
        getThreshold: () => ({ min: 8, note: '8% min glazing-to-floor area (4% openable vent)' }),
        codeRef: 'IBC §1204.2',
        remediation: 'Increase window glazing area to at least 8% of room floor area (or provide mechanical light/vent).',
      },
      {
        id: 'us-setback',
        field: 'frontSetbackM',
        label: 'Typical Front Yard Setback',
        category: 'Site & Setbacks',
        operator: 'min',
        unit: 'm',
        getThreshold: (occ) =>
          occ === 'commercial'
            ? { min: 3.0, note: 'Typical 10 ft commercial/mixed-use setback (verify local zoning)' }
            : { min: 6.0, note: 'Typical 20 ft residential front setback (verify local zoning)' },
        codeRef: 'Local Zoning / IBC',
        remediation: 'Shift building footprint back from front property line to satisfy zoning setback.',
      },
    ],
  },

  PH: {
    code: 'PH',
    name: 'Philippines',
    flag: '🇵🇭',
    primaryCodes: ['NBCP (PD 1096)', 'BP 344', 'RA 9514 (Fire Code)'],
    summary: 'National Building Code of the Philippines (PD 1096), BP 344 Accessibility Law, and Revised Fire Code (RA 9514).',
    defaultUnit: 'metric',
    rules: [
      {
        id: 'ph-ceiling',
        field: 'ceilingHeightMm',
        label: 'Habitable Ceiling Height',
        category: 'Geometry & Rooms',
        operator: 'min',
        unit: 'mm',
        getThreshold: () => ({ min: 2700, note: '2.70 m min (1st storey naturally ventilated; 2.40 m if artificially ventilated)' }),
        codeRef: 'NBCP Rule VIII §805',
        remediation: 'Raise ceiling height to at least 2,700 mm for naturally ventilated ground floors (2,400 mm for upper/artificial vent).',
      },
      {
        id: 'ph-room-area',
        field: 'minRoomAreaSqm',
        label: 'Minimum Habitable Room Area',
        category: 'Geometry & Rooms',
        operator: 'min',
        unit: 'sqm',
        getThreshold: () => ({ min: 6.0, note: '6.0 m² min with 2.0 m minimum dimension' }),
        codeRef: 'NBCP Rule VIII §806',
        remediation: 'Ensure habitable rooms have at least 6.0 m² area and a minimum horizontal dimension of 2,000 mm.',
      },
      {
        id: 'ph-corridor',
        field: 'corridorWidthMm',
        label: 'Corridor Clear Width',
        category: 'Doors & Corridors',
        operator: 'min',
        unit: 'mm',
        getThreshold: (occ) =>
          occ === 'commercial'
            ? { min: 1200, note: '1,200 mm min accessible corridor (BP 344) / 1,120 mm Fire Code' }
            : { min: 1100, note: '1,100 mm min residential corridor (NBCP)' },
        codeRef: 'NBCP / BP 344 / RA 9514',
        remediation: 'Widen corridor to at least 1,200 mm (commercial/accessible) or 1,100 mm (residential).',
      },
      {
        id: 'ph-door',
        field: 'doorClearWidthMm',
        label: 'Door Clear Opening Width',
        category: 'Doors & Corridors',
        operator: 'min',
        unit: 'mm',
        getThreshold: () => ({ min: 800, note: '800 mm minimum clear opening (BP 344)' }),
        codeRef: 'BP 344 IRR II.B.4',
        remediation: 'Use at least an 850–900 mm door leaf to ensure 800 mm minimum clear opening width.',
      },
      {
        id: 'ph-riser',
        field: 'stairRiserMm',
        label: 'Maximum Stair Riser Height',
        category: 'Stairs & Ramps',
        operator: 'max',
        unit: 'mm',
        getThreshold: (occ) =>
          occ === 'commercial'
            ? { max: 180, note: '180 mm max riser for commercial / fire exits (RA 9514)' }
            : { max: 200, note: '200 mm max residential riser (NBCP §1207)' },
        codeRef: 'NBCP §1207 / RA 9514',
        remediation: 'Reduce riser height to ≤ 180 mm (commercial/fire exit) or ≤ 200 mm (residential).',
      },
      {
        id: 'ph-tread',
        field: 'stairTreadMm',
        label: 'Minimum Stair Tread Depth',
        category: 'Stairs & Ramps',
        operator: 'min',
        unit: 'mm',
        getThreshold: (occ) =>
          occ === 'commercial'
            ? { min: 280, note: '280 mm min tread for fire exits (RA 9514)' }
            : { min: 250, note: '250 mm min residential tread (NBCP §1207)' },
        codeRef: 'NBCP §1207 / RA 9514',
        remediation: 'Increase stair tread depth to ≥ 280 mm (commercial/egress) or ≥ 250 mm (residential).',
      },
      {
        id: 'ph-stair-width',
        field: 'stairWidthMm',
        label: 'Minimum Stairway Width',
        category: 'Stairs & Ramps',
        operator: 'min',
        unit: 'mm',
        getThreshold: (occ) =>
          occ === 'commercial'
            ? { min: 1120, note: '1,120 mm min commercial/fire exit stair (RA 9514)' }
            : { min: 750, note: '750 mm min private residential stair (NBCP)' },
        codeRef: 'NBCP §1207 / RA 9514',
        remediation: 'Widen stair to ≥ 1,120 mm for commercial/public egress or ≥ 750 mm for private residential.',
      },
      {
        id: 'ph-ramp',
        field: 'rampSlopePct',
        label: 'Accessible Ramp Maximum Slope',
        category: 'Stairs & Ramps',
        operator: 'max',
        unit: '%',
        getThreshold: () => ({ max: 8.33, note: '1:12 max gradient (8.33%), min width 1,200 mm' }),
        codeRef: 'BP 344 IRR II.B.2',
        remediation: 'Flatten ramp gradient to 1:12 (8.33%) or gentler with 1,500 mm landings every 6.0 m.',
      },
      {
        id: 'ph-guardrail',
        field: 'guardrailHeightMm',
        label: 'Minimum Guardrail Height',
        category: 'Safety Barriers',
        operator: 'min',
        unit: 'mm',
        getThreshold: () => ({ min: 1000, note: '1,000 mm min guardrail height (1,060 mm on fire escapes)' }),
        codeRef: 'NBCP / RA 9514',
        remediation: 'Raise balcony/stair guardrails to at least 1,000 mm (1,060 mm for egress stairs).',
      },
      {
        id: 'ph-handrail',
        field: 'handrailHeightMm',
        label: 'Handrail Height (BP 344)',
        category: 'Safety Barriers',
        operator: 'range',
        unit: 'mm',
        getThreshold: () => ({ min: 850, max: 950, note: '900 mm primary handrail (+ 700 mm dual rail for BP 344)' }),
        codeRef: 'BP 344 IRR II.B.3',
        remediation: 'Install handrail at 900 mm (range 850–950 mm) plus secondary rail at 700 mm on accessible routes.',
      },
      {
        id: 'ph-parking',
        field: 'accessibleParkingWidthMm',
        label: 'Accessible Parking Slot Width',
        category: 'Accessibility & Parking',
        operator: 'min',
        unit: 'mm',
        getThreshold: () => ({ min: 3700, note: '3,700 mm total width (incl. 1,200 mm walkway)' }),
        codeRef: 'BP 344 IRR II.A',
        remediation: 'Provide 3,700 mm total accessible parking width (2,500 mm stall + 1,200 mm adjacent walkway).',
      },
      {
        id: 'ph-egress',
        field: 'exitTravelDistanceM',
        label: 'Max Exit Travel Distance',
        category: 'Fire & Egress',
        operator: 'max',
        unit: 'm',
        getThreshold: (_occ, spr) =>
          spr
            ? { max: 61.0, note: '61 m max (sprinklered, RA 9514)' }
            : { max: 46.0, note: '46 m max (unsprinklered, RA 9514)' },
        codeRef: 'RA 9514 Rule 10 §10.2.5.2',
        remediation: 'Shorten exit travel path or add a compliant fire exit stair to stay within 46 m / 61 m.',
      },
      {
        id: 'ph-light-vent',
        field: 'windowToFloorPct',
        label: 'Window Opening to Floor Ratio',
        category: 'Light & Ventilation',
        operator: 'min',
        unit: '%',
        getThreshold: () => ({ min: 10, note: '10% minimum window opening of floor area (NBCP §808)' }),
        codeRef: 'NBCP Rule VIII §808',
        remediation: 'Increase operable window area to at least 10% of the room floor area.',
      },
      {
        id: 'ph-setback',
        field: 'frontSetbackM',
        label: 'Minimum Front Setback',
        category: 'Site & Setbacks',
        operator: 'min',
        unit: 'm',
        getThreshold: (occ) =>
          occ === 'commercial'
            ? { min: 5.0, note: '5.0 m min commercial front setback (NBCP Table VIII.3)' }
            : { min: 4.5, note: '4.5 m min R-1/R-2 residential front setback (NBCP Table VIII.2)' },
        codeRef: 'NBCP Rule VIII Tables VIII.2–3',
        remediation: 'Increase front yard setback to ≥ 4.5 m (residential) or ≥ 5.0 m (commercial).',
      },
    ],
  },

  NZ: {
    code: 'NZ',
    name: 'New Zealand',
    flag: '🇳🇿',
    primaryCodes: ['NZBC Clauses D1/F4/G4/G7', 'NZS 4121:2001'],
    summary: 'New Zealand Building Code (NZBC Acceptable Solutions) and NZS 4121 Design for Access and Mobility.',
    defaultUnit: 'metric',
    rules: [
      {
        id: 'nz-ceiling',
        field: 'ceilingHeightMm',
        label: 'Habitable Ceiling Height',
        category: 'Geometry & Rooms',
        operator: 'min',
        unit: 'mm',
        getThreshold: () => ({ min: 2400, note: '2,400 mm standard habitable ceiling height (2,100 mm corridors)' }),
        codeRef: 'NZBC G7 / Acceptable Solutions',
        remediation: 'Increase habitable room ceiling height to at least 2,400 mm.',
      },
      {
        id: 'nz-room-area',
        field: 'minRoomAreaSqm',
        label: 'Minimum Habitable Room Area',
        category: 'Geometry & Rooms',
        operator: 'min',
        unit: 'sqm',
        getThreshold: () => ({ min: 6.0, note: '6.0 m² practical minimum habitable bedroom/study' }),
        codeRef: 'NZ Housing Improvement Regs',
        remediation: 'Provide at least 6.0 m² net floor area for habitable rooms.',
      },
      {
        id: 'nz-corridor',
        field: 'corridorWidthMm',
        label: 'Accessible / Corridor Width',
        category: 'Doors & Corridors',
        operator: 'min',
        unit: 'mm',
        getThreshold: (occ) =>
          occ === 'commercial'
            ? { min: 1200, note: '1,200 mm min accessible route width (NZS 4121)' }
            : { min: 900, note: '900 mm min private residential corridor (D1/AS1)' },
        codeRef: 'NZBC D1/AS1 / NZS 4121',
        remediation: 'Widen corridor to ≥ 1,200 mm for accessible routes or ≥ 900 mm for private residential.',
      },
      {
        id: 'nz-door',
        field: 'doorClearWidthMm',
        label: 'Accessible Door Clear Width',
        category: 'Doors & Corridors',
        operator: 'min',
        unit: 'mm',
        getThreshold: () => ({ min: 760, note: '760 mm min clear opening (810 mm door leaf)' }),
        codeRef: 'NZBC D1/AS1 §7.0 / NZS 4121',
        remediation: 'Specify an 810 mm+ door leaf so clear opening is at least 760 mm.',
      },
      {
        id: 'nz-riser',
        field: 'stairRiserMm',
        label: 'Maximum Stair Riser Height',
        category: 'Stairs & Ramps',
        operator: 'max',
        unit: 'mm',
        getThreshold: (occ) =>
          occ === 'commercial'
            ? { max: 180, note: '180 mm max common/accessible stair riser (D1/AS1 Table 6)' }
            : { max: 190, note: '190 mm max private stair riser (D1/AS1 Table 6)' },
        codeRef: 'NZBC D1/AS1 Table 6',
        remediation: 'Adjust stair flight so risers do not exceed 180 mm (common/accessible) or 190 mm (private).',
      },
      {
        id: 'nz-tread',
        field: 'stairTreadMm',
        label: 'Minimum Stair Tread Depth',
        category: 'Stairs & Ramps',
        operator: 'min',
        unit: 'mm',
        getThreshold: (occ) =>
          occ === 'commercial'
            ? { min: 280, note: '280 mm min tread (310 mm accessible)' }
            : { min: 240, note: '240 mm min private stair tread' },
        codeRef: 'NZBC D1/AS1 Table 6',
        remediation: 'Increase stair tread going to at least 280 mm (common) or 240 mm (private).',
      },
      {
        id: 'nz-stair-width',
        field: 'stairWidthMm',
        label: 'Minimum Stairway Width',
        category: 'Stairs & Ramps',
        operator: 'min',
        unit: 'mm',
        getThreshold: (occ) =>
          occ === 'commercial'
            ? { min: 1000, note: '1,000 mm min common/public stair' }
            : { min: 850, note: '850 mm min private stair' },
        codeRef: 'NZBC D1/AS1 §4.1',
        remediation: 'Widen stair clear width to ≥ 1,000 mm (common/public) or ≥ 850 mm (private).',
      },
      {
        id: 'nz-ramp',
        field: 'rampSlopePct',
        label: 'Accessible Ramp Maximum Slope',
        category: 'Stairs & Ramps',
        operator: 'max',
        unit: '%',
        getThreshold: () => ({ max: 8.33, note: '1:12 max accessible ramp slope (8.33%)' }),
        codeRef: 'NZBC D1/AS1 Table 3',
        remediation: 'Reduce ramp slope to 1:12 (8.33%) or flatter with compliant level landings.',
      },
      {
        id: 'nz-guardrail',
        field: 'guardrailHeightMm',
        label: 'Minimum Barrier / Guard Height',
        category: 'Safety Barriers',
        operator: 'min',
        unit: 'mm',
        getThreshold: (occ) =>
          occ === 'commercial'
            ? { min: 1100, note: '1,100 mm min commercial/external barrier' }
            : { min: 1000, note: '1,000 mm min residential deck/landing barrier' },
        codeRef: 'NZBC F4/AS1 Table 1',
        remediation: 'Raise safety barrier height to 1,100 mm (commercial/public) or 1,000 mm (residential).',
      },
      {
        id: 'nz-handrail',
        field: 'handrailHeightMm',
        label: 'Handrail Height',
        category: 'Safety Barriers',
        operator: 'range',
        unit: 'mm',
        getThreshold: () => ({ min: 900, max: 1000, note: '900–1,000 mm above pitch line/ramp' }),
        codeRef: 'NZBC D1/AS1 §6.0',
        remediation: 'Position handrail between 900 mm and 1,000 mm above stair pitch line.',
      },
      {
        id: 'nz-parking',
        field: 'accessibleParkingWidthMm',
        label: 'Accessible Parking Space Width',
        category: 'Accessibility & Parking',
        operator: 'min',
        unit: 'mm',
        getThreshold: () => ({ min: 3500, note: '3,500 mm total (2,400 mm space + 1,100 mm side aisle)' }),
        codeRef: 'NZS 4121:2001 §5.4',
        remediation: 'Provide 3,500 mm total accessible bay width (or 2,400 mm + shared 1,100 mm aisle).',
      },
      {
        id: 'nz-egress',
        field: 'exitTravelDistanceM',
        label: 'Max Exit Travel Distance',
        category: 'Fire & Egress',
        operator: 'max',
        unit: 'm',
        getThreshold: (_occ, spr) =>
          spr
            ? { max: 90.0, note: '90 m max open path (sprinklered C/AS2)' }
            : { max: 60.0, note: '60 m max open path (unsprinklered C/AS2)' },
        codeRef: 'NZBC C/AS2 Table 3.2',
        remediation: 'Reduce escape route travel distance to within 60 m (unsprinklered) or 90 m (sprinklered).',
      },
      {
        id: 'nz-light-vent',
        field: 'windowToFloorPct',
        label: 'Net Openable Ventilation Area',
        category: 'Light & Ventilation',
        operator: 'min',
        unit: '%',
        getThreshold: () => ({ min: 5, note: '5% min net openable window area of floor area (G4/AS1)' }),
        codeRef: 'NZBC G4/AS1 §1.2',
        remediation: 'Provide at least 5% net openable window area relative to room floor area.',
      },
      {
        id: 'nz-setback',
        field: 'frontSetbackM',
        label: 'Typical Front Yard Setback',
        category: 'Site & Setbacks',
        operator: 'min',
        unit: 'm',
        getThreshold: (occ) =>
          occ === 'commercial'
            ? { min: 2.5, note: 'Typical 2.5 m commercial/mixed setback (verify District Plan)' }
            : { min: 4.5, note: 'Typical 4.5 m residential front yard (verify District Plan)' },
        codeRef: 'NZ District Plan / Resource Consent',
        remediation: 'Adjust front boundary setback per local territorial authority District Plan.',
      },
    ],
  },

  AU: {
    code: 'AU',
    name: 'Australia',
    flag: '🇦🇺',
    primaryCodes: ['NCC / BCA 2022', 'AS 1428.1-2021', 'AS/NZS 2890.6'],
    summary: 'National Construction Code (NCC / BCA), AS 1428.1 Accessibility, and Australian Standards.',
    defaultUnit: 'metric',
    rules: [
      {
        id: 'au-ceiling',
        field: 'ceilingHeightMm',
        label: 'Habitable Ceiling Height',
        category: 'Geometry & Rooms',
        operator: 'min',
        unit: 'mm',
        getThreshold: () => ({ min: 2400, note: '2,400 mm min in habitable rooms (2,100 mm corridors/bathrooms)' }),
        codeRef: 'NCC Vol 1 F5D2 / Vol 2 H3P1',
        remediation: 'Ensure habitable rooms achieve at least 2,400 mm floor-to-ceiling height.',
      },
      {
        id: 'au-room-area',
        field: 'minRoomAreaSqm',
        label: 'Minimum Habitable Room Area',
        category: 'Geometry & Rooms',
        operator: 'min',
        unit: 'sqm',
        getThreshold: () => ({ min: 6.5, note: '6.5 m² practical minimum habitable room' }),
        codeRef: 'NCC / Livable Housing Design',
        remediation: 'Design habitable rooms to at least 6.5 m² floor area.',
      },
      {
        id: 'au-corridor',
        field: 'corridorWidthMm',
        label: 'Corridor Clear Width',
        category: 'Doors & Corridors',
        operator: 'min',
        unit: 'mm',
        getThreshold: (occ) =>
          occ === 'commercial'
            ? { min: 1200, note: '1,200 mm min accessible path of travel (AS 1428.1)' }
            : { min: 1000, note: '1,000 mm min Livable Housing / NCC residential corridor' },
        codeRef: 'NCC D2D8 / AS 1428.1',
        remediation: 'Widen corridor to ≥ 1,200 mm (commercial/accessible) or ≥ 1,000 mm (residential).',
      },
      {
        id: 'au-door',
        field: 'doorClearWidthMm',
        label: 'Accessible Door Clear Width',
        category: 'Doors & Corridors',
        operator: 'min',
        unit: 'mm',
        getThreshold: () => ({ min: 850, note: '850 mm min clear opening width (AS 1428.1 Cl. 13.2)' }),
        codeRef: 'AS 1428.1-2021 Cl. 13.2',
        remediation: 'Use a 920 mm+ door leaf to achieve the strict 850 mm minimum clear opening.',
      },
      {
        id: 'au-riser',
        field: 'stairRiserMm',
        label: 'Maximum Stair Riser Height',
        category: 'Stairs & Ramps',
        operator: 'max',
        unit: 'mm',
        getThreshold: () => ({ max: 190, note: '190 mm max riser (115 mm min) per NCC D3D14' }),
        codeRef: 'NCC Vol 1 D3D14 / Vol 2 H5D2',
        remediation: 'Reduce stair riser height to ≤ 190 mm (and ≥ 115 mm) consistently across the flight.',
      },
      {
        id: 'au-tread',
        field: 'stairTreadMm',
        label: 'Minimum Stair Tread (Going)',
        category: 'Stairs & Ramps',
        operator: 'min',
        unit: 'mm',
        getThreshold: (occ) =>
          occ === 'commercial'
            ? { min: 250, note: '250 mm min going (commercial/public)' }
            : { min: 240, note: '240 mm min going (Class 1 residential)' },
        codeRef: 'NCC Vol 1 D3D14 / Vol 2 H5D2',
        remediation: 'Increase stair going/tread depth to ≥ 250 mm (commercial) or ≥ 240 mm (residential).',
      },
      {
        id: 'au-stair-width',
        field: 'stairWidthMm',
        label: 'Minimum Stairway Width',
        category: 'Stairs & Ramps',
        operator: 'min',
        unit: 'mm',
        getThreshold: () => ({ min: 1000, note: '1,000 mm minimum unobstructed width (NCC D2D8)' }),
        codeRef: 'NCC Vol 1 D2D8',
        remediation: 'Ensure unobstructed stair width between handrails/walls is at least 1,000 mm.',
      },
      {
        id: 'au-ramp',
        field: 'rampSlopePct',
        label: 'Accessible Ramp Maximum Slope',
        category: 'Stairs & Ramps',
        operator: 'max',
        unit: '%',
        getThreshold: () => ({ max: 7.14, note: '1:14 max gradient (7.14%) for accessible ramps > 1.5 m' }),
        codeRef: 'AS 1428.1-2021 Cl. 10.3',
        remediation: 'Flatten accessible ramp to 1:14 (7.14%) or gentler — stricter than 1:12 in US/PH/NZ.',
      },
      {
        id: 'au-guardrail',
        field: 'guardrailHeightMm',
        label: 'Minimum Balustrade Height',
        category: 'Safety Barriers',
        operator: 'min',
        unit: 'mm',
        getThreshold: () => ({ min: 1000, note: '1,000 mm min above floor/landing (865 mm on stair flights)' }),
        codeRef: 'NCC Vol 1 D3D18',
        remediation: 'Raise balustrade/barrier height to at least 1,000 mm above finished floor level.',
      },
      {
        id: 'au-handrail',
        field: 'handrailHeightMm',
        label: 'Handrail Height',
        category: 'Safety Barriers',
        operator: 'range',
        unit: 'mm',
        getThreshold: () => ({ min: 865, max: 1000, note: '865–1,000 mm above stair nosings / ramp' }),
        codeRef: 'AS 1428.1 Cl. 12 / NCC D3D22',
        remediation: 'Install continuous handrail between 865 mm and 1,000 mm above nosing line.',
      },
      {
        id: 'au-parking',
        field: 'accessibleParkingWidthMm',
        label: 'Accessible Parking + Shared Zone',
        category: 'Accessibility & Parking',
        operator: 'min',
        unit: 'mm',
        getThreshold: () => ({ min: 4800, note: '2,400 mm bay + 2,400 mm shared zone (4,800 mm total)' }),
        codeRef: 'AS/NZS 2890.6',
        remediation: 'Provide 2,400 mm dedicated bay plus 2,400 mm shared zone (4,800 mm total width).',
      },
      {
        id: 'au-egress',
        field: 'exitTravelDistanceM',
        label: 'Max Exit Travel Distance',
        category: 'Fire & Egress',
        operator: 'max',
        unit: 'm',
        getThreshold: (_occ, spr) =>
          spr
            ? { max: 40.0, note: '40 m max to nearest of 2+ exits (NCC D2D5)' }
            : { max: 20.0, note: '20 m max to a single exit / point of choice' },
        codeRef: 'NCC Vol 1 D2D5',
        remediation: 'Add an alternate exit or shorten corridor travel to ≤ 20 m (single exit) / ≤ 40 m (multiple exits).',
      },
      {
        id: 'au-light-vent',
        field: 'windowToFloorPct',
        label: 'Natural Light Glazing Ratio',
        category: 'Light & Ventilation',
        operator: 'min',
        unit: '%',
        getThreshold: () => ({ min: 10, note: '10% min natural light (5% openable ventilation)' }),
        codeRef: 'NCC F6D2 / F6D7',
        remediation: 'Increase window glazing area to ≥ 10% of floor area (with ≥ 5% openable for ventilation).',
      },
      {
        id: 'au-setback',
        field: 'frontSetbackM',
        label: 'Typical Front Boundary Setback',
        category: 'Site & Setbacks',
        operator: 'min',
        unit: 'm',
        getThreshold: (occ) =>
          occ === 'commercial'
            ? { min: 3.0, note: 'Typical 3.0 m commercial setback (verify LEP/DCP)' }
            : { min: 6.0, note: 'Typical 6.0 m residential front setback (verify State/Local DCP)' },
        codeRef: 'State Planning / Local DCP',
        remediation: 'Increase front boundary setback to align with local Development Control Plan.',
      },
    ],
  },
};

export interface SamplePreset {
  id: string;
  name: string;
  description: string;
  inputs: DesignPlanInputs;
}

export const SAMPLE_PRESETS: SamplePreset[] = [
  {
    id: 'commercial-compliant',
    name: '3-Storey Commercial Office (High-Compliance)',
    description: 'Modern sprinklered office building designed for international code alignment.',
    inputs: {
      projectName: 'Meridian Civic Office — Level 2',
      occupancy: 'commercial',
      sprinklered: true,
      ceilingHeightMm: 2850,
      corridorWidthMm: 1350,
      doorClearWidthMm: 860,
      stairRiserMm: 170,
      stairTreadMm: 290,
      stairWidthMm: 1200,
      rampSlopePct: 6.8,
      guardrailHeightMm: 1100,
      handrailHeightMm: 900,
      accessibleParkingWidthMm: 4800,
      exitTravelDistanceM: 34,
      windowToFloorPct: 14,
      minRoomAreaSqm: 12.5,
      frontSetbackM: 5.5,
    },
  },
  {
    id: 'residential-house',
    name: '2-Storey Residential House',
    description: 'Standard suburban family home with natural ventilation and single stair.',
    inputs: {
      projectName: 'Maple Residence — Ground & 2F',
      occupancy: 'residential',
      sprinklered: false,
      ceilingHeightMm: 2700,
      corridorWidthMm: 1100,
      doorClearWidthMm: 820,
      stairRiserMm: 185,
      stairTreadMm: 265,
      stairWidthMm: 1000,
      rampSlopePct: 8.0,
      guardrailHeightMm: 1000,
      handrailHeightMm: 900,
      accessibleParkingWidthMm: 3700,
      exitTravelDistanceM: 18,
      windowToFloorPct: 12,
      minRoomAreaSqm: 9.0,
      frontSetbackM: 6.0,
    },
  },
  {
    id: 'draft-with-violations',
    name: 'Draft Retail Fit-Out (With Code Violations)',
    description: 'Preliminary draft with tight corridor, steep ramp, narrow door, and long egress.',
    inputs: {
      projectName: 'Harbor Retail Unit B — Draft',
      occupancy: 'commercial',
      sprinklered: false,
      ceilingHeightMm: 2350,
      corridorWidthMm: 950,
      doorClearWidthMm: 750,
      stairRiserMm: 195,
      stairTreadMm: 245,
      stairWidthMm: 900,
      rampSlopePct: 10.0,
      guardrailHeightMm: 920,
      handrailHeightMm: 820,
      accessibleParkingWidthMm: 3200,
      exitTravelDistanceM: 52,
      windowToFloorPct: 6,
      minRoomAreaSqm: 5.5,
      frontSetbackM: 2.0,
    },
  },
];
