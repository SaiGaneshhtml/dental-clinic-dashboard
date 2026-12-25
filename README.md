# Gapless: a dental clinic planner with no empty chairs

When a patient cancels, a dentist's chair stands empty and the front desk has minutes to find someone who can really come. Gapless shows the day as a smile. Every visit is a tooth, a cancellation knocks one out, and the app finds who fits the gap.

<a href="https://dental-dashboard-app.netlify.app"><img src="docs/open-demo.svg" alt="Open live demo" height="52"></a>

**Live demo: [dental-dashboard-app.netlify.app](https://dental-dashboard-app.netlify.app)** (no sign-up, invented patients)

![A visit was cancelled: a gap in the smile, and three people who can take it](docs/screenshots/gap.png)

| Filled: the smile is whole again | Drag visits, and the rules answer |
|---|---|
| ![Full day](docs/screenshots/full.png) | ![Schedule with two chairs](docs/screenshots/schedule.png) |
| **The dentist marks teeth and plans treatment** | **The patient sees the same teeth in plain words** |
| ![Tooth chart](docs/screenshots/tooth-chart.png) | ![Patient page](docs/screenshots/patient.png) |
| **What empty chairs cost** | **After 6 pm it is night, and the desk plans tomorrow** |
| ![Charts of the last 28 days](docs/screenshots/numbers.png) | ![Night colours](docs/screenshots/night.png) |

## Try this in one minute

1. Open the demo and choose **Run the front desk**. After two seconds someone cancels.
2. Invite the best fit. The gap closes, and **Undo** brings it back.
3. Open the demo in a second tab as **a patient** and press *I cannot come*. The first tab shows the new gap at once.

## What it does

| Front desk | Dentist | Patient |
|---|---|---|
| Sees the day, the gaps and who can fill them | Marks decay on any of the 5 sides of 32 teeth | Confirms or cancels a visit |
| Moves visits by mouse or arrow keys, with undo and redo | Gets a usual treatment as a starting point | Asks for an earlier time |
| Books, edits patients, keeps the waiting list | Builds a treatment plan with prices | Sees their teeth, plan and costs |

## How a gap is filled

[`src/clinic/match.ts`](src/clinic/match.ts) works in two steps.

1. **Can they come?** The treatment must fit the free time, this dentist must do it, and the person must be free and near enough to arrive. Everyone left out gets a reason, such as "Needs 60 minutes, only 40 are free".
2. **Who goes first?** Pain adds the most, then days waited, then how well the visit fills the gap. The price is never part of the score.

## React in this project

| Where | What it shows |
|---|---|
| [`clinic/store.ts`](src/clinic/store.ts) and [`useClinic`](src/hooks/useClinic.ts) | A small store read with `useSyncExternalStore`. A part of the page redraws only when its data changes. Undo keeps the old state object, and a `storage` event updates other tabs |
| [`clinic/reducer.ts`](src/clinic/reducer.ts) | Every change is a pure function. One that breaks a rule returns the same state |
| [`useDragVisit`](src/hooks/useDragVisit.ts) | Dragging with pointer events, no library. It asks the same rules as booking does |
| [`useNow`](src/hooks/useNow.ts) | The real clock. It redraws once a minute |
| [`useFiles`](src/hooks/useFiles.ts) | X-rays in IndexedDB, with a guard against a late answer for the previous patient |
| [`useHotkey`](src/hooks/useHotkey.ts) | `useEffectEvent`: one listener that always calls the newest handler |
| [`GapHelper`](src/components/GapHelper.tsx) | An async `useTransition`. The chair is checked again after the answer, in case someone else took it |
| [`PatientForm`](src/components/PatientForm.tsx) | `useActionState`: errors beside the fields, typed text kept |
| [`Finder`](src/components/Finder.tsx) | `useDeferredValue`, so typing in search never waits for the list |
| [`Eyes`](src/components/Eyes.tsx) | Refs and animation frames, so moving the mouse never redraws React |
| [`App`](src/App.tsx) | Pages load when needed with `lazy` and `Suspense`. An error on one page does not close the app |

## Choices, and why

- **My own small store, not Redux.** There is one shared state with 12 kinds of change. The store is about 60 lines and gives undo and tab sync. With a server and more developers I would choose Redux Toolkit or TanStack Query.
- **Minutes after midnight, not Date objects.** A visit at 2 pm stays at 2 pm in every time zone, and comparing two visits is simple arithmetic.
- **Colours as CSS variables in Tailwind.** Day and night change in one place.
- **SVG for the smile and the teeth.** Sharp at any size, and every tooth is a real button with a name for screen readers.

## What a real clinic would still need

A server. The roles, the data and the "invitation" live in your browser here, so nothing is protected and no message is sent. The rules in `src/clinic` have no React in them, so the same files could run on a Node.js server.

## Run it

You need [Node.js](https://nodejs.org) 20.19 or newer.

```bash
git clone https://github.com/SaiGaneshhtml/dental-clinic-dashboard.git
cd dental-clinic-dashboard
npm install
npm run dev        # http://localhost:5173
npm test           # 47 tests
```

The tests build 240 sample clinic days and check that none of them breaks a booking rule.

React 19, TypeScript, Tailwind CSS, React Router, Vite and Vitest. Built by [Sai Ganesh Dinavahi](https://saiganesh-dinavahi.netlify.app). It started from an early clinic dashboard by [sandeep26-11](https://github.com/sandeep26-11), and I redesigned and rebuilt it as Gapless.
