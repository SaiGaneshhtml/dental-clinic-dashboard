# Dental clinic dashboard

A dashboard for a dental clinic. The dentist manages patients and appointments, and each patient sees only their own visits.

<a href="https://dental-dashboard-app.netlify.app"><img src="docs/open-demo.svg" alt="Open live demo" height="52"></a>

**Live demo: [dental-dashboard-app.netlify.app](https://dental-dashboard-app.netlify.app)**

![The dentist's overview with income and appointments](docs/screenshots/admin.png)

| Sign in | Calendar | A patient's own page |
|---|---|---|
| ![Sign-in page](docs/screenshots/login.png) | ![Monthly calendar](docs/screenshots/calendar.png) | ![Patient dashboard](docs/screenshots/patient.png) |

## Sign in to the demo

| Who | Email | Password |
|---|---|---|
| Dentist | `admin@entnt.in` | `admin123` |
| Patient | `sai@123` | `patient123@` |

These are sample accounts. All data stays in your own browser.

## What it does

**Dentist:** add, edit and delete patients, plan appointments, record treatment, cost, status and files, see everything on a calendar, and follow income and next appointments.

**Patient:** see their own details, coming appointments, and past visits with costs and files.

## Run it

You need [Node.js](https://nodejs.org) 20 or newer.

```bash
git clone https://github.com/SaiGaneshhtml/dental-clinic-dashboard.git
cd dental-clinic-dashboard
npm install
npm run dev        # http://localhost:5173
```

## How it is built

React 19, TypeScript, Vite, React Router and Tailwind CSS. There is no server.

| Where | What it holds |
|---|---|
| [`src/contexts/AuthContext.tsx`](src/contexts/AuthContext.tsx) | Who is signed in, and their role |
| [`src/contexts/DataContext.tsx`](src/contexts/DataContext.tsx) | Patients and appointments: add, change, delete, save |
| [`src/utils/localStorage.ts`](src/utils/localStorage.ts) | Reading and writing in the browser |
| [`src/components/auth/ProtectedRoute.tsx`](src/components/auth/ProtectedRoute.tsx) | Keeps patients out of the dentist's pages |
| [`src/pages`](src/pages) | One file per page |

**Why React Context and not Redux?** There is one session and two lists, which Context handles without extra code.

**What a real clinic would need:** a server. Here the sign-in check runs in the browser, which is fine for a demo but does not protect real patient data.

Built as a technical assignment by [Sai Ganesh Dinavahi](https://saiganesh-dinavahi.netlify.app).
