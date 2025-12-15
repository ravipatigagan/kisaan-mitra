// Domain knowledge base for crops in AP/Telangana
export interface CropRule {
  stage: string;
  minTemp?: number;
  maxTemp?: number;
  maxHumidity?: number;
  criticalPests: string[];
  fertilizer: string;
  advice: string;
}

export const AGRONOMY_RULES: Record<string, Record<string, CropRule>> = {
  'paddy': {
    'seedling': {
      stage: 'Seedling',
      advice: 'Maintain 2-3cm water level. Apply basal dose of NPK.',
      fertilizer: 'DAP 50kg/acre',
      criticalPests: ['Thrips', 'Stem Borer']
    },
    'tillering': {
      stage: 'Tillering',
      advice: 'Critical water stage. Keep fields flooded. Top dress Urea.',
      fertilizer: 'Urea 30kg/acre + Zinc',
      criticalPests: ['Stem Borer', 'Leaf Folder']
    },
    'panicle': {
      stage: 'Panicle Initiation',
      advice: 'Do not stress for water. Monitor for Blast disease if humidity > 90%.',
      fertilizer: 'Potash 20kg/acre',
      criticalPests: ['BPH', 'Blast']
    }
  },
  'chilli': {
    'vegetative': {
      stage: 'Vegetative',
      advice: 'Ensure good drainage. Drench with Copper Oxychloride if raining.',
      fertilizer: '19:19:19 Soluble',
      criticalPests: ['Sucking Pests', 'Mites']
    },
    'flowering': {
      stage: 'Flowering',
      advice: 'Avoid water stress but do not waterlog. Spray Planofix for flower retention.',
      fertilizer: '13:0:45',
      criticalPests: ['Thrips', 'Pod Borer']
    }
  },
  'cotton': {
    'vegetative': {
      stage: 'Vegetative',
      advice: 'Gap filling within 10 days. Weed control is crucial.',
      fertilizer: 'DAP',
      criticalPests: ['Jassids']
    },
    'boll_formation': {
      stage: 'Boll Formation',
      advice: 'Monitor for Pink Bollworm. Install pheromone traps.',
      fertilizer: 'Magnesium Sulphate',
      criticalPests: ['Pink Bollworm', 'Aphids']
    }
  }
};

export function getAgronomyContext(crop: string, stage: string): string {
  const cropKey = crop.toLowerCase();
  // Simple fuzzy match for stage
  let stageKey = 'vegetative'; // default
  if (stage.toLowerCase().includes('seed')) stageKey = 'seedling';
  if (stage.toLowerCase().includes('tiller')) stageKey = 'tillering';
  if (stage.toLowerCase().includes('flower')) stageKey = 'flowering';
  if (stage.toLowerCase().includes('panicle')) stageKey = 'panicle';
  if (stage.toLowerCase().includes('boll')) stageKey = 'boll_formation';

  const rule = AGRONOMY_RULES[cropKey]?.[stageKey];
  
  if (!rule) return `General advice for ${crop} at ${stage}.`;

  return `
    AGRONOMY RULES (Strict Compliance Required):
    - Crop: ${crop} (${rule.stage})
    - Critical Action: ${rule.advice}
    - Recommended Fertilizer: ${rule.fertilizer}
    - Pests to Watch: ${rule.criticalPests.join(', ')}
  `;
}