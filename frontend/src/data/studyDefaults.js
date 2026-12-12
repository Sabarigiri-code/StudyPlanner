export const SUBJECTS = [
  { id: 'Maths', color: '#3B82F6', icon: '➗' },
  { id: 'Physics', color: '#10B981', icon: '⚛️' },
  { id: 'DBMS', color: '#6366F1', icon: '🗄️' },
  { id: 'Computer Science', color: '#8B5CF6', icon: '💻' },
  { id: 'English', color: '#EC4899', icon: '📚' },
  { id: 'Chemistry', color: '#F59E0B', icon: '🧪' },
  { id: 'History', color: '#06B6D4', icon: '🏛️' },
  { id: 'General', color: '#64748B', icon: '📌' },
];

const SUBJECT_ALIASES = {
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
    title: 'Complete Graph Traversal Lab (BFS & DFS)',
    subject: 'Computer Science',
    priority: 'High',
    status: 'motion',
    type: 'Assignment',
    date: offsetDate(1),
    completed: false,
  },
  {
    id: 'demo-task-2',
    title: 'Physics Midterm Ch. 1–4 Formula Review',
    subject: 'Physics',
    priority: 'High',
    status: 'queued',
    type: 'Exam',
    date: offsetDate(3),
    completed: false,
  },
  {
    id: 'demo-task-3',
    title: 'Calculus III Vector Fields Problem Set #4',
    subject: 'Maths',
    priority: 'Medium',
    status: 'queued',
    type: 'Assignment',
    date: offsetDate(2),
    completed: false,
  },
  {
    id: 'demo-task-4',
    title: 'Normalize BCNF Schema for Hospital DB',
    subject: 'DBMS',
    priority: 'Medium',
    status: 'done',
    type: 'Revision',
    date: offsetDate(0),
    completed: true,
  },
  {
    id: 'demo-task-5',
    title: 'Draft Comparative Essay Outline',
    subject: 'English',
    priority: 'Low',
    status: 'queued',
    type: 'Revision',
    date: offsetDate(5),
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
  { id: 'cls-2', name: 'Multivariable Calculus', code: 'MA201', subject: 'Maths', day: 'Mon', startTime: '11:00', endTime: '12:30', room: 'M-210', instructor: 'Prof. Rao' },
  { id: 'cls-3', name: 'Database Systems', code: 'CS302', subject: 'DBMS', day: 'Tue', startTime: '10:00', endTime: '11:30', room: 'CS-204', instructor: 'Dr. Mehta' },
  { id: 'cls-4', name: 'Electromagnetism Lab', code: 'PH208', subject: 'Physics', day: 'Wed', startTime: '14:00', endTime: '16:00', room: 'Lab-3B', instructor: 'Dr. Kapoor' },
  { id: 'cls-5', name: 'Data Structures & Algorithms', code: 'CS204', subject: 'Computer Science', day: 'Thu', startTime: '09:00', endTime: '10:30', room: 'CS-101', instructor: 'Dr. Nair' },
  { id: 'cls-6', name: 'Academic Writing & Seminar', code: 'EN105', subject: 'English', day: 'Fri', startTime: '11:30', endTime: '13:00', room: 'H-112', instructor: 'Prof. Lin' },
];

export const INITIAL_ACTIVITIES = [
  { id: 'act-1', date: offsetDate(-6), subject: 'Maths', minutes: 75, type: 'Focus Sprint', note: 'Partial derivatives practice' },
  { id: 'act-2', date: offsetDate(-5), subject: 'Computer Science', minutes: 90, type: 'Lab Session', note: 'Implemented adjacency lists' },
  { id: 'act-3', date: offsetDate(-4), subject: 'Physics', minutes: 50, type: 'Focus Sprint', note: 'Gauss law problem set' },
  { id: 'act-4', date: offsetDate(-3), subject: 'DBMS', minutes: 60, type: 'Revision', note: 'SQL query optimization' },
  { id: 'act-5', date: offsetDate(-2), subject: 'Maths', minutes: 80, type: 'Focus Sprint', note: 'Line integrals review' },
  { id: 'act-6', date: offsetDate(-1), subject: 'Physics', minutes: 65, type: 'Exam Prep', note: 'Solved past midterm paper' },
  { id: 'act-7', date: offsetDate(0), subject: 'DBMS', minutes: 45, type: 'Task Completed', note: 'Completed BCNF schema' },
];

export const INITIAL_SETTINGS = {
  name: 'Sabari',
  pomodoro: 25,
  shortBreak: 5,
  longBreak: 15,
  sounds: true,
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
      // Allow active streak up to yesterday even if no session logged today yet
      continue;
    } else {
      break;
    }
  }
  return streak;
};

export const seedDemoWorkspace = ({ force = false, customTasks = null, name = 'Sabari' } = {}) => {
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
