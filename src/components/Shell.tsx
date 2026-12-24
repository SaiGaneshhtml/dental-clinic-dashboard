import { Component, Suspense, useState, type ReactNode } from 'react';
import { NavLink, Navigate, Outlet, useLocation } from 'react-router-dom';
import { clinic } from '../clinic/store';
import { useHotkey } from '../hooks/useHotkey';
import { useSession, type Role } from '../hooks/useSession';
import { useToast } from '../hooks/useToast';
import { Finder } from './Finder';

export const Logo = () => <span className="flex items-center gap-2 font-fat text-2xl"><img src={`${import.meta.env.BASE_URL}favicon.svg`} alt="" className="h-9 w-9 rounded-xl ring-2 ring-ink/15" />Gapless</span>;

class Catch extends Component<{ children: ReactNode }, { broken: boolean }> {
  state = { broken: false };
  static getDerivedStateFromError() { return { broken: true }; }
  render() {
    if (!this.state.broken) return this.props.children;
    return <div className="sheet-area space-y-3"><h1 className="text-3xl">This page stopped working</h1><p>Your changes are saved. Reload the page, or start the sample clinic again.</p><button className="btn-key" onClick={() => { clinic.reset(new Date()); location.reload(); }}>Start again</button></div>;
  }
}

/** Sends people to a page they may open. This is for the demo only: a real clinic must check on a server too. */
export function Guard({ roles, children }: { roles: Role[]; children: ReactNode }) {
  const { session } = useSession();
  if (!session) return <Navigate to="/" replace />;
  return roles.includes(session.role) ? children : <Navigate to={session.role === 'patient' ? '/me' : '/today'} replace />;
}

const LINKS = [['/today', 'Today'], ['/schedule', 'Schedule'], ['/patients', 'Patients'], ['/waiting', 'Waiting list'], ['/numbers', 'Numbers']];
const WHO: Record<Role, string> = { desk: 'Front desk', dentist: 'Dentist', patient: 'Patient' };

export function Shell() {
  const { session, leave } = useSession(), say = useToast(), { pathname } = useLocation(), [finding, setFinding] = useState(false), staff = session?.role !== 'patient';
  useHotkey((e) => staff && (e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k', () => setFinding(true));
  useHotkey((e) => staff && (e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && !(e.target instanceof HTMLInputElement), () => { if (clinic.canUndo()) { clinic.undo(); say('Last change undone'); } });
  return (
    <div className="min-h-dvh bg-page">
      <header className="mx-auto flex max-w-[1500px] flex-wrap items-center gap-x-5 px-4 pt-2 sm:px-8">
        <Logo />
        {staff && (
          <nav aria-label="Main" className="order-last -mx-4 flex w-[calc(100%+2rem)] overflow-x-auto px-3 lg:order-none lg:m-0 lg:w-auto lg:p-0">
            {LINKS.map(([to, name]) => <NavLink key={to} to={to} className={({ isActive }) => `flex min-h-11 items-center whitespace-nowrap rounded-full px-3.5 font-semibold ${isActive ? 'bg-key text-onkey' : 'hover:bg-ink/10'}`}>{name}</NavLink>)}
          </nav>
        )}
        <div className="ml-auto flex items-center gap-1">
          {staff && <button onClick={() => setFinding(true)} className="min-h-11 rounded-full px-3 font-semibold hover:bg-ink/10">Find<kbd className="ml-2 hidden rounded-md border-2 border-ink/30 px-1.5 font-sans text-xs xl:inline">Ctrl K</kbd></button>}
          <button onClick={leave} className="min-h-11 rounded-full px-3 font-semibold hover:bg-ink/10"><span className="hidden sm:inline">{session && WHO[session.role]}: </span><span className="underline decoration-2 underline-offset-4">switch</span></button>
        </div>
      </header>
      <main><Catch key={pathname}><Suspense fallback={<p className="p-10 text-center font-semibold">Opening…</p>}><Outlet /></Suspense></Catch></main>
      {finding && <Finder onClose={() => setFinding(false)} />}
    </div>
  );
}
