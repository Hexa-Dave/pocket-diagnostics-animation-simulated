import { SYMPTOMS } from './symptom-workflows';

export interface DemoScanCase {
  title: string;
  confidence: number;
  diySuccessRate: number;
  estimatedMinutes: number;
  safeSteps: readonly string[];
}

type SymptomCode = typeof SYMPTOMS[number]['code'];

const DEMO_SCAN_CASES: Partial<Record<SymptomCode, DemoScanCase>> = {
  B: {
    title: 'Noise from load or loose items · common pattern',
    confidence: 89,
    diySuccessRate: 75,
    estimatedMinutes: 10,
    safeSteps: [
      'Pause the cycle and wait until the appliance has stopped.',
      'Check load arrangement and visible loose items using the appliance manual.',
      'If grinding, burning smells, or unusual noise persists, stop and contact a technician.'
    ]
  },
  F: {
    title: 'Drain not clearing · common pattern',
    confidence: 98,
    diySuccessRate: 85,
    estimatedMinutes: 15,
    safeSteps: [
      'Stop the cycle and wait until the appliance is cool and stationary.',
      'Follow the manual’s user-accessible filter-cleaning instructions; do not reach into the pump or remove covers.',
      'If water remains or the filter is not user-accessible, stop and contact a technician.'
    ]
  },
  G: {
    title: 'Vibration from load or position · common pattern',
    confidence: 91,
    diySuccessRate: 80,
    estimatedMinutes: 10,
    safeSteps: [
      'Pause the cycle and wait until the appliance has stopped.',
      'Check for an uneven load or visible items touching the door or cabinet.',
      'If vibration continues, stop using the appliance and contact a technician.'
    ]
  },
  H: {
    title: 'Displayed error code · manual lookup',
    confidence: 94,
    diySuccessRate: 82,
    estimatedMinutes: 10,
    safeSteps: [
      'Record the displayed error code without opening the appliance.',
      'Look up the code in the appliance manual and follow only its user-approved checks.',
      'If the code indicates an internal fault or returns after approved checks, stop and contact a technician.'
    ]
  },
  I: {
    title: 'Door obstruction or seal check · common pattern',
    confidence: 88,
    diySuccessRate: 78,
    estimatedMinutes: 10,
    safeSteps: [
      'Check for visible items preventing the door from closing.',
      'Clean only accessible seal surfaces using the method in the appliance manual.',
      'If the seal is damaged or leaking continues, do not disassemble it; contact a technician.'
    ]
  }
};

export function findDemoScanCase(symptomCode: string): DemoScanCase | undefined {
  const symptom = SYMPTOMS.find((item) => item.code === symptomCode);
  return symptom ? DEMO_SCAN_CASES[symptom.code] : undefined;
}
