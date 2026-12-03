export const laboratory = {
  name: 'Regional Standards and Testing Laboratory',
  organization: 'DOST Region II',
  counter: 'Counter',
  timeZone: 'Asia/Manila',
  checkInEnabled: false,
} as const;
export const sampleCategories = [
  { code: 'POTABLE_WATER', label: 'Potable Water', prefix: 'W' },
  { code: 'WASTEWATER', label: 'Wastewater', prefix: 'W' },
  { code: 'RAW_FOOD', label: 'Raw Food', prefix: 'F' },
  { code: 'PROCESSED_FOOD', label: 'Processed Food', prefix: 'F' },
  { code: 'FEEDS', label: 'Feeds', prefix: 'F' },
  { code: 'PLANT_EXTRACT', label: 'Plant Extract', prefix: 'P' },
] as const;
