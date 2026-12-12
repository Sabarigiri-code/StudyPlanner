# StudyFlow — Global Daily Task, Alarm & Focus Planner

StudyFlow is a full-stack productivity and task management web application built with **React**, **Vite**, **Tailwind CSS**, **Express.js**, and **MongoDB**. Built for everyone worldwide—whether managing daily work, bills, errands, fitness habits, or academic courses—it combines smart task organization, real-time incomplete-work alarms, focus timers, and progress analytics with optimistic browser caching and database persistence.

## Features
- **Universal Daily Categories & Templates:** Organize tasks across **Work**, **Personal**, **Health**, **Finance**, **Errands**, **Projects**, and **Study/Academic** categories with starter templates (*Work & Daily Life*, *Habits & Wellness*, *Students & Exams*) and a 7-step interactive **Live Demo Tour**.
- **Built-In Overdue Task Alarms & Notifications:** Automatically monitors scheduled tasks in real time and rings a repeating Web Audio alarm chime, fires native Browser/OS notifications, shows an interactive **Alarm Alert Modal** (`Mark Complete +20 XP`, `Snooze 5m/15m`, `Focus Now`), and supports optional daily check-in alarms.
- **MongoDB User Authentication:** Registration and login backed by `studyplanner.users` with salted `crypto.scryptSync` password hashing (`POST /api/auth/register`, `POST /api/auth/login`).
- **Dashboard, Smart Calendar, Power Track & Matrix:** Quick task entry (`+1m Alarm` preset), monthly calendar view, Kanban sprint board (`Queued`, `In Motion`, `Crushed It`), and Eisenhower priority matrix.
- **Exams, Weekly Schedule & Activities:** Optional exam syllabus tracking and weekly schedule manager alongside daily streak and category hour analytics.
- **Pomodoro Studio & Focus Mode:** Persistent focus timer plus full-screen distraction shield with built-in Web Audio rain & Lo-Fi soundscapes and Light/Dark theme support.

## Tech Stack
- **Frontend:** React 18, React Router, Vite, Tailwind CSS, Recharts, Lucide Icons
- **Backend:** Node.js, Express.js, Mongoose 7, MongoDB (`studyplanner`)

## Local Setup

### 1. Backend
```powershell
cd backend
npm install
```
Copy `backend/.env.example` to `backend/.env` and verify MongoDB URI:
```env
PORT=5001
MONGODB_URI=mongodb://localhost:27017/studyplanner
```
Start the backend server:
```powershell
npm run dev
```

### 2. Frontend
```powershell
cd frontend
npm install
npm run dev
```
Open [http://localhost:3000](http://localhost:3000) in your browser.

## Key API Endpoints
- `GET /api/health` — API and MongoDB connection status
- `POST /api/auth/register` & `POST /api/auth/login` — User registration & authentication
- `GET /api/tasks`, `POST /api/tasks`, `PUT /api/tasks/:id`, `DELETE /api/tasks/:id` — Task CRUD operations

## Cloud Deployment (Optional)
1. **MongoDB Atlas:** Create a free M0 cluster and copy your `mongodb+srv://...` URI.
2. **Backend (Render / Railway):** Deploy `backend/` with `npm install` → `npm start` and set `MONGODB_URI`.
3. **Frontend (Vercel):** Deploy `frontend/` with `npm run build` (`dist/` output) and set `VITE_API_URL` to your deployed backend URL (e.g., `https://your-backend.onrender.com`).
