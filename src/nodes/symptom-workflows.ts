import type { NodeId } from '../integration/animation-events';

export const SYMPTOMS = [
  { code: 'A', label: 'Not turning on', category: 'warranty', departments: ['A', 'B', 'C', 'D', 'E', 'H', 'J', 'K'] },
  { code: 'B', label: 'Making loud noise', category: 'diy', departments: ['A', 'B', 'C', 'D', 'E', 'H', 'I', 'J', 'K'] },
  { code: 'C', label: 'Not heating', category: 'warranty', departments: ['A', 'B', 'C', 'D', 'E', 'H', 'I', 'J', 'K'] },
  { code: 'D', label: 'Not cooling', category: 'warranty', departments: ['A', 'B', 'C', 'D', 'E', 'H', 'I', 'J', 'K'] },
  { code: 'E', label: 'Leaking water', category: 'warranty', departments: ['A', 'B', 'C', 'D', 'E', 'H', 'I', 'J', 'K'] },
  { code: 'F', label: 'Not draining', category: 'diy', departments: ['A', 'B', 'C', 'D', 'E', 'H', 'I', 'J', 'K'] },
  { code: 'G', label: 'Vibrating excessively', category: 'diy', departments: ['A', 'B', 'C', 'D', 'E', 'H', 'I', 'J', 'K'] },
  { code: 'H', label: 'Error code on display', category: 'diy', departments: ['A', 'B', 'C', 'D', 'E', 'H', 'I', 'J', 'K'] },
  { code: 'I', label: 'Door not sealing', category: 'diy', departments: ['A', 'B', 'C', 'D', 'E', 'H', 'I', 'J', 'K'] },
  { code: 'J', label: 'Burning smell', category: 'warranty', departments: ['A', 'B', 'C', 'D', 'E', 'H', 'J', 'K'] },
  { code: 'K', label: 'Tripping breaker', category: 'warranty', departments: ['A', 'B', 'C', 'D', 'E', 'H', 'J', 'K'] },
  { code: 'L', label: 'Not spinning', category: 'warranty', departments: ['A', 'B', 'C', 'D', 'E', 'H', 'I', 'J', 'K'] }
] as const satisfies readonly {
  code: string;
  label: string;
  category: 'diy' | 'warranty';
  departments: readonly NodeId[];
}[];

const DEPARTMENT_ORDER: NodeId[] = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J', 'K'];

export interface CustomerInput {
  appliance: boolean;
  model: boolean;
  age: boolean;
  insuranceWarranty: boolean;
  symptoms: string[];
  applianceDescription?: string;
  modelDescription?: string;
  ageDescription?: string;
  scanDescription?: string;
  evidenceDescription?: string[];
}

export function resolveSymptomWorkflow(input: CustomerInput): {
  symptoms: typeof SYMPTOMS[number][];
  departments: NodeId[];
} {
  const selectedSymptoms = SYMPTOMS.filter((symptom) => input.symptoms.includes(symptom.code));
  const selectedDepartments = new Set<NodeId>();

  for (const symptom of selectedSymptoms) {
    for (const department of symptom.departments) {
      selectedDepartments.add(department);
    }
  }

  if (input.insuranceWarranty) {
    selectedDepartments.add('F');
    selectedDepartments.add('G');
  }

  return {
    symptoms: selectedSymptoms,
    departments: DEPARTMENT_ORDER.filter((department) => selectedDepartments.has(department))
  };
}
