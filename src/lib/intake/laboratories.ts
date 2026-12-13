import type { AnalysisService, Category } from './types';
export type LaboratoryChoice = '' | 'CHEMICAL' | 'MICROBIOLOGY' | 'BOTH';
export function serviceLaboratory(service: AnalysisService) {
  return service.family === 'MICROBIOLOGICAL' ? 'MICROBIOLOGY' : 'CHEMICAL';
}
export function availableAnalyses(services: AnalysisService[], category: Category, laboratory: LaboratoryChoice) {
  return services.filter(s=>s.categories.includes(category)&&laboratory!==''&&(laboratory==='BOTH'||serviceLaboratory(s)===laboratory));
}
