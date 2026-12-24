import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import App from '../App';
import { isOn } from '../clinic/rules';
import { clinic } from '../clinic/store';
import { addDays, dayKey } from '../clinic/time';
import { SessionProvider, type Role } from '../hooks/useSession';
import { ToastProvider } from '../hooks/useToast';

const NOON = new Date(2026, 11, 24, 11, 40);
beforeAll(() => {
  // jsdom has no dialog yet
  HTMLDialogElement.prototype.showModal = function () { this.setAttribute('open', ''); };
  HTMLDialogElement.prototype.close = function () { this.removeAttribute('open'); };
});
beforeEach(() => { vi.useFakeTimers({ now: NOON, shouldAdvanceTime: true }); sessionStorage.clear(); act(() => clinic.reset(NOON)); return () => vi.useRealTimers(); });

function open(path: string, role?: Role) {
  if (role) sessionStorage.setItem('gapless.session', JSON.stringify({ role, patientId: 'p1' }));
  render(<MemoryRouter initialEntries={[path]}><SessionProvider><ToastProvider><App /></ToastProvider></SessionProvider></MemoryRouter>);
  return userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
}

describe('front desk', () => {
  it('loses a visit, finds a person and fills the gap', async () => {
    const user = open('/today', 'desk');
    expect(await screen.findByRole('heading', { name: 'Today is full' })).toBeInTheDocument();
    act(() => { vi.advanceTimersByTime(2500); });
    expect(await screen.findByRole('heading', { name: /is empty$/ })).toBeInTheDocument();
    const before = clinic.get().waiting.length;
    await user.click((await screen.findAllByRole('button', { name: /^Invite/ }))[0]);
    act(() => { vi.advanceTimersByTime(1500); });
    expect(await screen.findByRole('heading', { name: 'Today is full' })).toBeInTheDocument();
    expect(clinic.get().waiting).toHaveLength(before - 1);
    await user.click(screen.getByRole('button', { name: 'Undo' }));
    expect(screen.getByRole('heading', { name: /is empty$/ })).toBeInTheDocument();
  });
  it('moves a visit with the arrow keys, and undoes it', async () => {
    open('/schedule', 'desk');
    await screen.findByRole('heading', { name: /^Today/ });
    const day = addDays(dayKey(NOON), 0), v = clinic.get().visits.filter((x) => x.day === day && x.chair === 2 && isOn(x)).sort((a, b) => b.start - a.start)[0];
    act(() => { clinic.dispatch({ type: 'cancel', id: v.id, at: 1 }); });
    const w = clinic.get().visits.filter((x) => x.day === day && x.chair === 2 && isOn(x)).sort((a, b) => b.start - a.start)[0], name = clinic.get().patients.find((p) => p.id === w.patientId)!.name;
    const tooth = screen.getAllByRole('button', { name: new RegExp(`^${name}`) })[0];
    fireEvent.keyDown(tooth, { key: 'ArrowRight' });
    expect(clinic.get().visits.find((x) => x.id === w.id)!.start).toBe(w.start + 10);
    fireEvent.click(screen.getAllByRole('button', { name: 'Undo' })[0]);
    expect(clinic.get().visits.find((x) => x.id === w.id)!.start).toBe(w.start);
  });
  it('says what is wrong in the patient form and keeps what was typed', async () => {
    const user = open('/patients', 'desk');
    await user.click(await screen.findByRole('button', { name: 'Add patient' }));
    const form = screen.getByRole('dialog');
    await user.type(within(form).getByLabelText('Full name'), 'Asha Kumari');
    await user.click(within(form).getByRole('button', { name: 'Add patient' }));
    expect(await within(form).findByText('A phone number has at least 10 digits.')).toBeInTheDocument();
    expect(within(form).getByLabelText('Full name')).toHaveValue('Asha Kumari');
  });
  it('finds a patient with Ctrl+K', async () => {
    const user = open('/numbers', 'desk');
    await screen.findByRole('heading', { name: 'Last 28 days' });
    await user.keyboard('{Control>}k{/Control}');
    await user.type(screen.getByRole('combobox'), 'kavya');
    await waitFor(() => expect(screen.getByRole('option', { name: /Kavya Reddy/ })).toBeInTheDocument());
    await user.keyboard('{Enter}');
    expect(await screen.findByRole('heading', { name: 'Kavya Reddy' })).toBeInTheDocument();
  });
  it('cannot change the tooth chart', async () => {
    open('/patients/p1', 'desk');
    await screen.findByRole('heading', { name: 'Kavya Reddy' });
    expect(screen.queryByRole('radiogroup')).not.toBeInTheDocument();
  });
});

describe('dentist', () => {
  it('marks decay and gets a suggested treatment', async () => {
    const user = open('/patients/p1', 'dentist');
    await user.click(await screen.findByRole('button', { name: /^Tooth 24/ }));
    await user.click(screen.getByRole('checkbox', { name: 'Biting side' }));
    expect(screen.getByRole('button', { name: /^Tooth 24.*decay/ })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Add to plan' }));
    expect(clinic.get().patients[0].plan.at(-1)).toMatchObject({ tooth: 24, treatment: 'filling' });
  });
});

describe('patient', () => {
  it('is kept out of the staff pages', async () => { open('/patients', 'patient'); expect(await screen.findByRole('heading', { name: 'Hi Kavya' })).toBeInTheDocument(); });
  it('can cancel, and the chair becomes free', async () => {
    const user = open('/me', 'patient');
    await user.click(await screen.findByRole('button', { name: 'I cannot come' }));
    await user.click(screen.getByRole('button', { name: 'Cancel my visit' }));
    expect(clinic.get().visits.some((v) => v.patientId === 'p1' && v.status === 'cancelled' && v.cancelledAt)).toBe(true);
  });
  it('sees the start page without a role', () => { open('/today'); expect(screen.getByRole('heading', { name: /No empty chairs/ })).toBeInTheDocument(); });
});
