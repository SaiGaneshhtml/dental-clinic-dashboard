export type Chair = 1 | 2;
export type TreatmentId = 'checkup' | 'cleaning' | 'filling' | 'rootcanal' | 'crown' | 'extraction' | 'braces' | 'whitening';
export type VisitStatus = 'booked' | 'confirmed' | 'cancelled' | 'missed';
export type Phase = 'done' | 'now' | 'next' | 'cancelled' | 'missed';

/** Days are 'YYYY-MM-DD' and times are minutes after midnight, so nothing here depends on a time zone. */
export interface Visit {
  id: string;
  patientId: string;
  day: string;
  chair: Chair;
  start: number;
  mins: number;
  treatment: TreatmentId;
  status: VisitStatus;
  /** Set when this visit took the place of a cancelled one. */
  filled?: boolean;
  /** Real time of the cancellation, so the tooth can fall out once. */
  cancelledAt?: number;
}

export type ToothState = 'healthy' | 'decay' | 'filled' | 'crown' | 'rootcanal' | 'missing';
export type Surface = 'biting' | 'front' | 'back' | 'left' | 'right';
export interface Finding { state: ToothState; surfaces: Surface[] }
export interface PlanItem { id: string; tooth: number | null; treatment: TreatmentId }

export interface Patient {
  id: string;
  name: string;
  born: string;
  phone: string;
  health: string;
  teeth: Record<number, Finding>;
  plan: PlanItem[];
}

export interface WaitEntry {
  id: string;
  patientId: string;
  treatment: TreatmentId;
  pain: boolean;
  /** Days on the list. */
  waited: number;
  /** When this person can come, in minutes after midnight. */
  from: number;
  to: number;
  /** Minutes they need to reach the clinic. */
  travel: number;
  /** A later visit that is given up when an earlier one is found. */
  replaces?: string;
}

export interface Gap { day: string; chair: Chair; start: number; mins: number }

export interface ClinicState {
  /** The day the sample clinic was made for. A new day gets a new sample. */
  seededFor: string;
  /** True once the sample cancellation of the day has happened. */
  surprised: boolean;
  patients: Patient[];
  visits: Visit[];
  waiting: WaitEntry[];
}
