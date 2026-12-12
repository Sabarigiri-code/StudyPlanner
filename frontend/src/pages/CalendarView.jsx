import React, { useState, useMemo } from 'react';
import {
  ChevronLeft, ChevronRight, Calendar as CalendarIcon,
  Plus, CheckCircle2, Circle, Target, BookOpen
} from 'lucide-react';
import { SUBJECTS, getSubjectMeta, offsetDate } from '../data/studyDefaults';

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const DAY_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

const CalendarView = ({
  tasks = [], exams = [], classes = [], onAddTask, onToggleTask
}) => {
  const todayStr = offsetDate(0);
  const [viewDate, setViewDate] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });
  const [selectedDate, setSelectedDate] = useState(todayStr);
  const [quickTitle, setQuickTitle] = useState('');
  const [quickDueTime, setQuickDueTime] = useState('');
  const [quickSubject, setQuickSubject] = useState(SUBJECTS[0].id);

  const year = viewDate.getFullYear();
  const month = viewDate.getMonth();

  const calendarDays = useMemo(() => {
    const firstDayIdx = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const cells = [];

    for (let i = 0; i < firstDayIdx; i++) {
      cells.push(null);
    }
    for (let day = 1; day <= daysInMonth; day++) {
      const mm = String(month + 1).padStart(2, '0');
      const dd = String(day).padStart(2, '0');
      cells.push({ day, dateStr: `${year}-${mm}-${dd}` });
    }
    return cells;
  }, [year, month]);

  const eventsByDate = useMemo(() => {
    const map = {};
    const ensure = (d) => {
      if (!map[d]) map[d] = { tasks: [], exams: [] };
      return map[d];
    };
    tasks.forEach((t) => {
      if (t.date) ensure(t.date).tasks.push(t);
    });
    exams.forEach((e) => {
      if (e.date) ensure(e.date).exams.push(e);
    });
    return map;
  }, [tasks, exams]);

  const selectedDayEvents = eventsByDate[selectedDate] || { tasks: [], exams: [] };
  const selectedWeekday = useMemo(() => {
    const [y, m, d] = selectedDate.split('-').map(Number);
    const dt = new Date(y, m - 1, d);
    return DAY_SHORT[dt.getDay()];
  }, [selectedDate]);

  const selectedDayClasses = useMemo(
    () => classes.filter((c) => c.day === selectedWeekday).sort((a, b) => a.startTime.localeCompare(b.startTime)),
    [classes, selectedWeekday]
  );

  const handleQuickAdd = (e) => {
    e.preventDefault();
    if (!quickTitle.trim() || !onAddTask) return;
    const dueAt = selectedDate && quickDueTime ? new Date(`${selectedDate}T${quickDueTime}:00`).toISOString() : null;
    onAddTask({
      title: quickTitle.trim(),
      subject: quickSubject,
      priority: 'Medium',
      date: selectedDate,
      dueTime: quickDueTime,
      dueAt,
      completed: false,
    });
    setQuickTitle('');
    setQuickDueTime('');
  };

  return (
    <div className="flex flex-col gap-7 max-w-6xl pb-10 animate-in">
      <header className="flex flex-wrap justify-between items-center gap-4">
        <div>
          <h1 className="text-3xl font-black text-slate-900 tracking-tight mb-1">Smart Calendar</h1>
          <p className="text-sm text-slate-500 font-medium">
            Unified view of deadlines, exams, and recurring classes.
          </p>
        </div>

        <div className="flex items-center gap-2 bg-white border border-slate-200 rounded-2xl p-1.5 shadow-sm">
          <button
            type="button"
            onClick={() => setViewDate(new Date(year, month - 1, 1))}
            className="p-2 rounded-xl hover:bg-slate-100 text-slate-600"
            aria-label="Previous month"
          >
            <ChevronLeft size={18} />
          </button>
          <span className="px-3 text-sm font-black text-slate-800 min-w-[140px] text-center">
            {viewDate.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
          </span>
          <button
            type="button"
            onClick={() => setViewDate(new Date(year, month + 1, 1))}
            className="p-2 rounded-xl hover:bg-slate-100 text-slate-600"
            aria-label="Next month"
          >
            <ChevronRight size={18} />
          </button>
          <button
            type="button"
            onClick={() => {
              const now = new Date();
              setViewDate(new Date(now.getFullYear(), now.getMonth(), 1));
              setSelectedDate(todayStr);
            }}
            className="ml-1 px-3 py-1.5 rounded-xl bg-indigo-50 text-indigo-600 text-xs font-bold hover:bg-indigo-100"
          >
            Today
          </button>
        </div>
      </header>

      <div className="grid lg:grid-cols-12 gap-6 items-start">
        {/* Monthly Grid */}
        <div className="lg:col-span-8 card p-5 sm:p-6">
          <div className="grid grid-cols-7 gap-2 mb-3 text-center">
            {WEEKDAYS.map((wd) => (
              <div key={wd} className="text-[11px] font-black uppercase tracking-wider text-slate-400 py-1">
                {wd}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-2">
            {calendarDays.map((cell, idx) => {
              if (!cell) return <div key={`empty-${idx}`} className="h-20 sm:h-24 rounded-2xl bg-slate-50/40" />;
              const ev = eventsByDate[cell.dateStr];
              const isToday = cell.dateStr === todayStr;
              const isSelected = cell.dateStr === selectedDate;
              const taskCount = ev?.tasks.length || 0;
              const examCount = ev?.exams.length || 0;

              return (
                <button
                  key={cell.dateStr}
                  type="button"
                  onClick={() => setSelectedDate(cell.dateStr)}
                  className={`h-20 sm:h-24 p-2 rounded-2xl border text-left flex flex-col justify-between transition-all ${
                    isSelected
                      ? 'border-indigo-600 bg-indigo-50/70 ring-2 ring-indigo-500/20'
                      : isToday
                      ? 'border-indigo-300 bg-white'
                      : 'border-slate-100 bg-white hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-center justify-between w-full">
                    <span
                      className={`text-xs font-black w-6 h-6 rounded-full flex items-center justify-center ${
                        isToday ? 'bg-indigo-600 text-white' : 'text-slate-700'
                      }`}
                    >
                      {cell.day}
                    </span>
                  </div>

                  <div className="flex flex-col gap-1 w-full overflow-hidden">
                    {examCount > 0 && (
                      <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-rose-100 text-rose-700 truncate">
                        {examCount} Exam{examCount > 1 ? 's' : ''}
                      </span>
                    )}
                    {taskCount > 0 && (
                      <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-indigo-100 text-indigo-700 truncate">
                        {taskCount} Task{taskCount > 1 ? 's' : ''}
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Selected Day Details */}
        <div className="lg:col-span-4 card p-6 flex flex-col gap-5">
          <div className="flex items-center gap-3 pb-4 border-b border-slate-100">
            <div className="p-2.5 rounded-xl bg-indigo-50 text-indigo-600">
              <CalendarIcon size={20} />
            </div>
            <div>
              <h3 className="text-base font-black text-slate-900">{selectedDate}</h3>
              <p className="text-xs font-semibold text-slate-500">{selectedWeekday} Schedule &amp; Deadlines</p>
            </div>
          </div>

          {/* Quick Add Task on Selected Date */}
          <form onSubmit={handleQuickAdd} className="flex flex-col gap-2">
            <label className="text-[10px] font-black uppercase tracking-wider text-slate-400">
              Add task for {selectedDate}
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                placeholder="Task title..."
                className="input-dark text-xs py-2"
                value={quickTitle}
                onChange={(e) => setQuickTitle(e.target.value)}
              />
              <button type="submit" className="btn-primary px-3 py-2" aria-label="Add task on selected date">
                <Plus size={16} />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <select
                value={quickSubject}
                onChange={(e) => setQuickSubject(e.target.value)}
                className="input-dark text-xs py-1.5"
              >
                {SUBJECTS.map((s) => (
                  <option key={s.id} value={s.id}>{s.icon} {s.id}</option>
                ))}
              </select>
              <input
                type="time"
                value={quickDueTime}
                onChange={(e) => setQuickDueTime(e.target.value)}
                title="Optional alarm time"
                className="input-dark text-xs py-1.5"
              />
            </div>
          </form>

          {/* Exams on date */}
          {selectedDayEvents.exams.length > 0 && (
            <div className="space-y-2">
              <h4 className="text-[10px] font-black uppercase tracking-wider text-rose-600 flex items-center gap-1.5">
                <Target size={13} /> Exams
              </h4>
              {selectedDayEvents.exams.map((ex) => (
                <div key={ex.id} className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs">
                  <p className="font-bold text-rose-900">{ex.title}</p>
                  <p className="text-rose-700 mt-0.5">{ex.time} • {ex.location}</p>
                </div>
              ))}
            </div>
          )}

          {/* Tasks on date */}
          <div className="space-y-2">
            <h4 className="text-[10px] font-black uppercase tracking-wider text-indigo-600">
              Tasks ({selectedDayEvents.tasks.length})
            </h4>
            {selectedDayEvents.tasks.length === 0 ? (
              <p className="text-xs text-slate-400">No tasks scheduled on this date.</p>
            ) : (
              selectedDayEvents.tasks.map((t) => {
                const meta = getSubjectMeta(t.subject);
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => onToggleTask && onToggleTask(t.id)}
                    className="w-full text-left flex items-center gap-2.5 p-2.5 rounded-xl bg-slate-50 border border-slate-100 hover:border-indigo-200"
                  >
                    {t.completed ? (
                      <CheckCircle2 size={16} className="text-emerald-500 shrink-0" />
                    ) : (
                      <Circle size={16} className="text-slate-300 shrink-0" />
                    )}
                    <span className={`text-xs font-bold flex-1 truncate ${t.completed ? 'line-through text-slate-400' : 'text-slate-800'}`}>
                      {t.title}
                    </span>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full text-white" style={{ backgroundColor: meta.color }}>
                      {meta.id}
                    </span>
                  </button>
                );
              })
            )}
          </div>

          {/* Weekly Classes for that weekday */}
          <div className="space-y-2">
            <h4 className="text-[10px] font-black uppercase tracking-wider text-blue-600 flex items-center gap-1.5">
              <BookOpen size={13} /> {selectedWeekday} Classes ({selectedDayClasses.length})
            </h4>
            {selectedDayClasses.length === 0 ? (
              <p className="text-xs text-slate-400">No lectures scheduled on {selectedWeekday}.</p>
            ) : (
              selectedDayClasses.map((cls) => (
                <div key={cls.id} className="p-2.5 rounded-xl bg-slate-50 border border-slate-100 text-xs">
                  <p className="font-bold text-slate-800">{cls.code}: {cls.name}</p>
                  <p className="text-slate-500 mt-0.5">{cls.startTime} – {cls.endTime} • {cls.room}</p>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default CalendarView;
