import React, { useState } from 'react';
import {
  ChevronLeft, ChevronRight, X, Sparkles, Maximize2, CheckCircle2, Compass, Minimize2
} from 'lucide-react';

export const DEMO_TOUR_STEPS = [
  {
    id: 'dashboard',
    route: '/dashboard',
    moduleLabel: 'Dashboard & Alarms',
    title: 'Daily Command Center & Incomplete Alarms',
    howTo: 'Add any work, personal, health, finance, or study task with a date and alarm time (or click +1m Alarm). If a task stays incomplete past its due time, StudyFlow rings an alarm & notification automatically.',
    tryPrompt: 'Try clicking a task circle (+20 XP) or clicking Test Task Alarm!',
    syncNote: 'Updates tasks, overdue alarms, XP, and MongoDB at once.',
  },
  {
    id: 'calendar',
    route: '/calendar',
    moduleLabel: 'Smart Calendar',
    title: 'Unified Monthly Calendar',
    howTo: 'Click any date in the grid to inspect deadlines, exams, and weekly schedule blocks for that day, or quick-add a task with an alarm time onto that date.',
    tryPrompt: 'Select any date cell to inspect or schedule tasks.',
    syncNote: 'Automatically aggregates tasks, exams, and weekly recurring events.',
  },
  {
    id: 'planner',
    route: '/planner',
    moduleLabel: 'Power Track',
    title: 'Kanban Execution Board',
    howTo: 'Organize active work across Queued, In Motion, and Crushed It columns. Advancing a card to Crushed It completes the task and credits +20 XP.',
    tryPrompt: 'Move any Queued task into In Motion or Crushed It.',
    syncNote: 'Board column changes stay synced with Task Matrix & Dashboard.',
  },
  {
    id: 'tasks',
    route: '/tasks',
    moduleLabel: 'Task Matrix',
    title: 'Eisenhower Priority Matrix & Alarms',
    howTo: 'View daily tasks grouped by urgency & importance (Do First, Important, Later) or List view—with instant priority updates, alarm times, and 1-click 15m snooze on overdue items.',
    tryPrompt: 'Filter by priority or change any card priority to move quadrants.',
    syncNote: 'Uses the global task store with instant optimistic updates.',
  },
  {
    id: 'exams',
    route: '/exams',
    moduleLabel: 'Exams & Schedule',
    title: 'Milestones, Exams & Weekly Timetable',
    howTo: 'Students and learners can track midterm countdowns and syllabus checklists in Exams, while anyone can organize recurring weekly commitments inside Classes.',
    tryPrompt: 'Check off a topic inside an exam card or browse weekly events.',
    syncNote: 'Upcoming milestones automatically surface in the Dashboard assistant.',
  },
  {
    id: 'activities',
    route: '/activities',
    moduleLabel: 'Activities',
    title: 'Activity Ledger & Streak Analytics',
    howTo: 'Review your daily streak, category hour breakdown, and completed sprint log—or manually log any focus, fitness, or work block.',
    tryPrompt: 'Inspect your category breakdown or log a 30-minute session.',
    syncNote: 'Powers your active streak badge and Dashboard focus stats.',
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
