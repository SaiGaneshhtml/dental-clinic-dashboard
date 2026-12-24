import { useSyncExternalStore } from 'react';
import { clinic } from '../clinic/store';
import type { ClinicState } from '../clinic/types';

/**
 * Reads one part of the clinic and redraws only when that part changes.
 * The selector must return something that already exists in the state. Work out new lists with useMemo instead.
 */
export function useClinic<T>(select: (s: ClinicState) => T): T {
  return useSyncExternalStore(clinic.subscribe, () => select(clinic.get()));
}
export const useHistory = () => ({
  canUndo: useSyncExternalStore(clinic.subscribe, clinic.canUndo),
  canRedo: useSyncExternalStore(clinic.subscribe, clinic.canRedo),
});
