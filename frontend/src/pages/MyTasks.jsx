import React, { useState, useMemo } from 'react';
import {
  List, LayoutGrid, Trash2, CheckCircle2, Circle,
  ShieldCheck, Plus, X, BarChart3, BellRing, Clock
} from 'lucide-react';
import { BarChart, Bar, XAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import { SUBJECTS, getSubjectMeta, offsetDate } from '../data/studyDefaults';
import { formatOverdueAgo } from '../utils/alarmEngine';

const MATRIX_QUADRANTS = [
  { id: 'High-Important', label: 'Urgent & Important', badge: 'Do First', style: 'quadrant-urgent', text: 'text-rose-600', val: 'High' },
  { id: 'Medium-Important', label: 'Important (Scheduled)', badge: 'Plan & Focus', style: 'quadrant-important', text: 'text-amber-600', val: 'Medium' },
  { id: 'Low-Later', label: 'Low Priority / Later', badge: 'Batch Later', style: 'quadrant-eliminate', text: 'text-slate-600', val: 'Low' },
];

const MyTasks = ({ tasks, overdueTasks = [], onAddTask, onToggleTask, onDeleteTask, onUpdatePriority, onSnoozeTask }) => {
  const [view, setView] = useState('matrix');
  const [showAddModal, setShowAddModal] = useState(false);
  const [filterPriority, setFilterPriority] = useState('All');
  const [newTask, setNewTask] = useState({ title: '', subject: 'Work', priority: 'High', date: offsetDate(0), dueTime: '' });

  const filteredTasks = useMemo(() => {
    if (filterPriority === 'All') return tasks;
    return tasks.filter((t) => (t.priority || 'Medium') === filterPriority);
  }, [tasks, filterPriority]);

  const chartData = useMemo(() => {
    const counts = {};
    tasks.forEach((t) => {
      const meta = getSubjectMeta(t.subject);
      counts[meta.id] = (counts[meta.id] || 0) + 1;
    });
    return Object.entries(counts).map(([name, count]) => ({
      name,
      count,
      color: getSubjectMeta(name).color,
    }));
  }, [tasks]);

  const handleAdd = (e) => {
    e.preventDefault();
    if (!newTask.title.trim()) return;
    const dueAt = newTask.date && newTask.dueTime ? new Date(`${newTask.date}T${newTask.dueTime}:00`).toISOString() : null;
    onAddTask({
      title: newTask.title.trim(),
      subject: newTask.subject,
      priority: newTask.priority,
      date: newTask.date || offsetDate(0),
      dueTime: newTask.dueTime || '',
      dueAt,
      completed: false,
    });
    setNewTask({ title: '', subject: 'Work', priority: 'High', date: offsetDate(0), dueTime: '' });
    setShowAddModal(false);
  };

  return (
    <div className="flex flex-col gap-7 animate-in max-w-6xl">
      <header className="flex flex-wrap justify-between items-center gap-4">
        <div>
          <h1 className="text-3xl font-black text-slate-900 tracking-tight mb-1">Task Matrix</h1>
          <p className="text-sm text-slate-500 font-medium">Organize daily tasks by urgency, set alarm times, or switch to full list view.</p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => setShowAddModal(true)}
            className="btn-primary flex items-center gap-2 px-4 py-2.5 text-sm"
          >
            <Plus size={17} /> Add Task
          </button>

          <div className="view-toggle">
            <button
              type="button"
              onClick={() => setView('list')}
              className={`flex items-center gap-1.5 ${view === 'list' ? 'active' : ''}`}
            >
              <List size={15} /> List
            </button>
            <button
              type="button"
              onClick={() => setView('matrix')}
              className={`flex items-center gap-1.5 ${view === 'matrix' ? 'active' : ''}`}
            >
              <LayoutGrid size={15} /> Matrix
            </button>
          </div>
        </div>
      </header>

      {/* Quick Add Bar */}
      <form onSubmit={handleAdd} className="card p-2.5 flex flex-wrap lg:flex-nowrap gap-2.5 items-center">
        <input
          type="text"
          placeholder="Quick add daily task (press Enter)..."
          className="input-dark flex-1 min-w-[200px] border-none bg-transparent shadow-none"
          value={newTask.title}
          onChange={(e) => setNewTask({ ...newTask, title: e.target.value })}
        />
        <select
          className="input-dark w-full sm:w-36 text-xs"
          value={newTask.subject}
          onChange={(e) => setNewTask({ ...newTask, subject: e.target.value })}
        >
          {SUBJECTS.map((s) => (
            <option key={s.id} value={s.id}>{s.icon} {s.id}</option>
          ))}
        </select>
        <input
          type="time"
          aria-label="Quick alarm time"
          title="Optional alarm time"
          className="input-dark w-full sm:w-32 text-xs"
          value={newTask.dueTime}
          onChange={(e) => setNewTask({ ...newTask, dueTime: e.target.value })}
        />
        <select
          className="input-dark w-full sm:w-36 text-xs"
          value={newTask.priority}
          onChange={(e) => setNewTask({ ...newTask, priority: e.target.value })}
        >
          <option value="High">High Priority</option>
          <option value="Medium">Medium Priority</option>
          <option value="Low">Low Priority</option>
        </select>
        <button type="submit" className="btn-primary px-5 py-2.5 shrink-0 w-full sm:w-auto">
          Add
        </button>
      </form>

      <div className="flex flex-col gap-7">
        <div>
          {view === 'matrix' ? (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {MATRIX_QUADRANTS.map((q) => {
                const quadrantTasks = tasks.filter((t) => (t.priority || 'Medium') === q.val);
                return (
                  <div key={q.id} className={`card min-h-[340px] p-4 flex flex-col gap-3 min-w-0 ${q.style}`}>
                    <div className="flex justify-between items-center gap-2 pb-2 border-b border-slate-200/60 min-w-0">
                      <span className={`text-xs font-black uppercase tracking-wider truncate ${q.text}`}>{q.label}</span>
                      <span className="shrink-0 bg-white px-2 py-0.5 rounded-full text-[10px] font-bold text-slate-500 border border-slate-200">
                        {quadrantTasks.length}
                      </span>
                    </div>

                    <div className="flex-1 flex flex-col gap-2.5">
                      {quadrantTasks.length === 0 ? (
                        <div className="flex-1 flex items-center justify-center text-xs font-semibold text-slate-400">
                          No {q.val.toLowerCase()} tasks
                        </div>
                      ) : (
                        quadrantTasks.map((t) => (
                          <TaskCard
                            key={t.id}
                            task={t}
                            isOverdue={overdueTasks.some((o) => o.id === t.id)}
                            color={getSubjectMeta(t.subject).color}
                            onPriorityChange={(p) => onUpdatePriority(t.id, p)}
                            onToggle={() => onToggleTask(t.id)}
                            onSnooze={() => onSnoozeTask && onSnoozeTask(t.id, 15)}
                            onDelete={() => onDeleteTask(t.id)}
                          />
                        ))
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="flex flex-col gap-3">
              <div className="flex items-center gap-2 mb-1">
                {['All', 'High', 'Medium', 'Low'].map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setFilterPriority(p)}
                    className={`px-3 py-1 rounded-lg text-xs font-bold border transition-colors ${
                      filterPriority === p
                        ? 'bg-indigo-600 text-white border-indigo-600'
                        : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    {p}
                  </button>
                ))}
              </div>

              {filteredTasks.map((t) => {
                const subMeta = getSubjectMeta(t.subject);
                const isOverdue = overdueTasks.some((o) => o.id === t.id);
                return (
                  <div
                    key={t.id}
                    className="card group flex items-center justify-between p-4"
                    style={{ borderLeft: `5px solid ${subMeta.color}` }}
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      <button
                        type="button"
                        onClick={() => onToggleTask(t.id)}
                        className={`shrink-0 ${t.completed ? 'text-emerald-500' : 'text-slate-300 hover:text-indigo-600'}`}
                      >
                        {t.completed ? <CheckCircle2 size={22} /> : <Circle size={22} />}
                      </button>
                      <div className="min-w-0">
                        <h4 className={`text-sm sm:text-base font-bold truncate ${t.completed ? 'line-through text-slate-400' : 'text-slate-900'}`}>
                          {t.title}
                        </h4>
                        <div className="flex flex-wrap items-center gap-2 mt-1 text-xs font-semibold text-slate-500">
                          <span>{subMeta.icon} {subMeta.id}</span>
                          <span>•</span>
                          <span className={t.priority === 'High' ? 'text-rose-600 font-bold' : ''}>
                            {t.priority || 'Medium'} Priority
                          </span>
                          {t.dueTime && <span>• ⏰ {t.dueTime}</span>}
                          {isOverdue && (
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-100 text-rose-700 inline-flex items-center gap-1">
                              <BellRing size={10} /> {formatOverdueAgo(t)}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5">
                      {isOverdue && onSnoozeTask && (
                        <button
                          type="button"
                          onClick={() => onSnoozeTask(t.id, 15)}
                          className="px-2.5 py-1 rounded-lg bg-indigo-50 text-indigo-600 text-[11px] font-bold hover:bg-indigo-100"
                        >
                          Snooze 15m
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => onDeleteTask(t.id)}
                        className="opacity-100 sm:opacity-0 sm:group-hover:opacity-100 p-2 text-rose-500 hover:bg-rose-50 rounded-xl transition-all"
                      >
                        <Trash2 size={18} />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="grid md:grid-cols-2 gap-6">
          <section className="card p-6 h-72 flex flex-col">
            <h4 className="text-xs font-black uppercase tracking-widest text-slate-500 mb-5 flex items-center gap-2">
              <BarChart3 size={16} className="text-indigo-600" />
              Category Distribution
            </h4>
            <div className="flex-1 w-full min-h-0">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData}>
                  <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 10, fontWeight: 700, fill: '#64748B' }} />
                  <Tooltip
                    cursor={{ fill: 'rgba(99,102,241,0.06)' }}
                    contentStyle={{ borderRadius: '12px', border: '1px solid #E2E8F0', background: '#FFFFFF', color: '#0F172A' }}
                  />
                  <Bar dataKey="count" radius={[8, 8, 8, 8]}>
                    {chartData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </section>

          <div className="card p-6">
            <ShieldCheck className="text-indigo-600 mb-3" size={28} />
            <h3 className="text-slate-900 text-lg font-bold mb-1.5">Priority &amp; Alarm Guard</h3>
            <p className="text-slate-500 text-sm leading-relaxed">
              Add a due time to any task so StudyFlow rings an alarm and sends a notification if work remains incomplete.
            </p>
          </div>
        </div>
      </div>

      {/* Add Mission Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-[100] flex items-center justify-center p-5">
          <div className="card p-7 max-w-md w-full relative shadow-2xl">
            <button
              type="button"
              onClick={() => setShowAddModal(false)}
              className="absolute top-5 right-5 text-slate-400 hover:text-slate-700"
            >
              <X size={20} />
            </button>
            <h2 className="text-2xl font-black text-slate-900 mb-5">New Daily Task</h2>

            <form onSubmit={handleAdd} className="flex flex-col gap-4">
              <div>
                <label className="text-[11px] font-bold uppercase text-slate-500 tracking-wider block mb-1.5">
                  Task Title
                </label>
                <input
                  type="text"
                  className="input-dark"
                  value={newTask.title}
                  onChange={(e) => setNewTask({ ...newTask, title: e.target.value })}
                  placeholder="e.g. Submit expense report or solve Ch. 3"
                  autoFocus
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[11px] font-bold uppercase text-slate-500 tracking-wider block mb-1.5">
                    Priority
                  </label>
                  <select
                    className="input-dark text-sm"
                    value={newTask.priority}
                    onChange={(e) => setNewTask({ ...newTask, priority: e.target.value })}
                  >
                    <option value="High">High - Urgent</option>
                    <option value="Medium">Medium - Scheduled</option>
                    <option value="Low">Low - Later</option>
                  </select>
                </div>
                <div>
                  <label className="text-[11px] font-bold uppercase text-slate-500 tracking-wider block mb-1.5">
                    Category
                  </label>
                  <select
                    className="input-dark text-sm"
                    value={newTask.subject}
                    onChange={(e) => setNewTask({ ...newTask, subject: e.target.value })}
                  >
                    {SUBJECTS.map((s) => (
                      <option key={s.id} value={s.id}>{s.icon} {s.id}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[11px] font-bold uppercase text-slate-500 tracking-wider block mb-1.5">
                    Target Date
                  </label>
                  <input
                    type="date"
                    className="input-dark text-sm"
                    value={newTask.date}
                    onChange={(e) => setNewTask({ ...newTask, date: e.target.value })}
                  />
                </div>
                <div>
                  <label className="text-[11px] font-bold uppercase text-slate-500 tracking-wider block mb-1.5">
                    Alarm Time
                  </label>
                  <input
                    type="time"
                    className="input-dark text-sm"
                    value={newTask.dueTime}
                    onChange={(e) => setNewTask({ ...newTask, dueTime: e.target.value })}
                  />
                </div>
              </div>

              <button type="submit" className="w-full btn-primary py-3.5 text-sm font-bold mt-2">
                Add to Workspace
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

const TaskCard = ({ task, isOverdue, color, onPriorityChange, onToggle, onSnooze, onDelete }) => (
  <div
    className={`bg-white border p-3.5 rounded-xl flex flex-col gap-2 shadow-sm group/card min-w-0 overflow-hidden ${isOverdue ? 'border-rose-300' : 'border-slate-200/80'}`}
    style={{ borderLeft: `4px solid ${color}` }}
  >
    <div className="flex justify-between items-center gap-2 min-w-0">
      <span
        className="text-[10px] font-bold uppercase tracking-wider text-slate-500 truncate min-w-0 flex-1"
        title={task.subject}
      >
        {task.subject}
      </span>
      <select
        value={task.priority || 'Medium'}
        onChange={(e) => onPriorityChange(e.target.value)}
        aria-label="Task priority"
        className="shrink-0 w-[72px] bg-slate-50 border border-slate-200 rounded px-1.5 py-0.5 text-[10px] font-bold text-slate-600 outline-none cursor-pointer"
      >
        <option value="High">High</option>
        <option value="Medium">Medium</option>
        <option value="Low">Low</option>
      </select>
    </div>
    <div className="flex items-start gap-2 min-w-0">
      <button
        type="button"
        onClick={onToggle}
        className={`mt-0.5 shrink-0 ${task.completed ? 'text-emerald-500' : 'text-slate-300 hover:text-indigo-600'}`}
      >
        {task.completed ? <CheckCircle2 size={16} /> : <Circle size={16} />}
      </button>
      <p className={`text-xs font-bold leading-snug flex-1 min-w-0 break-words ${task.completed ? 'line-through text-slate-400' : 'text-slate-800'}`}>
        {task.title}
      </p>
      <button
        type="button"
        onClick={onDelete}
        aria-label="Delete task"
        className="shrink-0 opacity-100 sm:opacity-0 sm:group-hover/card:opacity-100 text-rose-500 hover:text-rose-600 p-0.5 transition-opacity"
      >
        <Trash2 size={14} />
      </button>
    </div>
    {(task.dueTime || isOverdue) && (
      <div className="flex items-center justify-between gap-2 pt-1 border-t border-slate-100 text-[10px] font-bold">
        <span className={isOverdue ? 'text-rose-600 inline-flex items-center gap-1' : 'text-slate-400 inline-flex items-center gap-1'}>
          <Clock size={10} />
          {isOverdue ? formatOverdueAgo(task) : `${task.date} ${task.dueTime}`}
        </span>
        {isOverdue && onSnooze && (
          <button type="button" onClick={onSnooze} className="text-indigo-600 hover:underline">
            Snooze 15m
          </button>
        )}
      </div>
    )}
  </div>
);

export default MyTasks;
