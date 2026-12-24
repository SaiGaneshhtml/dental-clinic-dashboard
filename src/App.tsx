import { lazy, useEffect } from 'react';
import { Link, Route, Routes } from 'react-router-dom';
import { Guard, Shell } from './components/Shell';
import { useNow } from './hooks/useNow';
import Door from './pages/Door';

// Each page is its own file, so the first screen stays small.
const Today = lazy(() => import('./pages/Today'));
const Schedule = lazy(() => import('./pages/Schedule'));
const Patients = lazy(() => import('./pages/Patients'));
const PatientPage = lazy(() => import('./pages/PatientPage'));
const Waiting = lazy(() => import('./pages/Waiting'));
const Numbers = lazy(() => import('./pages/Numbers'));
const MySmile = lazy(() => import('./pages/MySmile'));

export default function App() {
  const { night } = useNow();
  useEffect(() => { document.documentElement.classList.toggle('night', night); }, [night]);
  return (
    <Routes>
      <Route path="/" element={<Door />} />
      <Route element={<Guard roles={['desk', 'dentist']}><Shell /></Guard>}>
        <Route path="/today" element={<Today />} />
        <Route path="/schedule" element={<Schedule />} />
        <Route path="/patients" element={<Patients />} />
        <Route path="/patients/:id" element={<PatientPage />} />
        <Route path="/waiting" element={<Waiting />} />
        <Route path="/numbers" element={<Numbers />} />
      </Route>
      <Route element={<Guard roles={['patient']}><Shell /></Guard>}><Route path="/me" element={<MySmile />} /></Route>
      <Route path="*" element={<div className="grid min-h-dvh place-content-center gap-4 bg-page p-6 text-center"><h1 className="text-4xl">There is no page here</h1><Link to="/" className="btn-key">Go to the start</Link></div>} />
    </Routes>
  );
}
