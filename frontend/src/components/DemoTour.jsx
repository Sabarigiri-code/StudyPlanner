import React, { useState } from 'react';
import {
  ChevronLeft, ChevronRight, X, Sparkles, Maximize2, CheckCircle2, Compass, Minimize2
} from 'lucide-react';

export const DEMO_TOUR_STEPS = [
  {
    id: 'dashboard',
    route: '/dashboard',
    moduleLabel: 'Dashboard',
    title: 'Dashboard Command Center',
    howTo: 'Type a study task in the quick-add bar, choose a subject, priority, and due date, then submit. Click any task circle to complete it (+20 XP) and watch your Focus Ratio & Velocity update immediately.',
    tryPrompt: 'Try completing a pending task or quick-adding a new revision goal above.',
    syncNote: 'Updates tasks, XP bar, Dashboard charts, and MongoDB at once.',
  },
  {
    id: 'calendar',
    route: '/calendar',
    moduleLabel: 'Smart Calendar',
    title: 'Unified Monthly Calendar',
    howTo: 'Click any date in the grid to inspect deadlines, exams, and lectures scheduled for that day, or add a task directly onto the selected date from the right panel.',
    tryPrompt: 'Select any highlighted date cell to view its daily breakdown.',
    syncNote: 'Automatically aggregates tasks, exams, and weekly classes.',
  },
  {
    id: 'planner',
    route: '/planner',
    moduleLabel: 'Power Track',
    title: 'Kanban Sprint Board',
    howTo: 'Manage active execution across Queued, In Motion, and Crushed It columns. Advancing a card to Crushed It marks the mission done and credits +20 XP.',
    tryPrompt: 'Move any Queued task into In Motion or Crushed It.',
    syncNote: 'Board column changes stay synced with Task Matrix & Dashboard.',
  },
  {
    id: 'tasks',
    route: '/tasks',
    moduleLabel: 'Task Matrix',
    title: 'Eisenhower Priority Matrix',
    howTo: 'View tasks grouped by urgency & importance (Do Now, Schedule, Delegate, Low Priority). Filter by subject or priority to pick what to tackle next.',
    tryPrompt: 'Filter by subject or change a task priority to move it across quadrants.',
    syncNote: 'Uses the global task store with instant optimistic updates.',
  },
  {
    id: 'exams',
    route: '/exams',
    moduleLabel: 'Exams & Classes',
    title: 'Exam Countdown & Syllabus Tracker',
    howTo: 'Add upcoming midterms with syllabus topics, check off chapters as you revise to track readiness %, and manage weekly recurring lectures in the Classes tab.',
    tryPrompt: 'Check off a syllabus chapter inside an exam card to update readiness.',
    syncNote: 'Nearest upcoming exam automatically surfaces in your sidebar pulse.',
  },
  {
    id: 'activities',
    route: '/activities',
    moduleLabel: 'Activities',
    title: 'Study Ledger & Streak Analytics',
    howTo: 'Review your daily study streak, subject hour breakdown, and completed sprint log—or manually log extra study sessions anytime.',
    tryPrompt: 'Log a quick 30-minute study activity or inspect your subject hours.',
    syncNote: 'Powers your active streak badge and Dashboard study charts.',
  },
  {
    id: 'focus',
    route: '/dashboard',
    moduleLabel: 'Focus Studio',
    title: 'Pomodoro Studio & Full-Screen Focus Mode',
    howTo: 'Use the right-hand Pomodoro timer during normal browsing, or click Focus Mode for a distraction-free 25-minute session with built-in rain & Lo-Fi soundscapes (+50 XP on finish).',
    tryPrompt: 'Click Launch Focus Mode below (or Start in the right-hand Pomodoro panel).',
    syncNote: 'Completing a sprint awards +50 XP and logs minutes to Activities.',
    isFocusStep: true,
  },
];

const DemoTour = ({ stepIndex, onStepChange, onClose, onOpenFocus }) => {
  const [minimized, setMinimized] = useState(false);

  if (stepIndex === null || stepIndex === undefined) return null;

  const total = DEMO_TOUR_STEPS.length;
  const safeIdx = Math.max(0, Math.min(total - 1, stepIndex));
  const step = DEMO_TOUR_STEPS[safeIdx];
  const isFirst = safeIdx === 0;
  const isLast = safeIdx === total - 1;

  if (minimized) {
    return (
      <div className="fixed bottom-20 lg:bottom-5 left-1/2 -translate-x-1/2 z-[95]">
        <div className="card px-4 py-2.5 shadow-xl border-2 border-indigo-500/40 flex items-center gap-3">
          <Compass size={16} className="text-indigo-600 shrink-0" />
          <span className="text-xs font-extrabold text-slate-900">
            Demo Session: Step {safeIdx + 1}/{total} ({step.moduleLabel})
          </span>
          <button
            type="button"
            onClick={() => setMinimized(false)}
            className="text-xs font-bold text-indigo-600 hover:underline"
          >
            Expand
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close demo tour"
            className="text-slate-400 hover:text-slate-700"
          >
            <X size={14} />
          </button>
        </div>
      </div>
    );
  }

  return (
    <div
      role="region"
      aria-label="Interactive Demo Session Guide"
      className="fixed bottom-20 lg:bottom-5 left-1/2 -translate-x-1/2 w-[calc(100%-2rem)] max-w-2xl z-[95] animate-in"
    >
      <div className="card p-4 sm:p-5 shadow-2xl border-2 border-indigo-500/35 space-y-3">
        {/* Top Bar */}
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="badge badge-purple inline-flex items-center gap-1">
              <Sparkles size={11} />
              Live Demo • Step {safeIdx + 1} of {total}
            </span>
            <span className="text-xs font-bold text-indigo-600">{step.moduleLabel}</span>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => setMinimized(true)}
              aria-label="Minimize demo tour"
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
            >
              <Minimize2 size={14} />
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close demo tour"
              className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-slate-100"
            >
              <X size={15} />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="space-y-1.5">
          <h4 className="text-base font-black text-slate-900">{step.title}</h4>
          <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">{step.howTo}</p>
          <p className="text-xs font-bold text-emerald-600 flex items-center gap-1.5 pt-0.5">
            <CheckCircle2 size={14} className="shrink-0" />
            <span>{step.tryPrompt}</span>
          </p>
        </div>

        {/* Progress Dots & Actions */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100">
          <div className="flex items-center gap-1.5">
            {DEMO_TOUR_STEPS.map((s, idx) => (
              <button
                key={s.id}
                type="button"
                aria-label={`Jump to ${s.moduleLabel}`}
                onClick={() => onStepChange(idx)}
                className={`h-2 rounded-full transition-all ${
                  idx === safeIdx ? 'w-6 bg-indigo-600' : 'w-2 bg-slate-300 hover:bg-indigo-300'
                }`}
              />
            ))}
          </div>

          <div className="flex items-center gap-2">
            {!isFirst && (
              <button
                type="button"
                onClick={() => onStepChange(safeIdx - 1)}
                className="btn-ghost px-3 py-1.5 text-xs inline-flex items-center gap-1"
              >
                <ChevronLeft size={14} />
                Back
              </button>
            )}
            {step.isFocusStep && onOpenFocus && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenFocus();
                }}
                className="btn-ghost px-3 py-1.5 text-xs font-bold text-indigo-600 inline-flex items-center gap-1.5"
              >
                <Maximize2 size={13} />
                Launch Focus Mode
              </button>
            )}
            <button
              type="button"
              onClick={() => (isLast ? onClose() : onStepChange(safeIdx + 1))}
              className="btn-primary px-4 py-1.5 text-xs inline-flex items-center gap-1"
            >
              {isLast ? 'Finish Demo Tour' : 'Next Step'}
              {!isLast && <ChevronRight size={14} />}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default DemoTour;
