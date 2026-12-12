import React, { useState, useEffect, useMemo, useCallback, useRef, lazy, Suspense } from 'react';
import { BrowserRouter as Router, Routes, Route, NavLink, Navigate, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard, Calendar as CalendarIcon, ListChecks, Settings,
  Sparkles, Maximize2, Bell as BellIcon, BellRing, Search, Activity,
  Target, Grid, Zap, Book, Sun, Moon, Home, LogOut, CheckCircle2, Compass, Clock, Volume2
} from 'lucide-react';
import Welcome from './pages/Welcome';
import QuantumTimer from './components/QuantumTimer';
import DemoTour, { DEMO_TOUR_STEPS } from './components/DemoTour';
import AlarmModal from './components/AlarmModal';
import {
  startAlarmRingtone,
  stopAlarmRingtone,
  getOverdueIncompleteTasks,
  formatOverdueAgo,
  sendBrowserNotification,
  requestBrowserNotificationPermission,
  getNotificationPermissionStatus,
  resolveTaskDueMs
} from './utils/alarmEngine';
import {
  INITIAL_TASKS, INITIAL_EXAMS, INITIAL_CLASSES, INITIAL_ACTIVITIES,
  INITIAL_SETTINGS, safeJSONParse, offsetDate,
  calculateStudyStreak, seedDemoWorkspace
} from './data/studyDefaults';
import {
  checkApiHealth, fetchTasksFromApi, createTaskInApi,
  updateTaskInApi, deleteTaskInApi, isMongoId
} from './services/taskApi';

const Login = lazy(() => import('./pages/Login'));
const Dashboard = lazy(() => import('./pages/Dashboard'));
const Planner = lazy(() => import('./pages/Planner'));
const MyTasks = lazy(() => import('./pages/MyTasks'));
const SettingsPage = lazy(() => import('./pages/Settings'));
const CalendarView = lazy(() => import('./pages/CalendarView'));
const Activities = lazy(() => import('./pages/Activities'));
const Exams = lazy(() => import('./pages/Exams'));
const Classes = lazy(() => import('./pages/Classes'));
const FocusMode = lazy(() => import('./components/FocusMode'));

class AppErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen gradient-bg flex items-center justify-center p-6">
          <div className="card p-8 max-w-md text-center space-y-4">
            <h2 className="text-xl font-black text-slate-900">Something went wrong rendering this view</h2>
            <p className="text-sm text-slate-500">Click below to reload your StudyFlow workspace safely.</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="btn-primary px-6 py-2.5 text-sm"
            >
              Reload StudyFlow
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

const PageLoader = () => (
  <div className="flex items-center justify-center h-64">
    <div className="flex items-center gap-3 text-sm font-bold text-slate-500">
      <div className="w-5 h-5 rounded-full border-2 border-indigo-600 border-t-transparent animate-spin" />
      Loading module...
    </div>
  </div>
);

const App = () => {
  return (
    <AppErrorBoundary>
      <Router>
        <AppContent />
      </Router>
    </AppErrorBoundary>
  );
};

const AppContent = () => {
  const navigate = useNavigate();
  const [isAuthenticated, setIsAuthenticated] = useState(() => localStorage.getItem('auth') === 'true');

  const [xp, setXp] = useState(() => Number(localStorage.getItem('xp') || '240'));
  const [settings, setSettings] = useState(() =>
    safeJSONParse('settings', INITIAL_SETTINGS, (v) => typeof v === 'object')
  );
  const [tasks, setTasks] = useState(() =>
    safeJSONParse('tasks', INITIAL_TASKS, Array.isArray)
  );
  const [exams, setExams] = useState(() =>
    safeJSONParse('sf_exams', INITIAL_EXAMS, Array.isArray)
  );
  const [classes, setClasses] = useState(() =>
    safeJSONParse('sf_classes', INITIAL_CLASSES, Array.isArray)
  );
  const [activities, setActivities] = useState(() =>
    safeJSONParse('sf_activities', INITIAL_ACTIVITIES, Array.isArray)
  );

  const [mode, setMode] = useState('normal');
  const [focusTaskOverride, setFocusTaskOverride] = useState(null);
  const [demoTourStep, setDemoTourStep] = useState(null);
  const [alarmState, setAlarmState] = useState(null);
  const [isRinging, setIsRinging] = useState(false);
  const [alarmTick, setAlarmTick] = useState(0);
  const [notifPermission, setNotifPermission] = useState(() => getNotificationPermissionStatus());
  const [toasts, setToasts] = useState([]);
  const [apiConnected, setApiConnected] = useState(false);
  const triggeredAlarmsRef = useRef(new Set());
  const dailyAlarmDateRef = useRef('');

  const showToast = useCallback((msg) => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev.slice(-3), { id, msg }]);
    setTimeout(() => setToasts((prev) => prev.filter((t) => t.id !== id)), 2800);
  }, []);

  // Apply light/dark theme to document root
  useEffect(() => {
    const theme = settings?.theme === 'dark' ? 'dark' : 'light';
    if (typeof document !== 'undefined' && document.documentElement?.setAttribute) {
      document.documentElement.setAttribute('data-theme', theme);
    }
  }, [settings?.theme]);

  // Persist slices cleanly
  useEffect(() => { localStorage.setItem('xp', String(xp)); }, [xp]);
  useEffect(() => { localStorage.setItem('settings', JSON.stringify(settings)); }, [settings]);
  useEffect(() => { localStorage.setItem('tasks', JSON.stringify(tasks)); }, [tasks]);
  useEffect(() => { localStorage.setItem('sf_exams', JSON.stringify(exams)); }, [exams]);
  useEffect(() => { localStorage.setItem('sf_classes', JSON.stringify(classes)); }, [classes]);
  useEffect(() => { localStorage.setItem('sf_activities', JSON.stringify(activities)); }, [activities]);

  const overdueTasks = useMemo(() => {
    void alarmTick;
    return getOverdueIncompleteTasks(tasks);
  }, [tasks, alarmTick]);

  const dismissAlarm = useCallback(() => {
    stopAlarmRingtone();
    setIsRinging(false);
    setAlarmState(null);
  }, []);

  const toggleAlarmMute = useCallback(() => {
    setIsRinging((prev) => {
      if (prev) {
        stopAlarmRingtone();
        return false;
      }
      startAlarmRingtone();
      return true;
    });
  }, []);

  const fireAlarmAlert = useCallback(({ overdueList, reason, notifTitle, notifBody }) => {
    if (settings?.alarmSound !== false) {
      startAlarmRingtone();
      setIsRinging(true);
    } else {
      setIsRinging(false);
    }
    setAlarmState({ tasks: overdueList, reason });

    if (settings?.browserNotifications !== false) {
      sendBrowserNotification({
        title: notifTitle,
        body: notifBody,
        tag: `sf-alarm-${overdueList[0]?.id || 'daily'}`,
      });
    }
    showToast(`⏰ ${notifTitle}`);
  }, [settings?.alarmSound, settings?.browserNotifications, showToast]);

  // Real-time watchdog: check every 4s for incomplete tasks whose deadline passed
  useEffect(() => {
    if (!isAuthenticated) {
      stopAlarmRingtone();
      return;
    }

    const checkAlarms = () => {
      const nowMs = Date.now();
      setAlarmTick((t) => (t + 1) % 1000000);

      const overdue = getOverdueIncompleteTasks(tasks, nowMs);
      const newlyOverdue = overdue.filter((task) => {
        const key = `${task.id}:${resolveTaskDueMs(task)}`;
        return !triggeredAlarmsRef.current.has(key);
      });

      if (newlyOverdue.length > 0) {
        newlyOverdue.forEach((task) => {
          triggeredAlarmsRef.current.add(`${task.id}:${resolveTaskDueMs(task)}`);
        });
        const first = newlyOverdue[0];
        fireAlarmAlert({
          overdueList: overdue,
          reason: `Missed scheduled time for "${first.title}"`,
          notifTitle: `Incomplete Task Alarm: ${first.title}`,
          notifBody: `${first.subject || 'Task'} was scheduled for ${first.dueTime || first.date}. Mark complete or snooze.`,
        });
        return;
      }

      if (settings?.dailyCheckInEnabled && /^\d{2}:\d{2}$/.test(settings?.dailyCheckInTime || '')) {
        const todayStr = offsetDate(0);
        const nowHm = `${String(new Date().getHours()).padStart(2, '0')}:${String(new Date().getMinutes()).padStart(2, '0')}`;
        if (dailyAlarmDateRef.current !== todayStr && nowHm >= settings.dailyCheckInTime) {
          const incompleteDue = tasks.filter((t) => !t.completed && (!t.date || t.date <= todayStr));
          dailyAlarmDateRef.current = todayStr;
          if (incompleteDue.length > 0) {
            fireAlarmAlert({
              overdueList: incompleteDue,
              reason: `Daily Check-In (${settings.dailyCheckInTime}): unfinished work remaining`,
              notifTitle: `${incompleteDue.length} Unfinished Task(s) Today`,
              notifBody: `Review your incomplete tasks in StudyFlow or snooze to tomorrow.`,
            });
          }
        }
      }
    };

    checkAlarms();
    const id = setInterval(checkAlarms, 4000);
    return () => {
      clearInterval(id);
    };
  }, [isAuthenticated, tasks, settings?.dailyCheckInEnabled, settings?.dailyCheckInTime, fireAlarmAlert]);

  useEffect(() => () => stopAlarmRingtone(), []);

  const handleEnableBrowserNotifications = useCallback(async () => {
    const perm = await requestBrowserNotificationPermission();
    setNotifPermission(perm);
    if (perm === 'granted') {
      sendBrowserNotification({
        title: 'Task Alarms Enabled',
        body: 'You will receive real-time alerts whenever a scheduled task is incomplete.',
        tag: 'sf-notif-enabled',
      });
      showToast('Browser & OS alarm notifications enabled!');
    } else if (perm === 'denied') {
      showToast('Notifications blocked in browser settings');
    }
  }, [showToast]);

  const handleTestAlarm = useCallback(() => {
    const sampleList = overdueTasks.length > 0 ? overdueTasks : tasks.filter((t) => !t.completed).slice(0, 2);
    const first = sampleList[0];
    fireAlarmAlert({
      overdueList: sampleList,
      reason: 'Alarm & notification test',
      notifTitle: first ? `Alarm Test: ${first.title}` : 'StudyFlow Task Alarm Test',
      notifBody: first ? `${first.subject || 'Daily Task'} reminder active` : 'Overdue tasks will alert you like this.',
    });
  }, [overdueTasks, tasks, fireAlarmAlert]);

  // Non-blocking backend health & task sync on sign in
  useEffect(() => {
    if (!isAuthenticated) return;
    let active = true;
    (async () => {
      const health = await checkApiHealth();
      if (!active) return;
      setApiConnected(health.online && health.database === 'connected');
      if (health.online) {
        const remoteTasks = await fetchTasksFromApi();
        if (active && Array.isArray(remoteTasks) && remoteTasks.length > 0) {
          setTasks(remoteTasks);
        }
      }
    })();
    return () => { active = false; };
  }, [isAuthenticated]);

  const handleToggleTheme = useCallback(() => {
    setSettings((prev) => ({
      ...prev,
      theme: prev?.theme === 'dark' ? 'light' : 'dark',
    }));
  }, []);

  const handleDemoLaunch = useCallback((templateTasks = null, options = {}) => {
    seedDemoWorkspace({ force: Boolean(templateTasks), customTasks: templateTasks });
    setTasks(safeJSONParse('tasks', INITIAL_TASKS, Array.isArray));
    setExams(safeJSONParse('sf_exams', INITIAL_EXAMS, Array.isArray));
    setClasses(safeJSONParse('sf_classes', INITIAL_CLASSES, Array.isArray));
    setActivities(safeJSONParse('sf_activities', INITIAL_ACTIVITIES, Array.isArray));
    setSettings(safeJSONParse('settings', INITIAL_SETTINGS, (v) => typeof v === 'object'));
    setXp(Number(localStorage.getItem('xp') || '240'));
    setIsAuthenticated(true);
    setDemoTourStep(options?.startTour ? 0 : null);
    showToast(
      options?.startTour
        ? 'Live Demo Session started—follow the walkthrough below!'
        : templateTasks
        ? 'Template workspace loaded!'
        : 'Instant demo workspace ready!'
    );
    navigate('/dashboard');
  }, [navigate, showToast]);

  const handleDemoStepChange = useCallback((nextIdx) => {
    const step = DEMO_TOUR_STEPS[nextIdx];
    setDemoTourStep(nextIdx);
    if (step?.route) {
      navigate(step.route);
    }
  }, [navigate]);

  const handleLoadDemoData = useCallback(() => {
    seedDemoWorkspace({ force: true, name: settings?.name || 'Sabari' });
    setTasks(INITIAL_TASKS);
    setExams(INITIAL_EXAMS);
    setClasses(INITIAL_CLASSES);
    setActivities(INITIAL_ACTIVITIES);
    setXp(240);
    showToast('Sample semester data restored');
  }, [settings?.name, showToast]);

  const handleResetAll = useCallback(() => {
    localStorage.clear();
    setTasks([]);
    setExams([]);
    setClasses([]);
    setActivities([]);
    setXp(0);
    setSettings(INITIAL_SETTINGS);
    setIsAuthenticated(false);
    navigate('/');
  }, [navigate]);

  // Task operations (optimistic UI + MongoDB sync)
  const inferType = (title = '') => {
    const l = title.toLowerCase();
    if (l.includes('exam') || l.includes('quiz') || l.includes('midterm')) return 'Exam';
    if (l.includes('assign') || l.includes('lab') || l.includes('set')) return 'Assignment';
    return 'Revision';
  };

  const handleAddTask = useCallback(async (draft) => {
    const tempId = `local-${Date.now()}`;
    const optimistic = {
      id: tempId,
      title: draft.title,
      subject: draft.subject || 'General',
      priority: draft.priority || 'Medium',
      status: draft.completed ? 'done' : 'queued',
      type: draft.type || inferType(draft.title),
      date: draft.date || offsetDate(0),
      dueTime: draft.dueTime || '',
      dueAt: draft.dueAt || (draft.date && draft.dueTime ? new Date(`${draft.date}T${draft.dueTime}:00`).toISOString() : null),
      reminderEnabled: draft.reminderEnabled !== undefined ? Boolean(draft.reminderEnabled) : true,
      completed: Boolean(draft.completed),
    };
    setTasks((prev) => [optimistic, ...prev]);
    setXp((prev) => prev + 10);
    showToast('Task added! +10 XP');

    const saved = await createTaskInApi(optimistic);
    if (saved) {
      setTasks((prev) => prev.map((t) => (t.id === tempId ? saved : t)));
    }
  }, [showToast]);

  const handleToggleTask = useCallback(async (id) => {
    let nextCompleted = false;
    setTasks((prev) =>
      prev.map((t) => {
        if (t.id !== id) return t;
        nextCompleted = !t.completed;
        if (nextCompleted) {
          setXp((x) => x + 20);
          showToast('Task completed! +20 XP');
        }
        return { ...t, completed: nextCompleted, status: nextCompleted ? 'done' : 'queued' };
      })
    );
    if (nextCompleted) {
      setAlarmState((prev) => {
        if (!prev) return null;
        const remaining = prev.tasks.filter((t) => t.id !== id);
        if (remaining.length === 0) {
          stopAlarmRingtone();
          setIsRinging(false);
          return null;
        }
        return { ...prev, tasks: remaining };
      });
    }
    await updateTaskInApi(id, { completed: nextCompleted, status: nextCompleted ? 'done' : 'queued' });
  }, [showToast]);

  const handleSnoozeTask = useCallback(async (id, minutes = 15) => {
    const nextDue = new Date(Date.now() + minutes * 60000);
    const nextDate = `${nextDue.getFullYear()}-${String(nextDue.getMonth() + 1).padStart(2, '0')}-${String(nextDue.getDate()).padStart(2, '0')}`;
    const nextTime = `${String(nextDue.getHours()).padStart(2, '0')}:${String(nextDue.getMinutes()).padStart(2, '0')}`;
    const nextIso = nextDue.toISOString();

    for (const key of Array.from(triggeredAlarmsRef.current)) {
      if (key.startsWith(`${id}:`)) triggeredAlarmsRef.current.delete(key);
    }

    setTasks((prev) =>
      prev.map((t) =>
        t.id === id ? { ...t, date: nextDate, dueTime: nextTime, dueAt: nextIso } : t
      )
    );
    setAlarmState((prev) => {
      if (!prev) return null;
      const remaining = prev.tasks.filter((t) => t.id !== id);
      if (remaining.length === 0) {
        stopAlarmRingtone();
        setIsRinging(false);
        return null;
      }
      return { ...prev, tasks: remaining };
    });

    await updateTaskInApi(id, { date: nextDate, dueTime: nextTime, dueAt: nextIso });
    showToast(`Snoozed alarm for ${minutes} min (until ${nextTime})`);
  }, [showToast]);

  const handleUpdatePriority = useCallback(async (id, priority) => {
    setTasks((prev) => prev.map((t) => (t.id === id ? { ...t, priority } : t)));
    await updateTaskInApi(id, { priority });
  }, []);

  const handleMoveTaskStatus = useCallback(async (id, colId) => {
    const completed = colId === 'crushed';
    const status = completed ? 'done' : colId === 'motion' ? 'motion' : 'queued';
    setTasks((prev) =>
      prev.map((t) => {
        if (t.id !== id) return t;
        if (completed && !t.completed) {
          setXp((x) => x + 20);
          showToast('Task crushed! +20 XP');
        }
        return { ...t, completed, status };
      })
    );
    await updateTaskInApi(id, { completed, status });
  }, [showToast]);

  const handleDeleteTask = useCallback(async (id) => {
    setTasks((prev) => prev.filter((t) => t.id !== id));
    showToast('Task removed');
    await deleteTaskInApi(id);
  }, [showToast]);

  const handleFocusComplete = useCallback((minutes, subject) => {
    setXp((prev) => prev + 50);
    setActivities((prev) => [
      {
        id: `act-${Date.now()}`,
        date: offsetDate(0),
        subject: subject || 'General',
        minutes: Number(minutes) || 25,
        type: 'Focus Sprint',
        note: `Completed ${minutes}-min Pomodoro sprint`,
      },
      ...prev,
    ]);
    showToast('Focus sprint complete! +50 XP');
  }, [showToast]);

  if (mode === 'focus') {
    const topTaskObj =
      focusTaskOverride ||
      tasks
        .filter((t) => !t.completed)
        .sort((a, b) => (a.priority === 'High' && b.priority !== 'High' ? -1 : 0))[0] || {
        title: 'General Study Sprint',
        subject: 'General',
        priority: 'Medium',
      };

    return (
      <>
        <Suspense fallback={<PageLoader />}>
          <FocusMode
            exit={() => {
              setMode('normal');
              setFocusTaskOverride(null);
            }}
            topTask={topTaskObj}
            settings={settings}
            onComplete={handleFocusComplete}
            showToast={showToast}
          />
        </Suspense>
        <AlarmModal
          alarmState={alarmState}
          isRinging={isRinging}
          onToggleMute={toggleAlarmMute}
          onCompleteTask={handleToggleTask}
          onSnoozeTask={handleSnoozeTask}
          onDismiss={dismissAlarm}
        />
      </>
    );
  }

  return (
    <Routes>
      <Route
        path="/"
        element={
          <Welcome
            isAuthenticated={isAuthenticated}
            theme={settings?.theme || 'light'}
            onToggleTheme={handleToggleTheme}
            onDemoLaunch={handleDemoLaunch}
            onComplete={() => {
              localStorage.setItem('hasSeenWelcome', 'true');
              navigate(isAuthenticated ? '/dashboard' : '/login');
            }}
          />
        }
      />
      <Route
        path="/login"
        element={
          isAuthenticated ? (
            <Navigate to="/dashboard" replace />
          ) : (
            <Suspense fallback={<PageLoader />}>
              <Login
                onBackToLanding={() => navigate('/')}
                onDemoLaunch={handleDemoLaunch}
                onLogin={() => {
                  setIsAuthenticated(true);
                  localStorage.setItem('auth', 'true');
                  setSettings(safeJSONParse('settings', INITIAL_SETTINGS, (v) => typeof v === 'object'));
                  navigate('/dashboard');
                }}
              />
            </Suspense>
          )
        }
      />
      <Route
        path="/*"
        element={
          !isAuthenticated ? (
            <Navigate to="/login" replace />
          ) : (
            <WorkspaceShell
              xp={xp}
              setXp={setXp}
              settings={settings}
              setSettings={setSettings}
              tasks={tasks}
              exams={exams}
              setExams={setExams}
              classes={classes}
              setClasses={setClasses}
              activities={activities}
              setActivities={setActivities}
              apiConnected={apiConnected}
              toasts={toasts}
              showToast={showToast}
              onToggleTheme={handleToggleTheme}
              onOpenLanding={() => navigate('/')}
              onOpenFocus={() => setMode('focus')}
              onLogout={() => {
                setIsAuthenticated(false);
                localStorage.removeItem('auth');
                navigate('/');
              }}
              onAddTask={handleAddTask}
              onToggleTask={handleToggleTask}
              onUpdatePriority={handleUpdatePriority}
              onMoveTaskStatus={handleMoveTaskStatus}
              onDeleteTask={handleDeleteTask}
              onFocusComplete={handleFocusComplete}
              onResetAll={handleResetAll}
              onLoadDemoData={handleLoadDemoData}
              overdueTasks={overdueTasks}
              alarmState={alarmState}
              isRinging={isRinging}
              notifPermission={notifPermission}
              onEnableNotifications={handleEnableBrowserNotifications}
              onTestAlarm={handleTestAlarm}
              onSnoozeTask={handleSnoozeTask}
              onToggleAlarmMute={toggleAlarmMute}
              onDismissAlarm={dismissAlarm}
              onStartFocusTask={(taskObj) => {
                dismissAlarm();
                setFocusTaskOverride(taskObj);
                setMode('focus');
              }}
              demoTourStep={demoTourStep}
              onStartDemoTour={() => handleDemoStepChange(0)}
              onDemoStepChange={handleDemoStepChange}
              onCloseDemoTour={() => setDemoTourStep(null)}
            />
          )
        }
      />
    </Routes>
  );
};

const WorkspaceShell = ({
  xp, setXp, settings, setSettings, tasks, exams, setExams, classes, setClasses,
  activities, setActivities, apiConnected, toasts, showToast,
  onToggleTheme, onOpenLanding, onOpenFocus, onLogout,
  onAddTask, onToggleTask, onUpdatePriority, onMoveTaskStatus, onDeleteTask,
  onFocusComplete, onResetAll, onLoadDemoData,
  overdueTasks = [], alarmState, isRinging, notifPermission,
  onEnableNotifications, onTestAlarm, onSnoozeTask, onToggleAlarmMute, onDismissAlarm, onStartFocusTask,
  demoTourStep, onStartDemoTour, onDemoStepChange, onCloseDemoTour
}) => {
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState('');
  const [showNotifs, setShowNotifs] = useState(false);
  const [dismissedNotifs, setDismissedNotifs] = useState(() =>
    safeJSONParse('sf_dismissed_notifs', [], Array.isArray)
  );
  const notifRef = useRef(null);
  const searchRef = useRef(null);

  useEffect(() => {
    localStorage.setItem('sf_dismissed_notifs', JSON.stringify(dismissedNotifs));
  }, [dismissedNotifs]);

  useEffect(() => {
    const handleOutside = (e) => {
      if (notifRef.current && !notifRef.current.contains(e.target)) {
        setShowNotifs(false);
      }
      if (searchRef.current && !searchRef.current.contains(e.target)) {
        setSearchQuery('');
      }
    };
    const handleEsc = (e) => {
      if (e.key === 'Escape') {
        setShowNotifs(false);
        setSearchQuery('');
      }
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, []);

  const level = Math.floor(xp / 100) + 1;
  const levelXp = xp % 100;
  const todayStr = offsetDate(0);
  const streak = useMemo(() => calculateStudyStreak(activities), [activities]);
  const sessionsToday = useMemo(
    () => activities.filter((a) => a.date === todayStr && a.type === 'Focus Sprint').length,
    [activities, todayStr]
  );

  // Real notifications derived from overdue task alarms, upcoming exams, and high-priority tasks
  const notifications = useMemo(() => {
    const list = [];
    overdueTasks.forEach((t) => {
      list.push({
        id: `ov-${t.id}-${t.dueAt || t.dueTime || t.date}`,
        taskId: t.id,
        isOverdue: true,
        title: `Overdue: ${t.title}`,
        sub: `${t.subject || 'Task'} • ${formatOverdueAgo(t)}`,
        path: '/tasks',
      });
    });
    exams.forEach((ex) => {
      const diff = Math.ceil((new Date(ex.date) - new Date(todayStr)) / 86400000);
      if (diff >= 0 && diff <= 7) {
        list.push({
          id: `ex-${ex.id}`,
          title: `${ex.title} in ${diff === 0 ? 'Today' : `${diff} day${diff > 1 ? 's' : ''}`}`,
          sub: `${ex.date} • ${ex.location}`,
          path: '/exams',
        });
      }
    });
    tasks
      .filter((t) => !t.completed && t.priority === 'High' && !overdueTasks.some((o) => o.id === t.id))
      .slice(0, 3)
      .forEach((t) => {
        list.push({
          id: `tk-${t.id}`,
          title: `High Priority: ${t.title}`,
          sub: t.subject,
          path: '/tasks',
        });
      });
    return list.filter((item) => item.isOverdue || !dismissedNotifs.includes(item.id));
  }, [overdueTasks, exams, tasks, todayStr, dismissedNotifs]);

  const handleMarkAllRead = () => {
    setDismissedNotifs((prev) => Array.from(new Set([...prev, ...notifications.map((n) => n.id)])));
    setShowNotifs(false);
    showToast('Reminders cleared');
  };

  // Global search results across tasks, exams, and classes
  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    const results = [];
    tasks.forEach((t) => {
      if (t.title.toLowerCase().includes(q) || (t.subject || '').toLowerCase().includes(q)) {
        results.push({ id: `t-${t.id}`, label: t.title, meta: `Task • ${t.subject}`, path: '/tasks' });
      }
    });
    exams.forEach((ex) => {
      if (ex.title.toLowerCase().includes(q) || (ex.subject || '').toLowerCase().includes(q)) {
        results.push({ id: `e-${ex.id}`, label: ex.title, meta: `Exam • ${ex.date}`, path: '/exams' });
      }
    });
    classes.forEach((c) => {
      if (c.name.toLowerCase().includes(q) || (c.code || '').toLowerCase().includes(q)) {
        results.push({ id: `c-${c.id}`, label: `${c.code}: ${c.name}`, meta: `Class • ${c.day} ${c.startTime}`, path: '/classes' });
      }
    });
    return results.slice(0, 6);
  }, [searchQuery, tasks, exams, classes]);

  const nearestExam = useMemo(() => {
    return [...exams]
      .filter((e) => e.date >= todayStr)
      .sort((a, b) => a.date.localeCompare(b.date))[0];
  }, [exams, todayStr]);

  return (
    <div className="flex min-h-screen gradient-bg">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex w-[255px] h-screen sticky top-0 sidebar flex-col p-5 z-40">
        <div className="bg-slate-50 p-3.5 rounded-2xl mb-5 border border-slate-100">
          <div className="flex justify-between items-end mb-2">
            <span className="text-[10px] font-black text-indigo-600 uppercase tracking-widest">
              Level {level} Progress
            </span>
            <span className="text-[10px] text-slate-500 font-bold">{xp} XP</span>
          </div>
          <div className="w-full xp-bar-bg h-1.5">
            <div className="xp-bar-fill" style={{ width: `${levelXp}%` }} />
          </div>
        </div>

        <nav className="flex flex-col gap-1 flex-1 overflow-y-auto pr-1 py-1">
          <SideLink to="/dashboard" icon={<LayoutDashboard size={17} />} label="Dashboard" />
          <SideLink to="/calendar" icon={<CalendarIcon size={17} />} label="Smart Calendar" />
          <SideLink to="/activities" icon={<Activity size={17} />} label="Activities" />
          <SideLink to="/planner" icon={<Zap size={17} />} label="Power Track" />
          <SideLink to="/tasks" icon={<Grid size={17} />} label="Task Matrix" />
          <SideLink to="/exams" icon={<Target size={17} />} label="Exams" />
          <SideLink to="/classes" icon={<Book size={17} />} label="Classes" />
          <SideLink to="/settings" icon={<Settings size={17} />} label="Core Settings" />
          <button
            type="button"
            onClick={onOpenLanding}
            className="nav-link w-full text-left mt-1"
          >
            <Home size={17} />
            <span className="font-semibold text-sm">Landing Page</span>
          </button>
        </nav>

        <div className="pt-4 mt-auto border-t border-slate-100 flex flex-col gap-3">
          <div className={`p-3.5 rounded-2xl text-left border ${overdueTasks.length > 0 ? 'bg-rose-50/70 border-rose-200' : 'bg-indigo-50/70 border-indigo-100'}`}>
            <p className={`text-[10px] font-black uppercase tracking-wider mb-1 ${overdueTasks.length > 0 ? 'text-rose-600' : 'text-indigo-600'}`}>
              Daily Pulse • {streak}d Streak
            </p>
            {overdueTasks.length > 0 ? (
              <>
                <p className="text-xs font-bold text-slate-800 truncate">
                  {overdueTasks.length} overdue alarm{overdueTasks.length > 1 ? 's' : ''}: {overdueTasks[0].title}
                </p>
                <button
                  type="button"
                  onClick={onTestAlarm}
                  className="text-[11px] font-bold text-rose-600 hover:underline mt-1"
                >
                  Open Alarm Alert →
                </button>
              </>
            ) : (
              <>
                <p className="text-xs font-bold text-slate-800 truncate">
                  {nearestExam ? `${nearestExam.title}` : 'All tasks on schedule'}
                </p>
                {nearestExam && (
                  <button
                    type="button"
                    onClick={() => navigate('/exams')}
                    className="text-[11px] font-bold text-indigo-600 hover:underline mt-1"
                  >
                    Due {nearestExam.date} →
                  </button>
                )}
              </>
            )}
          </div>

          <button
            type="button"
            onClick={onOpenFocus}
            className="w-full btn-primary py-3 flex items-center justify-center gap-2 text-sm"
          >
            <Maximize2 size={16} />
            Focus Mode
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 min-h-screen">
        <header className="h-16 flex items-center justify-between px-5 sm:px-8 sticky top-0 z-40 bg-white border-b border-slate-200/80 shadow-sm">
          {/* App Brand */}
          <button
            type="button"
            onClick={onOpenLanding}
            className="flex items-center gap-2.5 text-left"
            title="View StudyFlow Landing Page"
          >
            <div className="bg-gradient-to-br from-indigo-600 to-violet-600 p-2 rounded-xl shadow-sm">
              <Sparkles size={18} className="text-white" />
            </div>
            <div className="hidden sm:block">
              <h2 className="text-lg font-black tracking-tight leading-none text-slate-900">StudyFlow</h2>
              <span className="text-[9px] text-indigo-600 font-bold tracking-[0.18em] uppercase">
                {apiConnected ? 'MongoDB Synced' : 'Local Cache'}
              </span>
            </div>
          </button>

          {/* Global Search */}
          <div ref={searchRef} className="flex-1 max-w-md mx-4 hidden md:block relative">
            <div className="relative flex items-center w-full h-10 rounded-full bg-slate-50 border border-slate-200 focus-within:border-indigo-500 focus-within:bg-white transition-colors">
              <Search size={16} className="ml-3.5 text-slate-400 shrink-0" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search daily tasks, exams, schedule..."
                className="w-full h-full px-3 bg-transparent outline-none text-xs sm:text-sm font-medium text-slate-800"
              />
            </div>

            {searchQuery.trim() && (
              <div className="absolute left-0 right-0 top-12 card p-2 shadow-xl z-50">
                {searchResults.length === 0 ? (
                  <p className="text-xs text-slate-400 p-3 text-center">No matching items found.</p>
                ) : (
                  searchResults.map((res) => (
                    <button
                      key={res.id}
                      type="button"
                      onClick={() => {
                        navigate(res.path);
                        setSearchQuery('');
                      }}
                      className="w-full text-left px-3 py-2 rounded-xl hover:bg-slate-50 flex items-center justify-between gap-2"
                    >
                      <span className="text-xs font-bold text-slate-800 truncate">{res.label}</span>
                      <span className="text-[10px] font-semibold text-indigo-600 shrink-0">{res.meta}</span>
                    </button>
                  ))
                )}
              </div>
            )}
          </div>

          {/* Right Header Actions */}
          <div className="flex items-center gap-2.5 relative">
            <button
              type="button"
              onClick={onStartDemoTour}
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-indigo-50 border border-indigo-200 text-indigo-600 hover:bg-indigo-100 text-xs font-bold transition-colors"
              title="Launch step-by-step live demo walkthrough"
            >
              <Compass size={14} />
              Demo Tour
            </button>
            <button
              type="button"
              onClick={onToggleTheme}
              aria-label="Toggle theme"
              className="w-9 h-9 rounded-full bg-slate-50 border border-slate-200 flex items-center justify-center text-slate-500 hover:text-indigo-600 transition-colors"
            >
              {settings?.theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
            </button>

            <div ref={notifRef} className="relative">
              <button
                type="button"
                onClick={() => setShowNotifs((s) => !s)}
                className={`w-9 h-9 rounded-full border flex items-center justify-center transition-colors relative ${
                  overdueTasks.length > 0
                    ? 'bg-rose-50 border-rose-200 text-rose-600'
                    : 'bg-slate-50 border-slate-200 text-slate-500 hover:text-indigo-600'
                }`}
                aria-label="Alarms and Notifications"
              >
                {overdueTasks.length > 0 ? <BellRing size={16} className="animate-pulse" /> : <BellIcon size={16} />}
                {notifications.length > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 w-4 h-4 rounded-full bg-rose-500 text-white text-[9px] font-black flex items-center justify-center">
                    {notifications.length}
                  </span>
                )}
              </button>

              {showNotifs && (
                <div className="absolute right-0 top-11 w-80 sm:w-96 card p-3.5 shadow-xl z-50">
                  <div className="flex items-center justify-between gap-2 px-1 pb-2.5 mb-2 border-b border-slate-100">
                    <span className="text-xs font-black uppercase tracking-wider text-slate-700">
                      Alarms &amp; Notifications
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setShowNotifs(false);
                          onTestAlarm();
                        }}
                        className="text-[11px] font-bold text-rose-600 hover:underline inline-flex items-center gap-1"
                      >
                        <Volume2 size={12} /> Test Alarm
                      </button>
                      {notifications.some((n) => !n.isOverdue) && (
                        <button
                          type="button"
                          onClick={handleMarkAllRead}
                          className="text-[11px] font-bold text-indigo-600 hover:underline"
                        >
                          Clear
                        </button>
                      )}
                    </div>
                  </div>

                  {notifPermission !== 'granted' && notifPermission !== 'unsupported' && (
                    <button
                      type="button"
                      onClick={onEnableNotifications}
                      className="w-full mb-2.5 px-3 py-2 rounded-xl bg-indigo-50 border border-indigo-200 text-indigo-700 text-xs font-bold hover:bg-indigo-100 transition-colors flex items-center justify-between"
                    >
                      <span>Enable Browser / OS Notifications</span>
                      <BellRing size={14} />
                    </button>
                  )}

                  {notifications.length === 0 ? (
                    <p className="text-xs text-slate-400 p-3 text-center">No overdue alarms or alerts right now.</p>
                  ) : (
                    <div className="space-y-2 max-h-72 overflow-y-auto">
                      {notifications.map((n) => (
                        <div
                          key={n.id}
                          className={`p-2.5 rounded-xl border transition-colors ${
                            n.isOverdue ? 'bg-rose-50/70 border-rose-200' : 'hover:bg-slate-50 border-transparent'
                          }`}
                        >
                          <button
                            type="button"
                            onClick={() => {
                              if (!n.isOverdue) {
                                setDismissedNotifs((prev) => Array.from(new Set([...prev, n.id])));
                              }
                              navigate(n.path);
                              setShowNotifs(false);
                            }}
                            className="w-full text-left"
                          >
                            <p className={`text-xs font-bold ${n.isOverdue ? 'text-rose-700' : 'text-slate-800'}`}>
                              {n.title}
                            </p>
                            <p className="text-[11px] text-slate-500">{n.sub}</p>
                          </button>
                          {n.isOverdue && n.taskId && (
                            <div className="flex items-center gap-2 mt-2 pt-1.5 border-t border-rose-100">
                              <button
                                type="button"
                                onClick={() => onToggleTask(n.taskId)}
                                className="text-[11px] font-bold text-emerald-600 hover:underline inline-flex items-center gap-1"
                              >
                                <CheckCircle2 size={12} /> Mark Done
                              </button>
                              <button
                                type="button"
                                onClick={() => onSnoozeTask(n.taskId, 15)}
                                className="text-[11px] font-bold text-indigo-600 hover:underline inline-flex items-center gap-1"
                              >
                                <Clock size={12} /> Snooze 15m
                              </button>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={onLogout}
              className="inline-flex items-center gap-2 pl-1.5 pr-3 py-1 rounded-full bg-slate-50 border border-slate-200 hover:border-rose-200 transition-colors"
              title="Sign out"
            >
              <span className="w-7 h-7 rounded-full bg-indigo-600 flex items-center justify-center text-white text-xs font-bold">
                {(settings?.name || 'S').charAt(0).toUpperCase()}
              </span>
              <LogOut size={13} className="text-slate-400" />
            </button>
          </div>
        </header>

        <main className="p-5 sm:p-8 pb-28 lg:pb-12 flex-1">
          <Suspense fallback={<PageLoader />}>
            <Routes>
              <Route
                path="/dashboard"
                element={
                  <Dashboard
                    xp={xp}
                    tasks={tasks}
                    overdueTasks={overdueTasks}
                    onAddTask={onAddTask}
                    onToggleTask={onToggleTask}
                    onDeleteTask={onDeleteTask}
                    onSnoozeTask={onSnoozeTask}
                    onTestAlarm={onTestAlarm}
                    notifPermission={notifPermission}
                    onEnableNotifications={onEnableNotifications}
                    showToast={showToast}
                    user={settings}
                    exams={exams}
                    activities={activities}
                  />
                }
              />
              <Route
                path="/calendar"
                element={
                  <CalendarView
                    tasks={tasks}
                    exams={exams}
                    classes={classes}
                    onAddTask={onAddTask}
                    onToggleTask={onToggleTask}
                  />
                }
              />
              <Route
                path="/activities"
                element={
                  <Activities
                    activities={activities}
                    setActivities={setActivities}
                    showToast={showToast}
                    onEarnXp={(pts) => setXp((x) => x + pts)}
                  />
                }
              />
              <Route
                path="/planner"
                element={
                  <Planner
                    tasks={tasks}
                    onMoveTaskStatus={onMoveTaskStatus}
                    onDeleteTask={onDeleteTask}
                  />
                }
              />
              <Route
                path="/tasks"
                element={
                  <MyTasks
                    tasks={tasks}
                    overdueTasks={overdueTasks}
                    onAddTask={onAddTask}
                    onToggleTask={onToggleTask}
                    onDeleteTask={onDeleteTask}
                    onUpdatePriority={onUpdatePriority}
                    onSnoozeTask={onSnoozeTask}
                  />
                }
              />
              <Route
                path="/exams"
                element={<Exams exams={exams} setExams={setExams} showToast={showToast} />}
              />
              <Route
                path="/classes"
                element={<Classes classes={classes} setClasses={setClasses} showToast={showToast} />}
              />
              <Route
                path="/settings"
                element={
                  <SettingsPage
                    settings={settings}
                    onUpdateSettings={setSettings}
                    onResetAll={onResetAll}
                    onLoadDemoData={onLoadDemoData}
                    notifPermission={notifPermission}
                    onEnableNotifications={onEnableNotifications}
                    onTestAlarm={onTestAlarm}
                  />
                }
              />
              <Route path="*" element={<Navigate to="/dashboard" replace />} />
            </Routes>
          </Suspense>
        </main>
      </div>

      {/* Right Panel - Pomodoro Studio */}
      <aside className="hidden xl:flex w-[310px] h-screen sticky top-0 flex-col p-5 bg-white border-l border-slate-100 z-30">
        <QuantumTimer
          settings={settings}
          sessionsToday={sessionsToday}
          onComplete={onFocusComplete}
        />

        <div className="mt-5 p-5 bg-slate-50 rounded-2xl border border-slate-100 text-center">
          <h4 className="text-[10px] font-black uppercase tracking-[0.2em] text-indigo-600 mb-2">
            Total Progress
          </h4>
          <p className="text-2xl font-black text-slate-900">
            {xp} <span className="text-xs font-bold text-slate-400 uppercase tracking-widest">XP</span>
          </p>
        </div>
      </aside>

      {/* Mobile Bottom Navigation */}
      <nav className="lg:hidden fixed bottom-4 left-4 right-4 h-14 card flex justify-around items-center px-3 z-50 shadow-xl">
        <MobileLink to="/dashboard" icon={<LayoutDashboard size={19} />} />
        <MobileLink to="/planner" icon={<CalendarIcon size={19} />} />
        <button
          type="button"
          onClick={onOpenFocus}
          aria-label="Open Focus Mode"
          className="bg-indigo-600 p-3 rounded-xl text-white shadow-lg -translate-y-3"
        >
          <Maximize2 size={20} />
        </button>
        <MobileLink to="/tasks" icon={<ListChecks size={19} />} />
        <MobileLink to="/settings" icon={<Settings size={19} />} />
      </nav>

      {/* Toasts */}
      <div className={`fixed right-5 z-[110] flex flex-col gap-2 pointer-events-none ${demoTourStep !== null ? 'top-20' : 'bottom-20 lg:bottom-5'}`}>
        {toasts.map((toast) => (
          <div
            key={toast.id}
            className="card px-4 py-2.5 shadow-lg flex items-center gap-2.5 border border-indigo-200 animate-in"
          >
            <CheckCircle2 size={16} className="text-emerald-500 shrink-0" />
            <span className="font-bold text-xs sm:text-sm text-slate-800">{toast.msg}</span>
          </div>
        ))}
      </div>

      {/* Interactive Live Demo Session Tour */}
      <DemoTour
        stepIndex={demoTourStep}
        onStepChange={onDemoStepChange}
        onClose={onCloseDemoTour}
        onOpenFocus={onOpenFocus}
      />

      {/* Real-Time Incomplete Task Alarm Overlay */}
      <AlarmModal
        alarmState={alarmState}
        isRinging={isRinging}
        onToggleMute={onToggleAlarmMute}
        onCompleteTask={onToggleTask}
        onSnoozeTask={onSnoozeTask}
        onStartFocusTask={onStartFocusTask}
        onDismiss={onDismissAlarm}
      />
    </div>
  );
};

const SideLink = ({ to, icon, label }) => (
  <NavLink to={to} className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
    {icon}
    <span className="font-semibold text-sm">{label}</span>
  </NavLink>
);

const MobileLink = ({ to, icon }) => (
  <NavLink
    to={to}
    className={({ isActive }) =>
      `p-2.5 rounded-xl transition-colors ${isActive ? 'text-indigo-600 bg-indigo-50' : 'text-slate-400'}`
    }
  >
    {icon}
  </NavLink>
);

export default App;
