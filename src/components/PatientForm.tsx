import { useActionState } from 'react';
import { clinic } from '../clinic/store';
import { newId } from '../clinic/id';
import type { Patient } from '../clinic/types';
import { useToast } from '../hooks/useToast';
import { Sheet } from './Sheet';

interface FormState { values: Record<string, string>; errors: Record<string, string> }

export function PatientForm({ patient, onClose }: { patient?: Patient; onClose: () => void }) {
  const say = useToast();
  const [state, submit] = useActionState<FormState, FormData>((_, data) => {
    const values = Object.fromEntries(['name', 'born', 'phone', 'health'].map((k) => [k, String(data.get(k) ?? '').trim()]));
    const errors: Record<string, string> = {};
    if (values.name.length < 2) errors.name = 'Write the full name.';
    if (!values.born || values.born > new Date().toISOString().slice(0, 10)) errors.born = 'Choose a date in the past.';
    if (values.phone.replace(/\D/g, '').length < 10) errors.phone = 'A phone number has at least 10 digits.';
    if (Object.keys(errors).length) return { values, errors };
    clinic.dispatch({ type: 'savePatient', patient: { id: patient?.id ?? newId('n'), teeth: {}, plan: [], ...patient, name: values.name, born: values.born, phone: values.phone, health: values.health || 'Nothing to note' } });
    say(patient ? 'Patient saved' : `${values.name} added`, true); onClose();
    return { values, errors: {} };
  }, { values: { name: patient?.name ?? '', born: patient?.born ?? '', phone: patient?.phone ?? '', health: patient?.health ?? '' }, errors: {} });
  const field = (name: string, label: string, type = 'text') => (
    <label className="block font-semibold">{label}
      <input name={name} type={type} defaultValue={state.values[name]} aria-invalid={!!state.errors[name]} aria-describedby={state.errors[name] ? `${name}-e` : undefined} className="field" />
      {state.errors[name] && <span id={`${name}-e`} className="mt-1 block text-sm text-alarm">{state.errors[name]}</span>}
    </label>
  );
  return (
    <Sheet title={patient ? 'Edit patient' : 'Add a patient'} onClose={onClose}>
      <form action={submit} noValidate className="space-y-4">
        {field('name', 'Full name')}{field('born', 'Date of birth', 'date')}{field('phone', 'Phone', 'tel')}{field('health', 'Health notes (allergies, medicines)')}
        <button className="btn-key w-full">{patient ? 'Save patient' : 'Add patient'}</button>
      </form>
    </Sheet>
  );
}
