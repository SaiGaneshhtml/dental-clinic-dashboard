import type { Chair, TreatmentId } from './types';

export const TREATMENTS: Record<TreatmentId, { name: string; mins: number; price: number; plain: string }> = {
  checkup: { name: 'Check-up', mins: 30, price: 500, plain: 'We look at every tooth and tell you what we see.' },
  cleaning: { name: 'Cleaning', mins: 30, price: 1200, plain: 'We remove the hard layer that a brush cannot.' },
  filling: { name: 'Filling', mins: 40, price: 1800, plain: 'We clean out the soft part and close the hole.' },
  rootcanal: { name: 'Root canal', mins: 60, price: 6500, plain: 'We clean the inside of the tooth so you can keep it.' },
  crown: { name: 'Crown', mins: 50, price: 7000, plain: 'We put a strong cap over a weak tooth.' },
  extraction: { name: 'Extraction', mins: 40, price: 1500, plain: 'We take out a tooth that cannot be saved.' },
  braces: { name: 'Braces check', mins: 30, price: 800, plain: 'We tighten the wire and check how the teeth moved.' },
  whitening: { name: 'Whitening', mins: 60, price: 6000, plain: 'We lighten the colour of your teeth.' },
};
export const TREATMENT_IDS = Object.keys(TREATMENTS) as TreatmentId[];

export const CHAIRS: Record<Chair, { dentist: string; short: string; does: TreatmentId[]; lunch: [number, number] }> = {
  1: { dentist: 'Dr. Meera Nair', short: 'Dr. Meera', does: ['checkup', 'cleaning', 'filling', 'rootcanal', 'crown', 'whitening'], lunch: [13 * 60, 14 * 60] },
  2: { dentist: 'Dr. Arjun Rao', short: 'Dr. Arjun', does: ['checkup', 'cleaning', 'filling', 'extraction', 'braces'], lunch: [14 * 60, 15 * 60] },
};
export const CHAIR_IDS: Chair[] = [1, 2];
export const rupees = (n: number) => '₹' + n.toLocaleString('en-IN');

/** World dental numbering, left to right as you face the patient. */
export const UPPER = [18, 17, 16, 15, 14, 13, 12, 11, 21, 22, 23, 24, 25, 26, 27, 28];
export const LOWER = [48, 47, 46, 45, 44, 43, 42, 41, 31, 32, 33, 34, 35, 36, 37, 38];
export type ToothKind = 'incisor' | 'canine' | 'premolar' | 'molar';
export const kindOf = (tooth: number): ToothKind => {
  const n = tooth % 10;
  return n <= 2 ? 'incisor' : n === 3 ? 'canine' : n <= 5 ? 'premolar' : 'molar';
};
export function toothName(tooth: number) {
  const n = tooth % 10, q = Math.floor(tooth / 10);
  const names = ['', 'front tooth', 'second front tooth', 'corner tooth', 'first small back tooth', 'second small back tooth', 'first big back tooth', 'second big back tooth', 'wisdom tooth'];
  return `${q <= 2 ? 'Upper' : 'Lower'} ${q === 1 || q === 4 ? 'right' : 'left'} ${names[n]}`;
}
