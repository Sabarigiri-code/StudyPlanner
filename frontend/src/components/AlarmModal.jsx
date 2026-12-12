import React from 'react';
import {
  BellRing, Volume2, VolumeX, CheckCircle2, Clock, Maximize2, X, AlertTriangle
} from 'lucide-react';
import { getSubjectMeta } from '../data/studyDefaults';
import { formatOverdueAgo } from '../utils/alarmEngine';

const AlarmModal = ({
  alarmState,
  isRinging,
  onToggleMute,
  onCompleteTask,
  onSnoozeTask,
  onStartFocusTask,
  onDismiss,
}) => {
  if (!alarmState) return null;

  const { tasks = [], reason = 'Scheduled task deadline reached' } = alarmState;

  return (
    <div
      role="alertdialog"
      aria-modal="true"
      aria-label="Incomplete Task Alarm"
      className="fixed inset-0 bg-slate-950/70 backdrop-blur-sm z-[130] flex items-center justify-center p-4 sm:p-6"
    >
      <div className="card w-full max-w-lg overflow-hidden shadow-2xl border-2 border-rose-500/50 animate-in">
        {/* Urgent Header */}
        <div className="bg-gradient-to-r from-rose-600 via-red-600 to-amber-600 p-5 sm:p-6 text-white flex items-start justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className={`w-12 h-12 rounded-2xl bg-white/20 flex items-center justify-center shrink-0 ${isRinging ? 'animate-bounce' : ''}`}>
              <BellRing size={24} className="text-white" />
            </div>
            <div>
              <p className="text-[10px] font-black uppercase tracking-[0.2em] text-rose-100">
                {isRinging ? 'Alarm Ringing • Incomplete Work' : 'Incomplete Work Alert'}
              </p>
              <h2 className="text-xl font-black text-white leading-tight mt-0.5">
                {tasks.length === 1 ? '1 Unfinished Task Needs Attention' : `${tasks.length} Unfinished Tasks Need Attention`}
              </h2>
              <p className="text-xs text-rose-100 mt-1 font-medium">{reason}</p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={onToggleMute}
              title={isRinging ? 'Silence alarm sound' : 'Sound silenced'}
              className="p-2 rounded-xl bg-white/15 hover:bg-white/25 text-white transition-colors"
              aria-label={isRinging ? 'Silence alarm' : 'Alarm silenced'}
            >
              {isRinging ? <Volume2 size={17} /> : <VolumeX size={17} />}
            </button>
            <button
              type="button"
              onClick={onDismiss}
              aria-label="Dismiss alarm"
              className="p-2 rounded-xl bg-white/15 hover:bg-white/25 text-white transition-colors"
            >
              <X size={17} />
            </button>
          </div>
        </div>

        {/* Overdue Tasks List */}
        <div className="p-5 sm:p-6 space-y-3 max-h-[60vh] overflow-y-auto">
          {tasks.length === 0 ? (
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 text-sm text-slate-600 flex items-center gap-2.5">
              <AlertTriangle size={18} className="text-amber-500 shrink-0" />
              <span>Test alarm active — add a due date and time to any task to get real-time alerts when it is incomplete.</span>
            </div>
          ) : (
            tasks.map((task) => {
              const meta = getSubjectMeta(task.subject);
              return (
                <div key={task.id} className="p-4 rounded-2xl border border-rose-200/80 bg-slate-50 space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2 mb-1">
                        <span
                          className="px-2 py-0.5 rounded-full text-[10px] font-bold text-white"
                          style={{ backgroundColor: meta.color }}
                        >
                          {meta.icon} {meta.id}
                        </span>
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-100 text-rose-700">
                          {formatOverdueAgo(task)}
                        </span>
                      </div>
                      <h3 className="text-sm sm:text-base font-extrabold text-slate-900 leading-snug">
                        {task.title}
                      </h3>
                      <p className="text-xs text-slate-500 font-medium mt-0.5">
                        Scheduled: {task.date}{task.dueTime ? ` at ${task.dueTime}` : ''} • {task.priority || 'Medium'} Priority
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-rose-100">
                    <button
                      type="button"
                      onClick={() => onCompleteTask(task.id)}
                      className="btn-primary px-3.5 py-2 text-xs inline-flex items-center gap-1.5"
                    >
                      <CheckCircle2 size={14} />
                      Mark Complete (+20 XP)
                    </button>
                    <button
                      type="button"
                      onClick={() => onSnoozeTask(task.id, 15)}
                      className="btn-ghost px-3 py-2 text-xs font-bold inline-flex items-center gap-1.5 bg-white"
                    >
                      <Clock size={13} />
                      Snooze 15m
                    </button>
                    <button
                      type="button"
                      onClick={() => onSnoozeTask(task.id, 5)}
                      className="btn-ghost px-2.5 py-2 text-xs font-bold bg-white"
                    >
                      +5m
                    </button>
                    {onStartFocusTask && (
                      <button
                        type="button"
                        onClick={() => onStartFocusTask(task)}
                        className="btn-ghost px-3 py-2 text-xs font-bold text-indigo-600 inline-flex items-center gap-1 bg-white"
                      >
                        <Maximize2 size={13} />
                        Focus Now
                      </button>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Footer */}
        <div className="px-5 py-4 border-t border-slate-100 flex items-center justify-between gap-3">
          <span className="text-xs font-semibold text-slate-500">
            {isRinging ? 'Alarm chimes every few seconds until dismissed or completed.' : 'Audio silenced.'}
          </span>
          <button
            type="button"
            onClick={onDismiss}
            className="btn-ghost px-4 py-2 text-xs font-bold"
          >
            Dismiss Alarm
          </button>
        </div>
      </div>
    </div>
  );
};

export default AlarmModal;
