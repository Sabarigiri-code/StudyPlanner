export const SUBJECTS = [
  { id: 'Work', color: '#4F46E5', icon: '💼' },
  { id: 'Personal', color: '#EC4899', icon: '🏠' },
  { id: 'Health', color: '#10B981', icon: '💪' },
  { id: 'Finance', color: '#F59E0B', icon: '💳' },
  { id: 'Errands', color: '#06B6D4', icon: '🛒' },
  { id: 'Projects', color: '#8B5CF6', icon: '🚀' },
  { id: 'Study', color: '#3B82F6', icon: '📘' },
  { id: 'Computer Science', color: '#7C3AED', icon: '💻' },
  { id: 'Maths', color: '#2563EB', icon: '➗' },
  { id: 'Physics', color: '#059669', icon: '⚛️' },
  { id: 'DBMS', color: '#6366F1', icon: '🗄️' },
  { id: 'English', color: '#DB2777', icon: '📚' },
  { id: 'Chemistry', color: '#D97706', icon: '🧪' },
  { id: 'History', color: '#0891B2', icon: '🏛️' },
  { id: 'General', color: '#64748B', icon: '📌' },
];

export const CATEGORIES = SUBJECTS;

const SUBJECT_ALIASES = {
  work: 'Work',
  office: 'Work',
  career: 'Work',
  personal: 'Personal',
  home: 'Personal',
  life: 'Personal',
  health: 'Health',
  fitness: 'Health',
  wellness: 'Health',
  finance: 'Finance',
  bills: 'Finance',
  errands: 'Errands',
  shopping: 'Errands',
  projects: 'Projects',
  study: 'Study',
  math: 'Maths',
  maths: 'Maths',
  mathematics: 'Maths',
  science: 'Physics',
  physics: 'Physics',
  dbms: 'DBMS',
  database: 'DBMS',
  tech: 'Computer Science',
  cs: 'Computer Science',
  'computer science': 'Computer Science',
  language: 'English',
  english: 'English',
  chemistry: 'Chemistry',
  history: 'History',
  geography: 'History',
  arts: 'English',
  general: 'General',
};

export const getSubjectMeta = (subject = 'General') => {
  const normalized = SUBJECT_ALIASES[String(subject).trim().toLowerCase()] || subject;
  return SUBJECTS.find((s) => s.id.toLowerCase() === String(normalized).toLowerCase()) || {
    id: subject || 'General',
    color: '#6366F1',
    icon: '📌',
  };
};

export const offsetDate = (daysFromToday = 0) => {
  const d = new Date();
  d.setDate(d.getDate() + daysFromToday);
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
};

export const safeJSONParse = (key, fallback, validator) => {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    if (parsed === null || parsed === undefined) return fallback;
    if (validator && !validator(parsed)) return fallback;
    return parsed;
  } catch {
    return fallback;
  }
};

export const INITIAL_TASKS = [
  {
    id: 'demo-task-1',
    title: 'Prepare Weekly Project Status Update',
    subject: 'Work',
    priority: 'High',
    status: 'motion',
    type: 'Daily Goal',
    date: offsetDate(0),
    dueTime: '18:00',
    completed: false,
  },
  {
    id: 'demo-task-2',
    title: 'Pay Monthly Electricity & Internet Bills',
    subject: 'Finance',
    priority: 'High',
    status: 'queued',
    type: 'Deadline',
    date: offsetDate(1),
    dueTime: '11:00',
    completed: false,
  },
  {
    id: 'demo-task-3',
    title: '30-Min Evening Cardio & Stretching',
    subject: 'Health',
    priority: 'Medium',
    status: 'queued',
    type: 'Habit',
    date: offsetDate(0),
    dueTime: '19:30',
    completed: false,
  },
  {
    id: 'demo-task-4',
    title: 'Complete Graph Traversal Lab (BFS & DFS)',
    subject: 'Computer Science',
    priority: 'Medium',
    status: 'done',
    type: 'Revision',
    date: offsetDate(0),
    completed: true,
  },
  {
    id: 'demo-task-5',
    title: 'Weekly Groceries & Household Supplies',
    subject: 'Errands',
    priority: 'Low',
    status: 'queued',
    type: 'Personal',
    date: offsetDate(2),
    completed: false,
  },
];

export const INITIAL_EXAMS = [
  {
    id: 'exam-1',
    title: 'Physics II: Electromagnetism Midterm',
    subject: 'Physics',
    date: offsetDate(4),
    time: '09:30',
    location: 'Hall B - Room 204',
    topics: [
      { id: 't1', name: 'Gauss Law & Electric Flux', done: true },
      { id: 't2', name: 'Capacitance & Dielectrics', done: true },
      { id: 't3', name: 'Magnetostatics & Ampere Law', done: false },
      { id: 't4', name: 'Faraday Induction & Lenz Law', done: false },
    ],
  },
  {
    id: 'exam-2',
    title: 'Database Management Systems Quiz',
    subject: 'DBMS',
    date: offsetDate(8),
    time: '14:00',
    location: 'CS Lab 3',
    topics: [
      { id: 't5', name: 'Relational Algebra & SQL Joins', done: true },
      { id: 't6', name: '1NF / 2NF / 3NF / BCNF', done: true },
      { id: 't7', name: 'B+ Tree Indexing', done: false },
    ],
  },
  {
    id: 'exam-3',
    title: 'Multivariable Calculus Assessment',
    subject: 'Maths',
    date: offsetDate(14),
    time: '11:00',
    location: 'Auditorium 1',
    topics: [
      { id: 't8', name: 'Partial Derivatives & Gradients', done: true },
      { id: 't9', name: 'Double & Triple Integrals', done: false },
      { id: 't10', name: 'Stokes & Divergence Theorem', done: false },
    ],
  },
];

export const INITIAL_CLASSES = [
  { id: 'cls-1', name: 'Data Structures & Algorithms', code: 'CS204', subject: 'Computer Science', day: 'Mon', startTime: '09:00', endTime: '10:30', room: 'CS-101', instructor: 'Dr. Nair' },
  { id: 'cls-2', name: 'Product Standup & Planning', code: 'WORK', subject: 'Work', day: 'Mon', startTime: '11:00', endTime: '12:00', room: 'Zoom / Desk', instructor: 'Team Lead' },
  { id: 'cls-3', name: 'Database Systems', code: 'CS302', subject: 'DBMS', day: 'Tue', startTime: '10:00', endTime: '11:30', room: 'CS-204', instructor: 'Dr. Mehta' },
  { id: 'cls-4', name: 'Strength & Cardio Workout', code: 'FIT', subject: 'Health', day: 'Wed', startTime: '18:00', endTime: '19:00', room: 'Gym / Park', instructor: 'Personal' },
  { id: 'cls-5', name: 'Weekly Finance Review', code: 'FIN', subject: 'Finance', day: 'Fri', startTime: '17:00', endTime: '17:45', room: 'Home Desk', instructor: 'Self' },
];

export const INITIAL_ACTIVITIES = [
  { id: 'act-1', date: offsetDate(-6), subject: 'Work', minutes: 75, type: 'Focus Sprint', note: 'Quarterly roadmap outline' },
  { id: 'act-2', date: offsetDate(-5), subject: 'Computer Science', minutes: 90, type: 'Deep Work', note: 'Implemented adjacency lists' },
  { id: 'act-3', date: offsetDate(-4), subject: 'Health', minutes: 45, type: 'Workout', note: 'Evening run & mobility' },
  { id: 'act-4', date: offsetDate(-3), subject: 'Study', minutes: 60, type: 'Learning', note: 'SQL query optimization' },
  { id: 'act-5', date: offsetDate(-2), subject: 'Finance', minutes: 35, type: 'Planning', note: 'Monthly budget reconciliation' },
  { id: 'act-6', date: offsetDate(-1), subject: 'Work', minutes: 65, type: 'Focus Sprint', note: 'Client deliverables check' },
  { id: 'act-7', date: offsetDate(0), subject: 'Personal', minutes: 45, type: 'Task Completed', note: 'Organized weekly schedule' },
];

export const INITIAL_SETTINGS = {
  name: 'Alex',
  pomodoro: 25,
  shortBreak: 5,
  longBreak: 15,
  sounds: true,
  alarmSound: true,
  browserNotifications: true,
  dailyCheckInEnabled: false,
  dailyCheckInTime: '20:00',
  theme: 'light',
};

export const calculateStudyStreak = (activities = []) => {
  if (!Array.isArray(activities) || activities.length === 0) return 0;
  const activeDates = new Set(activities.map((a) => a.date).filter(Boolean));
  let streak = 0;
  for (let i = 0; i < 60; i++) {
    const dayStr = offsetDate(-i);
    if (activeDates.has(dayStr)) {
      streak++;
    } else if (i === 0) {
      continue;
    } else {
      break;
    }
  }
  return streak;
};

export const seedDemoWorkspace = ({ force = false, customTasks = null, name = 'Alex' } = {}) => {
  if (force || !localStorage.getItem('tasks')) {
    localStorage.setItem('tasks', JSON.stringify(customTasks || INITIAL_TASKS));
  }
  if (force || !localStorage.getItem('sf_exams')) {
    localStorage.setItem('sf_exams', JSON.stringify(INITIAL_EXAMS));
  }
  if (force || !localStorage.getItem('sf_classes')) {
    localStorage.setItem('sf_classes', JSON.stringify(INITIAL_CLASSES));
  }
  if (force || !localStorage.getItem('sf_activities')) {
    localStorage.setItem('sf_activities', JSON.stringify(INITIAL_ACTIVITIES));
  }
  if (force || !localStorage.getItem('xp')) {
    localStorage.setItem('xp', '240');
  }
  if (force || !localStorage.getItem('settings')) {
    localStorage.setItem('settings', JSON.stringify({ ...INITIAL_SETTINGS, name }));
  }
  localStorage.setItem('hasSeenWelcome', 'true');
  localStorage.setItem('auth', 'true');
};
