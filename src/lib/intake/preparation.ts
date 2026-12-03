import type { AnalysisFamily, Category } from './types';
export function preparationReminders(category: Category, families: AnalysisFamily[]) {
  const micro = families.includes('MICROBIOLOGICAL');
  const chem = families.some(f => f !== 'MICROBIOLOGICAL');
  const reminders: string[] = [];
  if (category === 'POTABLE_WATER' || category === 'WASTEWATER') {
    if (chem) reminders.push('Water for chemical testing: 1 L / 1000 mL.');
    if (micro) reminders.push('Water for microbiological testing: 500 mL in a sterile container. Samples must reach the laboratory within 6 hours of collection.');
    reminders.push('Label water samples with name, address, contact number, and collection date and time.');
  } else if (category === 'PLANT_EXTRACT') {
    if (chem) reminders.push('Plant extract for chemical testing: 100 mL.');
    if (micro) reminders.push('Plant extract for microbiological testing: 50 mL.');
  } else {
    if (chem) reminders.push('Food and Feeds for chemical testing: solid — 350 g; liquid — 500 mL.');
    if (micro) reminders.push('Food and Feeds for microbiological testing: solid — 350 g; liquid — 500 mL.');
  }
  if (chem && micro) reminders.push('Chemical and microbiological quantities are shown separately. Ask staff about the required containers; do not assume samples can share a container.');
  reminders.push('Staff assess sample acceptance and may advise resubmission if requirements are not met.');
  return reminders;
}
