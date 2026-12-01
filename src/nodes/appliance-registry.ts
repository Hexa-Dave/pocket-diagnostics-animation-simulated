export const APPLIANCE_TYPES = [
  'Dishwasher',
  'Refrigerator',
  'Washing machine',
  'Dryer',
  'Oven / range',
  'Other'
] as const;

export type ApplianceType = typeof APPLIANCE_TYPES[number];

export interface ApplianceRecord {
  id: string;
  name: string;
  type: ApplianceType;
  model: string;
  location: string;
  status: string;
  detail: string;
  badge: string;
}

export interface NewAppliance {
  name: string;
  type: ApplianceType;
  model: string;
  location: string;
}

const STORAGE_KEY = 'pocket-diagnostics.registered-appliances.v1';

const DEFAULT_APPLIANCES: readonly ApplianceRecord[] = [
  {
    id: 'demo-dishwasher',
    name: 'Demo Dishwasher',
    type: 'Dishwasher',
    model: 'DEMO-800',
    location: 'Kitchen',
    status: 'Demo profile',
    detail: 'Local demonstration profile',
    badge: 'DEMO'
  },
  {
    id: 'bosch-dishwasher',
    name: 'Bosch 800 Series Dishwasher',
    type: 'Dishwasher',
    model: 'SHX878WD5N/01',
    location: 'Kitchen Bay 1',
    status: 'Nominal',
    detail: 'Last routine check: eligible for preventive warranty extension',
    badge: 'READY'
  },
  {
    id: 'samsung-refrigerator',
    name: 'Samsung French Door Refrigerator',
    type: 'Refrigerator',
    model: 'RF28R7351SR',
    location: 'Kitchen Main',
    status: 'Nominal',
    detail: 'HA-FQIN filter installed 5 months ago · Status: normal (user logged)',
    badge: 'NOMINAL'
  },
  {
    id: 'bosch-washer',
    name: 'Bosch Series 6 Front-Load Washer',
    type: 'Washing machine',
    model: 'WAT28400UC',
    location: 'Laundry Room',
    status: 'Nominal',
    detail: 'Last inspection: normal operation · Drum balance verified manually',
    badge: 'READY'
  },
  {
    id: 'kitchenaid-range',
    name: 'KitchenAid Smart Induction Range',
    type: 'Oven / range',
    model: 'KIS5730PSS',
    location: 'Kitchen Island',
    status: 'Nominal',
    detail: 'Manual calibration: oven temperature verified with probe · Plan: standard',
    badge: 'READY'
  }
];

let registeredAppliances: ApplianceRecord[] | undefined;

export function getAppliances(): ApplianceRecord[] {
  if (!registeredAppliances) {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (!stored) {
      registeredAppliances = [];
    } else {
      let parsed: unknown;
      try {
        parsed = JSON.parse(stored);
      } catch {
        throw new Error('Saved appliance registrations could not be read. Clear the local demo data and try again.');
      }
      if (!Array.isArray(parsed) || !parsed.every(isApplianceRecord)) {
        throw new Error('Saved appliance registrations have an invalid format. Clear the local demo data and try again.');
      }
      registeredAppliances = parsed;
    }
  }
  return [...DEFAULT_APPLIANCES, ...registeredAppliances];
}

export function registerAppliance(details: NewAppliance): ApplianceRecord {
  if (!details.name.trim()) {
    throw new Error('Appliance name is required.');
  }
  if (!isApplianceType(details.type)) {
    throw new Error('Appliance type is not supported.');
  }
  const record: ApplianceRecord = {
    id: `registered-${crypto.randomUUID()}`,
    name: details.name.trim(),
    type: details.type,
    model: details.model.trim(),
    location: details.location.trim() || 'Location not provided',
    status: 'Registered',
    detail: 'Added to this local demo account.',
    badge: 'REGISTERED'
  };
  const next = [...getRegisteredAppliances(), record];
  localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  registeredAppliances = next;
  return record;
}

function getRegisteredAppliances(): ApplianceRecord[] {
  getAppliances();
  return registeredAppliances ?? [];
}

function isApplianceRecord(value: unknown): value is ApplianceRecord {
  if (typeof value !== 'object' || value === null) {
    return false;
  }
  const record = value as Record<string, unknown>;
  return typeof record.id === 'string'
    && typeof record.name === 'string'
    && isApplianceType(record.type)
    && typeof record.model === 'string'
    && typeof record.location === 'string'
    && typeof record.status === 'string'
    && typeof record.detail === 'string'
    && typeof record.badge === 'string';
}

export function isApplianceType(value: unknown): value is ApplianceType {
  return APPLIANCE_TYPES.some((type) => type === value);
}
