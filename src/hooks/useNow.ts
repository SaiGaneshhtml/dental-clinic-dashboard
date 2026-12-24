import { useMemo, useSyncExternalStore } from 'react';
import { deskDay, isNight, minutesOf, dayKey } from '../clinic/time';

const readMinute = () => Math.floor(Date.now() / 60000);
function subscribe(tell: () => void) {
  // One light timer per reader. The snapshot is a whole minute, so React redraws once a minute and not more.
  const id = setInterval(tell, 5000);
  document.addEventListener('visibilitychange', tell);
  return () => { clearInterval(id); document.removeEventListener('visibilitychange', tell); };
}

/** The real time of the visitor, by the minute. */
export function useNow() {
  const m = useSyncExternalStore(subscribe, readMinute);
  return useMemo(() => {
    const date = new Date(m * 60000);
    return { date, today: dayKey(date), minute: minutesOf(date), night: isNight(date), desk: deskDay(date) };
  }, [m]);
}
