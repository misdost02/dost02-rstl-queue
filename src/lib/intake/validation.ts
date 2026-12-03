import { sampleCategories } from '@/lib/config';
import type { AnalysisService, IntakeInput } from './types';
export function normalizePhone(phone: string) {
  const compact = phone.replace(/[\s()-]/g, '');
  return /^09\d{9}$/.test(compact) ? `+63${compact.slice(1)}` : compact;
}
export function validateIntake(input: IntakeInput, services: AnalysisService[]): string | null {
  if (!input.clientName.trim() || input.clientName.trim().length > 150) return 'Enter your name (up to 150 characters).';
  if (input.companyName.length > 200) return 'Organization name must be 200 characters or fewer.';
  if (!/^\+?[0-9]{6,31}$/.test(normalizePhone(input.phone))) return 'Enter a valid contact number, including area or country code where needed.';
  if (!sampleCategories.some(c => c.code === input.category)) return 'Choose an accepted sample category.';
  if (!Number.isSafeInteger(input.sampleCount) || input.sampleCount < 1 || input.sampleCount > 2147483647) return 'Enter a whole number of samples of at least 1.';
  if (!input.serviceIds.length || input.serviceIds.length > 50 || new Set(input.serviceIds).size !== input.serviceIds.length) return 'Select one or more distinct analyses.';
  if (input.serviceIds.some(id => !services.some(s => s.id === id && s.categories.includes(input.category)))) return 'An analysis is not available for the selected category. Review your selections.';
  return null;
}
