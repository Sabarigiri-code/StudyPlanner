
import React, { useState, useEffect } from 'react';
import {
  Sparkles, ArrowRight, Target, Brain, Award, Layout,
  CheckCircle2, Circle, Play, Pause, RotateCcw, Calendar,
  Clock, Flame, BookOpen, ShieldCheck, BarChart3,
  Sun, Moon, Zap, Volume2, Layers, ChevronRight, Compass, BellRing
} from 'lucide-react';
import { offsetDate } from '../data/studyDefaults';
import { DEMO_TOUR_STEPS } from '../components/DemoTour';

const HERO_DEMO_TASKS = [
  { id: 'h1', title: 'Prepare Weekly Team Sprint Update', subject: 'Work', color: '#4F46E5', done: true },
  { id: 'h2', title: 'Pay Electricity & Internet Bills', subject: 'Finance', color: '#F59E0B', done: false },
  { id: 'h3', title: '30-Min Evening Cardio & Mobility', subject: 'Health', color: '#10B981', done: false },
];

const TRACK_TEMPLATES = {
  daily: {
    label: 'Work & Daily Life',
    badge: 'Career, Bills & Errands',
    summary: 'Built for everyday professionals and households juggling work deliverables, bills, and errands.',
    tasks: [
      { id: 'tpl-d1', title: 'Finalize Q4 Client Proposal Deck', subject: 'Work', priority: 'High', status: 'motion', type: 'Daily Goal', date: offsetDate(0), dueTime: '17:00', completed: false },
      { id: 'tpl-d2', title: 'Renew Health Insurance Policy', subject: 'Finance', priority: 'High', status: 'queued', type: 'Deadline', date: offsetDate(1), dueTime: '11:00', completed: false },
      { id: 'tpl-d3', title: 'Restock Weekly Groceries & Pantry', subject: 'Errands', priority: 'Medium', status: 'queued', type: 'Personal', date: offsetDate(2), completed: false },
      { id: 'tpl-d4', title: 'Clear Priority Work Inbox Zero', subject: 'Work', priority: 'Medium', status: 'done', type: 'Daily Goal', date: offsetDate(0), completed: true },
    ],
  },
  habits: {
    label: 'Habits & Wellness',
    badge: 'Fitness, Reading & Routines',
    summary: 'Stay consistent with workouts, hydration, mindfulness, and personal growth routines.',
    tasks: [
      { id: 'tpl-w1', title: '45-Min Strength Training Session', subject: 'Health', priority: 'High', status: 'motion', type: 'Habit', date: offsetDate(0), dueTime: '18:30', completed: false },
      { id: 'tpl-w2', title: 'Read 20 Pages Before Bed', subject: 'Personal', priority: 'Medium', status: 'queued', type: 'Habit', date: offsetDate(0), dueTime: '21:30', completed: false },
      { id: 'tpl-w3', title: 'Review Weekly Savings & Expenses', subject: 'Finance', priority: 'Medium', status: 'queued', type: 'Planning', date: offsetDate(3), completed: false },
      { id: 'tpl-w4', title: 'Morning 15-Min Walk & Stretch', subject: 'Health', priority: 'Low', status: 'done', type: 'Habit', date: offsetDate(0), completed: true },
    ],
  },
  stem: {
    label: 'Students & Exams',
    badge: 'Courses, Labs & Midterms',
    summary: 'Structured for students tracking assignments, weekly lectures, and exam syllabus chapters.',
    tasks: [
      { id: 'tpl-s1', title: 'Implement Dijkstra Shortest Path in C++', subject: 'Computer Science', priority: 'High', status: 'motion', type: 'Assignment', date: offsetDate(1), completed: false },
      { id: 'tpl-s2', title: 'Electromagnetism Ch. 1–4 Problem Drill', subject: 'Physics', priority: 'High', status: 'queued', type: 'Exam', date: offsetDate(3), completed: false },
      { id: 'tpl-s3', title: 'Normalize Relational Schema to BCNF', subject: 'DBMS', priority: 'Medium', status: 'queued', type: 'Revision', date: offsetDate(2), completed: false },
      { id: 'tpl-s4', title: 'Vector Calculus Surface Integrals Set', subject: 'Maths', priority: 'Medium', status: 'done', type: 'Assignment', date: offsetDate(0), completed: true },
    ],
  },
};

const Welcome = ({ onComplete, onDemoLaunch, isAuthenticated = false, theme = 'light', onToggleTheme }) => {
  const [heroTab, setHeroTab] = useState('agenda');
  const [demoTasks, setDemoTasks] = useState(HERO_DEMO_TASKS);
  const [miniSeconds, setMiniSeconds] = useState(25 * 60);
  const [miniRunning, setMiniRunning] = useState(false);
  const [activeTrack, setActiveTrack] = useState('daily');
  const [guideStepIdx, setGuideStepIdx] = useState(0);

  useEffect(() => {
    if (!miniRunning) return;
    const id = setInterval(() => {
      setMiniSeconds((s) => (s > 0 ? s - 1 : 0));
    }, 1000);
    return () => clearInterval(id);
  }, [miniRunning]);

  const completedDemoCount = demoTasks.filter((t) => t.done).length;
  const demoXp = 180 + completedDemoCount * 20;

  const toggleHeroTask = (id) => {
    setDemoTasks((prev) => prev.map((t) => (t.id === id ? { ...t, done: !t.done } : t)));
  };

  const formatClock = (secs) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const selectedTrack = TRACK_TEMPLATES[activeTrack];

  return (
    <div className="min-h-screen gradient-bg text-[var(--text-primary)] selection:bg-indigo-500 selection:text-white">
      {/* Top Navbar */}
      <header className="sticky top-0 z-50 border-b border-slate-200/80 bg-white shadow-sm">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-4">
          <a href="#top" className="flex items-center gap-2.5 group">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-600 to-violet-600 flex items-center justify-center shadow-md shadow-indigo-500/20">
              <Sparkles size={18} className="text-white" />
            </div>
            <div>
              <span className="font-extrabold text-lg tracking-tight text-slate-900 block leading-none">StudyFlow</span>
              <span className="text-[10px] font-bold uppercase tracking-[0.18em] text-indigo-600">Daily Task OS</span>
            </div>
          </a>

          <nav className="hidden md:flex items-center gap-7 text-sm font-semibold text-slate-600">
            <a href="#preview" className="hover:text-indigo-600 transition-colors">Live Preview</a>
            <a href="#features" className="hover:text-indigo-600 transition-colors">Features</a>
            <a href="#how-to-use" className="hover:text-indigo-600 transition-colors">How to Use</a>
            <a href="#templates" className="hover:text-indigo-600 transition-colors">Templates</a>
          </nav>

          <div className="flex items-center gap-2.5">
            {onToggleTheme && (
              <button
                type="button"
                onClick={onToggleTheme}
                aria-label="Toggle theme"
                className="w-9 h-9 rounded-xl border border-slate-200 bg-white flex items-center justify-center text-slate-600 hover:text-indigo-600 transition-colors"
              >
                {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
              </button>
            )}
            {!isAuthenticated && (
              <button
                type="button"
                onClick={onComplete}
                className="btn-ghost px-4 py-2 text-sm hidden sm:inline-flex items-center gap-1.5"
              >
                Sign In
              </button>
            )}
            <button
              type="button"
              onClick={() => (isAuthenticated ? onComplete() : onDemoLaunch(null, { startTour: true }))}
              className="btn-primary px-4 py-2 text-sm inline-flex items-center gap-1.5"
            >
              {isAuthenticated ? 'Open Dashboard' : 'Try Live Demo'}
              <ArrowRight size={15} />
            </button>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <main id="top" className="scroll-mt-24 max-w-7xl mx-auto px-5 sm:px-8 pt-12 pb-20 lg:pt-20 lg:pb-28">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-10 items-center">
          {/* Hero Copy */}
          <div className="lg:col-span-6 space-y-7 animate-in">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full badge-purple">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              <span>Local-First Speed + MongoDB Sync</span>
            </div>

            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-black text-slate-900 leading-[1.06] tracking-tight">
              Plan daily. <br />
              Focus deeper. <br />
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-600 via-violet-600 to-purple-600">
                Never miss a task.
              </span>
            </h1>

            <p className="text-base sm:text-lg text-slate-600 leading-relaxed max-w-xl font-medium">
              Built for anyone worldwide—organize work, personal errands, finances, health habits, or classes in one fast workspace with real-time alarms whenever scheduled tasks stay incomplete.
            </p>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3.5 pt-1">
              <button
                type="button"
                onClick={onComplete}
                className="btn-primary px-7 py-4 text-base inline-flex items-center justify-center gap-2.5 group"
              >
                {isAuthenticated ? 'Return to My Planner' : 'Get Started Free'}
                <ArrowRight size={18} className="group-hover:translate-x-1 transition-transform" />
              </button>
              <button
                type="button"
                onClick={() => onDemoLaunch(null, { startTour: true })}
                className="btn-ghost px-6 py-4 text-base inline-flex items-center justify-center gap-2 font-bold bg-white/80"
              >
                <Zap size={17} className="text-indigo-600" />
                Start Guided Demo
              </button>
            </div>

            <div className="grid grid-cols-3 gap-4 pt-4 border-t border-slate-200/70 max-w-lg">
              <div>
                <p className="text-xl font-black text-slate-900">For Everyone</p>
                <p className="text-xs font-medium text-slate-500">Work, Life &amp; Study</p>
              </div>
              <div>
                <p className="text-xl font-black text-slate-900">Smart Alarms</p>
                <p className="text-xs font-medium text-slate-500">Alerts If Incomplete</p>
              </div>
              <div>
                <p className="text-xl font-black text-slate-900">100% Synced</p>
                <p className="text-xs font-medium text-slate-500">MongoDB + Local Cache</p>
              </div>
            </div>
          </div>

          {/* Interactive Hero Sandbox */}
          <div id="preview" className="scroll-mt-24 lg:col-span-6 animate-in">
            <div className="relative">
              <div className="card p-5 sm:p-6 shadow-xl border border-slate-200/80">
                {/* Window Bar */}
                <div className="flex items-center justify-between gap-3 pb-4 mb-5 border-b border-slate-100">
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-rose-400" />
                    <span className="w-2.5 h-2.5 rounded-full bg-amber-400" />
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-400" />
                    <span className="ml-2 text-xs font-bold text-slate-400">Interactive Workspace Preview</span>
                  </div>
                  <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-indigo-50 text-indigo-600 text-xs font-bold">
                    <Flame size={13} className="text-amber-500" />
                    <span>{demoXp} XP</span>
                  </div>
                </div>

                {/* Interactive Switcher Tabs */}
                <div className="view-toggle w-full grid grid-cols-3 mb-5">
                  <button
                    type="button"
                    onClick={() => setHeroTab('agenda')}
                    className={heroTab === 'agenda' ? 'active' : ''}
                  >
                    Focus Agenda
                  </button>
                  <button
                    type="button"
                    onClick={() => setHeroTab('timer')}
                    className={heroTab === 'timer' ? 'active' : ''}
                  >
                    Live Pomodoro
                  </button>
                  <button
                    type="button"
                    onClick={() => setHeroTab('exams')}
                    className={heroTab === 'exams' ? 'active' : ''}
                  >
                    Exam Radar
                  </button>
                </div>

                {heroTab === 'agenda' && (
                  <div className="space-y-3">
                    <div className="flex items-center justify-between text-xs font-semibold text-slate-500 px-1">
                      <span>Click any task below to test XP progress</span>
                      <span className="text-indigo-600 font-bold">{completedDemoCount}/{demoTasks.length} Done</span>
                    </div>
                    <div className="w-full h-2 xp-bar-bg">
                      <div
                        className="xp-bar-fill"
                        style={{ width: `${Math.round((completedDemoCount / demoTasks.length) * 100)}%` }}
                      />
                    </div>
                    <div className="space-y-2.5 pt-1">
                      {demoTasks.map((task) => (
                        <button
                          key={task.id}
                          type="button"
                          onClick={() => toggleHeroTask(task.id)}
                          className="w-full text-left flex items-center justify-between gap-3 p-3.5 rounded-2xl border border-slate-100 bg-slate-50/70 hover:border-indigo-200 transition-colors"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            {task.done ? (
                              <CheckCircle2 size={20} className="text-emerald-500 shrink-0" />
                            ) : (
                              <Circle size={20} className="text-slate-300 shrink-0" />
                            )}
                            <span className={`text-sm font-bold truncate ${task.done ? 'line-through text-slate-400' : 'text-slate-800'}`}>
                              {task.title}
                            </span>
                          </div>
                          <span
                            className="px-2.5 py-0.5 rounded-full text-[10px] font-bold text-white shrink-0"
                            style={{ backgroundColor: task.color }}
                          >
                            {task.subject}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {heroTab === 'timer' && (
                  <div className="py-4 text-center space-y-5">
                    <p className="text-xs font-bold uppercase tracking-widest text-indigo-600">
                      Deep Focus Sprint Preview
                    </p>
                    <div className="font-mono text-5xl sm:text-6xl font-black text-slate-900 tracking-tight tabular-nums">
                      {formatClock(miniSeconds)}
                    </div>
                    <div className="flex items-center justify-center gap-3">
                      <button
                        type="button"
                        onClick={() => setMiniRunning((r) => !r)}
                        className="btn-primary px-6 py-2.5 inline-flex items-center gap-2"
                      >
                        {miniRunning ? <Pause size={16} /> : <Play size={16} />}
                        {miniRunning ? 'Pause' : 'Start Sprint'}
                      </button>
                      <button
                        type="button"
                        onClick={() => { setMiniRunning(false); setMiniSeconds(25 * 60); }}
                        className="btn-ghost px-4 py-2.5 inline-flex items-center gap-1.5"
                      >
                        <RotateCcw size={15} />
                        Reset
                      </button>
                    </div>
                    <p className="text-xs text-slate-500">
                      Inside the workspace, Focus Mode includes Web Audio rain &amp; Lo-Fi soundscapes.
                    </p>
                  </div>
                )}

                {heroTab === 'exams' && (
                  <div className="space-y-3">
                    {[
                      { name: 'Physics II: Electromagnetism', days: '4d left', pct: 50, color: 'bg-emerald-500' },
                      { name: 'Database Management Quiz', days: '8d left', pct: 67, color: 'bg-indigo-500' },
                      { name: 'Multivariable Calculus', days: '14d left', pct: 33, color: 'bg-blue-500' },
                    ].map((ex) => (
                      <div key={ex.name} className="p-3.5 rounded-2xl bg-slate-50/70 border border-slate-100 space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-sm font-bold text-slate-800">{ex.name}</span>
                          <span className="badge badge-amber">{ex.days}</span>
                        </div>
                        <div className="flex items-center gap-3">
                          <div className="flex-1 h-2 xp-bar-bg">
                            <div className={`h-full rounded-full ${ex.color}`} style={{ width: `${ex.pct}%` }} />
                          </div>
                          <span className="text-xs font-bold text-slate-500 w-10 text-right">{ex.pct}%</span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {/* Card Footer CTA */}
                <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between gap-3">
                  <span className="text-xs font-medium text-slate-500">
                    Ready to save your own schedule?
                  </span>
                  <button
                    type="button"
                    onClick={() => onDemoLaunch()}
                    className="text-xs font-bold text-indigo-600 hover:text-indigo-700 inline-flex items-center gap-1"
                  >
                    Open Full Workspace <ChevronRight size={14} />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Bento Feature Grid */}
        <section id="features" className="scroll-mt-24 mt-24 lg:mt-32">
          <div className="max-w-2xl mb-12">
            <span className="badge badge-purple mb-3">Everything Built In</span>
            <h2 className="text-3xl sm:text-4xl font-black text-slate-900 tracking-tight mb-3">
              One cohesive toolkit instead of five scattered apps.
            </h2>
            <p className="text-slate-600 font-medium">
              Every module in StudyFlow shares the same fast local cache and MongoDB backend—changes on your calendar, Kanban board, or timer stay in sync instantly.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {/* Wide Card: Matrix + Kanban */}
            <div className="card p-7 lg:col-span-2 flex flex-col justify-between gap-6">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <div className="w-11 h-11 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center mb-4">
                    <Layout size={22} />
                  </div>
                  <h3 className="text-xl font-bold text-slate-900 mb-2">Eisenhower Matrix &amp; Kanban Power Track</h3>
                  <p className="text-sm text-slate-600 leading-relaxed max-w-lg">
                    Switch effortlessly between a 4-quadrant urgency matrix and a drag-and-drop Kanban sprint board (`Queued`, `In Motion`, `Crushed It`).
                  </p>
                </div>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
                <div className="p-3 rounded-xl quadrant-urgent">
                  <p className="text-[10px] font-black uppercase tracking-wider text-rose-600 mb-1">Do Now</p>
                  <p className="text-xs font-bold text-slate-800">BFS/DFS Lab</p>
                </div>
                <div className="p-3 rounded-xl quadrant-important">
                  <p className="text-[10px] font-black uppercase tracking-wider text-amber-600 mb-1">Schedule</p>
                  <p className="text-xs font-bold text-slate-800">Calc III Set</p>
                </div>
                <div className="p-3 rounded-xl quadrant-delegate">
                  <p className="text-[10px] font-black uppercase tracking-wider text-blue-600 mb-1">In Motion</p>
                  <p className="text-xs font-bold text-slate-800">DBMS Schema</p>
                </div>
                <div className="p-3 rounded-xl quadrant-eliminate">
                  <p className="text-[10px] font-black uppercase tracking-wider text-slate-500 mb-1">Done</p>
                  <p className="text-xs font-bold text-slate-500 line-through">Essay Draft</p>
                </div>
              </div>
            </div>

            {/* Dark Focus Card */}
            <div className="rounded-[1.5rem] p-7 bg-slate-900 text-white border border-slate-800 shadow-lg flex flex-col justify-between gap-6">
              <div>
                <div className="w-11 h-11 rounded-2xl bg-indigo-500/20 text-indigo-300 flex items-center justify-center mb-4">
                  <Target size={22} />
                </div>
                <h3 className="text-xl font-bold text-white mb-2">Deep Focus Studio</h3>
                <p className="text-sm text-slate-300 leading-relaxed">
                  Full-screen distraction shield with built-in Web Audio rain &amp; Lo-Fi ambient soundscapes—zero external buffering.
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <span className="px-3 py-1.5 rounded-xl bg-white/10 text-xs font-bold text-slate-200 inline-flex items-center gap-1.5">
                  <Volume2 size={13} /> Heavy Rain
                </span>
                <span className="px-3 py-1.5 rounded-xl bg-indigo-600 text-xs font-bold text-white">
                  25:00 Sprint
                </span>
                <span className="px-3 py-1.5 rounded-xl bg-white/10 text-xs font-bold text-slate-200">
                  +50 XP
                </span>
              </div>
            </div>

            {/* Incomplete Work Alarm Card */}
            <div className="card p-7 flex flex-col justify-between gap-4">
              <div>
                <div className="w-11 h-11 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center mb-4">
                  <BellRing size={22} />
                </div>
                <h3 className="text-lg font-bold text-slate-900 mb-1.5">Incomplete Task Alarms</h3>
                <p className="text-sm text-slate-600 leading-relaxed">
                  Automatic repeating alarm sound, OS notifications, and 5/15-minute snooze prompts whenever a scheduled task stays unfinished.
                </p>
              </div>
              <div className="text-xs font-bold text-rose-600 inline-flex items-center gap-1.5">
                <ShieldCheck size={15} /> Works offline &amp; online in real time
              </div>
            </div>

            {/* Calendar & Schedule */}
            <div className="card p-7 flex flex-col justify-between gap-4">
              <div>
                <div className="w-11 h-11 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center mb-4">
                  <Calendar size={22} />
                </div>
                <h3 className="text-lg font-bold text-slate-900 mb-1.5">Unified Schedule &amp; Calendar</h3>
                <p className="text-sm text-slate-600 leading-relaxed">
                  Map recurring weekly commitments, workouts, or classes alongside monthly deadlines and exams on one calendar.
                </p>
              </div>
              <div className="text-xs font-bold text-blue-600 inline-flex items-center gap-1.5">
                <Clock size={15} /> Quick-add tasks with alarm times
              </div>
            </div>

            {/* Analytics */}
            <div className="card p-7 flex flex-col justify-between gap-4">
              <div>
                <div className="w-11 h-11 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center mb-4">
                  <BarChart3 size={22} />
                </div>
                <h3 className="text-lg font-bold text-slate-900 mb-1.5">Activity Ledger &amp; Streak Analytics</h3>
                <p className="text-sm text-slate-600 leading-relaxed">
                  Log focused hours across work, health, finance, and study, monitor daily streaks, and measure weekly momentum.
                </p>
              </div>
              <div className="text-xs font-bold text-amber-600 inline-flex items-center gap-1.5">
                <Flame size={15} /> Daily streak &amp; category tracking
              </div>
            </div>
          </div>
        </section>

        {/* Interactive How-to-Use Guide + 3-Step Workflow */}
        <section id="how-to-use" className="scroll-mt-24 mt-24 lg:mt-32 space-y-12">
          <div className="text-center max-w-2xl mx-auto">
            <span className="badge badge-green mb-3">How to Use StudyFlow</span>
            <h2 className="text-3xl sm:text-4xl font-black text-slate-900 tracking-tight mb-3">
              From daily chaos to calm, on-time execution
            </h2>
            <p className="text-sm sm:text-base text-slate-600 font-medium">
              Click through any module below to see how StudyFlow works—or launch the live interactive demo session to try every screen hands-on.
            </p>
          </div>

          <div className="card p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Step List */}
            <div className="lg:col-span-5 flex flex-col gap-2">
              {DEMO_TOUR_STEPS.map((s, idx) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setGuideStepIdx(idx)}
                  className={`w-full text-left px-4 py-3 rounded-2xl border transition-all flex items-center justify-between gap-3 ${guideStepIdx === idx
                      ? 'border-indigo-600 bg-indigo-50/80 ring-2 ring-indigo-500/15'
                      : 'border-slate-100 bg-slate-50/60 hover:border-slate-300'
                    }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className={`w-6 h-6 rounded-full text-[11px] font-black flex items-center justify-center shrink-0 ${guideStepIdx === idx ? 'bg-indigo-600 text-white' : 'bg-white text-slate-600 border border-slate-200'
                        }`}
                    >
                      {idx + 1}
                    </span>
                    <span className="text-sm font-bold text-slate-900 truncate">{s.moduleLabel}</span>
                  </div>
                  <ChevronRight size={15} className={guideStepIdx === idx ? 'text-indigo-600' : 'text-slate-400'} />
                </button>
              ))}
            </div>

            {/* Active Module Instructions */}
            <div className="lg:col-span-7 p-6 rounded-2xl bg-slate-50/70 border border-slate-100 space-y-4">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <span className="badge badge-purple inline-flex items-center gap-1.5">
                  <Compass size={12} />
                  Guide Step {guideStepIdx + 1} of {DEMO_TOUR_STEPS.length}
                </span>
                <span className="text-xs font-bold text-indigo-600">
                  {DEMO_TOUR_STEPS[guideStepIdx].moduleLabel}
                </span>
              </div>

              <h3 className="text-2xl font-black text-slate-900">
                {DEMO_TOUR_STEPS[guideStepIdx].title}
              </h3>

              <div className="space-y-2.5 text-sm text-slate-600 leading-relaxed">
                <p>
                  <strong className="text-slate-900">How to use:</strong> {DEMO_TOUR_STEPS[guideStepIdx].howTo}
                </p>
                <p className="text-xs font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-xl px-3.5 py-2.5 flex items-center gap-2">
                  <CheckCircle2 size={15} className="shrink-0" />
                  <span>{DEMO_TOUR_STEPS[guideStepIdx].tryPrompt}</span>
                </p>
                <p className="text-xs font-semibold text-slate-500 flex items-center gap-2">
                  <Zap size={14} className="text-indigo-600 shrink-0" />
                  <span>{DEMO_TOUR_STEPS[guideStepIdx].syncNote}</span>
                </p>
              </div>

              <div className="pt-2 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => onDemoLaunch(null, { startTour: true })}
                  className="btn-primary text-xs sm:text-sm inline-flex items-center gap-2"
                >
                  <Play size={15} />
                  Start Live Guided Demo Session
                </button>
                <button
                  type="button"
                  onClick={() => setGuideStepIdx((i) => (i + 1) % DEMO_TOUR_STEPS.length)}
                  className="btn-ghost text-xs sm:text-sm inline-flex items-center gap-1.5 bg-white"
                >
                  Next Module Guide
                  <ChevronRight size={14} />
                </button>
              </div>
            </div>
          </div>

          <div id="workflow" className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
              {
                step: '01',
                title: 'Add Tasks & Alarm Times',
                desc: 'Capture daily work, bills, habits, or coursework with priority, date, and an optional alarm time.',
                icon: <BookOpen size={20} className="text-indigo-600" />,
              },
              {
                step: '02',
                title: 'Stay Alert & Focus Deep',
                desc: 'Get real-time alarms if work is incomplete, or launch 25-minute deep focus sprints with ambient sound.',
                icon: <Layers size={20} className="text-violet-600" />,
              },
              {
                step: '03',
                title: 'Track Real Progress',
                desc: 'Earn XP per completed task, review weekly hours by category, and maintain a daily streak.',
                icon: <Award size={20} className="text-emerald-600" />,
              },
            ].map((item) => (
              <div key={item.step} className="card p-7 relative">
                <div className="flex items-center justify-between mb-5">
                  <span className="text-xs font-black tracking-widest text-indigo-600 bg-indigo-50 px-3 py-1 rounded-full">
                    STEP {item.step}
                  </span>
                  {item.icon}
                </div>
                <h3 className="text-lg font-bold text-slate-900 mb-2">{item.title}</h3>
                <p className="text-sm text-slate-600 leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Interactive Academic Template Switcher */}
        <section id="templates" className="scroll-mt-24 mt-24 lg:mt-32">
          <div className="card p-7 sm:p-10">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 pb-8 border-b border-slate-100">
              <div>
                <span className="badge badge-purple mb-2">Starter Templates</span>
                <h2 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
                  Start pre-loaded for your daily workflow
                </h2>
              </div>
              <div className="view-toggle flex-wrap">
                {Object.entries(TRACK_TEMPLATES).map(([key, tpl]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setActiveTrack(key)}
                    className={activeTrack === key ? 'active' : ''}
                  >
                    {tpl.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 pt-8 items-center">
              <div className="lg:col-span-5 space-y-4">
                <span className="badge badge-amber">{selectedTrack.badge}</span>
                <h3 className="text-2xl font-black text-slate-900">{selectedTrack.label}</h3>
                <p className="text-sm text-slate-600 leading-relaxed">{selectedTrack.summary}</p>
                <button
                  type="button"
                  onClick={() => onDemoLaunch(selectedTrack.tasks, { startTour: true })}
                  className="btn-primary inline-flex items-center gap-2 mt-2"
                >
                  Launch Demo with {selectedTrack.label}
                  <ArrowRight size={16} />
                </button>
              </div>

              <div className="lg:col-span-7 grid sm:grid-cols-2 gap-3">
                {selectedTrack.tasks.map((t) => (
                  <div key={t.id} className="p-4 rounded-2xl border border-slate-100 bg-slate-50/70 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-black uppercase tracking-wider text-indigo-600">{t.subject}</span>
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${t.priority === 'High' ? 'bg-rose-100 text-rose-600' : t.priority === 'Medium' ? 'bg-amber-100 text-amber-700' : 'bg-slate-200 text-slate-600'}`}>
                        {t.priority}
                      </span>
                    </div>
                    <p className="text-sm font-bold text-slate-800 leading-snug">{t.title}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Bottom CTA */}
        <section className="mt-20 rounded-[2rem] bg-gradient-to-r from-indigo-600 via-violet-600 to-purple-600 p-8 sm:p-12 text-white flex flex-col md:flex-row items-center justify-between gap-6 shadow-xl shadow-indigo-500/20">
          <div className="space-y-2 text-center md:text-left">
            <h2 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
              Ready for a calmer, more reliable daily routine?
            </h2>
            <p className="text-indigo-100 text-sm sm:text-base font-medium max-w-xl">
              Jump straight into a populated workspace in one click or create your personal profile in seconds.
            </p>
          </div>
          <div className="flex flex-col sm:flex-row gap-3 shrink-0">
            <button
              type="button"
              onClick={() => onDemoLaunch(null, { startTour: true })}
              className="px-6 py-3.5 rounded-xl bg-white text-indigo-700 font-bold text-sm hover:bg-indigo-50 transition-colors shadow-md"
            >
              Launch Guided Demo
            </button>
            <button
              type="button"
              onClick={onComplete}
              className="px-6 py-3.5 rounded-xl bg-indigo-500/40 border border-white/30 text-white font-bold text-sm hover:bg-indigo-500/60 transition-colors"
            >
              {isAuthenticated ? 'Open Dashboard' : 'Sign In / Create Account'}
            </button>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-[var(--border-subtle)] bg-[var(--bg-surface)]">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 py-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500 font-medium">
          <div className="flex items-center gap-2">
            <Sparkles size={14} className="text-indigo-600" />
            <span className="font-bold text-slate-700">StudyFlow</span>
            <span>• Daily Task, Alarm &amp; Focus Studio</span>
          </div>
          <div className="flex items-center gap-5">
            <a href="#preview" className="hover:text-indigo-600">Preview</a>
            <a href="#features" className="hover:text-indigo-600">Features</a>
            <a href="#templates" className="hover:text-indigo-600">Templates</a>
            <button type="button" onClick={onComplete} className="hover:text-indigo-600 font-semibold">
              Launch App
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default Welcome;
