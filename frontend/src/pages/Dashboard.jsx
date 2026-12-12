import React, { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  CheckCircle2, Circle, Trash2, Plus, Sparkles, Brain,
  Trophy, TrendingUp, Calendar, ArrowRight, Clock, BellRing
} from 'lucide-react';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts';
import { SUBJECTS, getSubjectMeta, calculateStudyStreak, offsetDate } from '../data/studyDefaults';
import { formatOverdueAgo } from '../utils/alarmEngine';

const MOOD_EMOJIS = [
  { emoji: '😴', label: 'Tired' },
  { emoji: '😐', label: 'Neutral' },
  { emoji: '🙂', label: 'Good' },
  { emoji: '🤩', label: 'Motivated' },
  { emoji: '🔥', label: 'Locked In' },
];

const Dashboard = ({
  xp, tasks, overdueTasks = [], onAddTask, onToggleTask, onDeleteTask,
  onSnoozeTask, onTestAlarm, notifPermission, onEnableNotifications,
  user, exams = [], activities = []
}) => {
  const navigate = useNavigate();
  const [mood, setMood] = useState(() => localStorage.getItem('mood') || null);
  const [showMood, setShowMood] = useState(false);

  const greeting = useMemo(() => {
    const hour = new Date().getHours();
    return hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';
  }, []);

  const streak = useMemo(() => calculateStudyStreak(activities), [activities]);

  const completedCount = useMemo(() => tasks.filter((t) => t.completed).length, [tasks]);
  const winRate = useMemo(
    () => (tasks.length > 0 ? Math.round((completedCount / tasks.length) * 100) : 0),
    [tasks.length, completedCount]
  );

  // Dynamic study recommendations computed from actual exams and pending tasks
  const studyCoach = useMemo(() => {
    const todayStr = offsetDate(0);
    const upcomingExams = [...exams]
      .filter((e) => e.date >= todayStr)
      .sort((a, b) => a.date.localeCompare(b.date));

    const nearestExam = upcomingExams[0];
    let headline = 'Add your daily work, personal errands, or study goals with a due time to get real-time alarms if incomplete.';
    if (overdueTasks.length > 0) {
      headline = `${overdueTasks.length} incomplete task${overdueTasks.length > 1 ? 's are' : ' is'} past due (${overdueTasks[0].title}). Complete or snooze to silence alarms.`;
    } else if (nearestExam) {
      const diffDays = Math.max(
        0,
        Math.ceil((new Date(nearestExam.date) - new Date(todayStr)) / (1000 * 60 * 60 * 24))
      );
      const topics = nearestExam.topics || [];
      const doneTopics = topics.filter((tp) => tp.done).length;
      headline =
        diffDays === 0
          ? `${nearestExam.title} is today (${doneTopics}/${topics.length} topics checked).`
          : `Next upcoming milestone: ${nearestExam.title} in ${diffDays} day${diffDays === 1 ? '' : 's'} (${doneTopics}/${topics.length} topics checked).`;
    }

    const pending = tasks.filter((t) => !t.completed);
    const priorityRank = { High: 3, Medium: 2, Low: 1 };
    const typeRank = { Deadline: 3, Exam: 3, Assignment: 2, 'Daily Goal': 2, Revision: 1 };

    const recommended = [...pending]
      .sort((a, b) => {
        const aOv = overdueTasks.some((o) => o.id === a.id) ? 1 : 0;
        const bOv = overdueTasks.some((o) => o.id === b.id) ? 1 : 0;
        if (bOv !== aOv) return bOv - aOv;
        const pDiff = (priorityRank[b.priority] || 0) - (priorityRank[a.priority] || 0);
        if (pDiff !== 0) return pDiff;
        return (typeRank[b.type] || 0) - (typeRank[a.type] || 0);
      })
      .slice(0, 3);

    return { headline, recommended, nearestExam };
  }, [exams, tasks, overdueTasks]);

  // Subject breakdown of completed tasks for Recharts donut
  const chartData = useMemo(() => {
    const counts = {};
    tasks
      .filter((t) => t.completed)
      .forEach((t) => {
        const meta = getSubjectMeta(t.subject);
        counts[meta.id] = (counts[meta.id] || 0) + 1;
      });
    return Object.entries(counts).map(([name, value]) => ({
      name,
      value,
      color: getSubjectMeta(name).color,
    }));
  }, [tasks]);

  const handleMood = (m) => {
    setMood(m.emoji);
    localStorage.setItem('mood', m.emoji);
    localStorage.setItem('moodCheckedToday', new Date().toDateString());
    setShowMood(false);
  };

  return (
    <div className="flex flex-col gap-7 max-w-5xl animate-in">
      {/* Mood Picker Modal (On Demand) */}
      {showMood && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-[100] flex items-center justify-center p-5">
          <div className="card p-8 sm:p-10 text-center max-w-md w-full shadow-2xl">
            <h2 className="text-2xl font-black mb-2 text-slate-900">How is your energy today?</h2>
            <p className="text-sm text-slate-500 mb-7 font-medium">Logging your check-in helps tune your sprint pace.</p>
            <div className="flex justify-between gap-2 mb-6">
              {MOOD_EMOJIS.map((m) => (
                <button
                  type="button"
                  onClick={() => handleMood(m)}
                  key={m.label}
                  className="flex flex-col items-center gap-1.5 p-2.5 rounded-2xl hover:bg-slate-100 transition-colors"
                >
                  <span className="text-3xl">{m.emoji}</span>
                  <span className="text-[10px] font-bold text-slate-500">{m.label}</span>
                </button>
              ))}
            </div>
            <button type="button" onClick={() => setShowMood(false)} className="btn-ghost text-xs px-4 py-2">
              Close
            </button>
          </div>
        </div>
      )}

      {/* Top Header */}
      <div className="flex flex-wrap justify-between items-end gap-4">
        <div>
          <h1 className="text-3xl font-black text-slate-900 tracking-tight">
            {greeting}, {user?.name || 'there'}
          </h1>
          <p className="text-sm text-slate-500 font-medium mt-0.5">
            {new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })} • {tasks.length - completedCount} pending task{tasks.length - completedCount === 1 ? '' : 's'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {notifPermission !== 'granted' && notifPermission !== 'unsupported' && onEnableNotifications && (
            <button
              type="button"
              onClick={onEnableNotifications}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-indigo-50 border border-indigo-200 text-indigo-700 text-xs font-bold hover:bg-indigo-100 transition-colors"
            >
              <BellRing size={14} />
              Enable Task Alarms
            </button>
          )}
          <button
            type="button"
            onClick={() => setShowMood(true)}
            className="inline-flex items-center gap-3 px-4 py-2 bg-white rounded-full border border-slate-200 shadow-sm hover:border-indigo-300 transition-colors"
            title="Update daily energy check-in"
          >
            <span className="text-lg">{mood || '🙂'}</span>
            <div className="w-px h-4 bg-slate-200" />
            <span className="text-sm font-bold text-slate-700">{streak} day streak 🔥</span>
          </button>
        </div>
      </div>

      {/* Overdue Incomplete Work Alarm Strip */}
      {overdueTasks.length > 0 && (
        <div className="card p-4 sm:p-5 border-2 border-rose-300 bg-rose-50/70 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-rose-600 text-white flex items-center justify-center shrink-0">
              <BellRing size={19} />
            </div>
            <div>
              <p className="text-xs font-black uppercase tracking-wider text-rose-700">
                Incomplete Task Alarm • {overdueTasks.length} Overdue
              </p>
              <p className="text-sm font-bold text-slate-900">
                {overdueTasks[0].title} ({formatOverdueAgo(overdueTasks[0])})
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {onSnoozeTask && (
              <button
                type="button"
                onClick={() => onSnoozeTask(overdueTasks[0].id, 15)}
                className="btn-ghost px-3 py-2 text-xs font-bold bg-white"
              >
                Snooze 15m
              </button>
            )}
            {onTestAlarm && (
              <button
                type="button"
                onClick={onTestAlarm}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold transition-colors"
              >
                View Alarm
              </button>
            )}
          </div>
        </div>
      )}

      {/* Dynamic Daily Assistant */}
      <section className="card p-6 sm:p-7 relative overflow-hidden">
        <div className="absolute -right-4 -bottom-4 opacity-[0.04] pointer-events-none">
          <Brain size={150} className="text-indigo-600" />
        </div>
        <div className="relative z-10 flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <div className="p-1.5 bg-indigo-600 rounded-lg text-white">
                <Sparkles size={15} />
              </div>
              <span className="text-xs font-black uppercase tracking-widest text-indigo-600">
                Smart Daily Assistant
              </span>
            </div>
            {onTestAlarm && (
              <button
                type="button"
                onClick={onTestAlarm}
                className="text-xs font-bold text-indigo-600 hover:text-indigo-700 inline-flex items-center gap-1"
              >
                <BellRing size={13} /> Test Task Alarm
              </button>
            )}
          </div>

          <p className="text-sm text-slate-600 font-medium">{studyCoach.headline}</p>

          <div>
            <h3 className="text-base font-bold text-slate-900 mb-2.5">Top priorities next:</h3>
            {studyCoach.recommended.length === 0 ? (
              <p className="text-sm text-emerald-600 font-semibold">
                All current tasks are completed! Add a task below or start a focus sprint.
              </p>
            ) : (
              <div className="flex flex-wrap gap-2.5">
                {studyCoach.recommended.map((item, i) => (
                  <div
                    key={item.id}
                    className="flex items-center gap-2.5 bg-slate-50 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold text-slate-700 border border-slate-200"
                  >
                    <span className="w-5 h-5 bg-indigo-600 text-white flex items-center justify-center rounded-full text-[10px] font-black">
                      {i + 1}
                    </span>
                    <span className="truncate max-w-[230px]">{item.title}</span>
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-white border border-slate-200 text-slate-500">
                      {item.priority}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

      <div className="grid lg:grid-cols-3 gap-7">
        {/* Main Focus Agenda */}
        <div className="lg:col-span-2 flex flex-col gap-5">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-black text-slate-900 tracking-tight">Focus Agenda</h2>
            <button
              type="button"
              onClick={() => navigate('/tasks')}
              className="text-xs font-bold text-indigo-600 hover:text-indigo-700"
            >
              Open Priority Matrix →
            </button>
          </div>

          <TaskInput onAdd={onAddTask} />

            <div className="flex flex-col gap-3">
            {tasks.length === 0 ? (
              <div className="card p-10 text-center text-slate-400 font-medium text-sm">
                No tasks yet. Add your first daily task or goal above to get started.
              </div>
            ) : (
              tasks.map((t) => {
                const subMeta = getSubjectMeta(t.subject);
                const isOverdue = overdueTasks.some((o) => o.id === t.id);
                return (
                  <div
                    key={t.id}
                    className={`card group flex items-center justify-between gap-3 p-4 transition-colors ${isOverdue ? 'border-rose-300' : 'hover:border-indigo-200'}`}
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      <button
                        type="button"
                        onClick={() => onToggleTask(t.id)}
                        aria-label={t.completed ? 'Mark incomplete' : 'Mark complete'}
                        className={`shrink-0 transition-colors ${t.completed ? 'text-emerald-500' : 'text-slate-300 hover:text-indigo-600'}`}
                      >
                        {t.completed ? <CheckCircle2 size={24} /> : <Circle size={24} />}
                      </button>
                      <div className="min-w-0">
                        <h4 className={`text-sm sm:text-base font-bold truncate ${t.completed ? 'line-through text-slate-400' : 'text-slate-800'}`}>
                          {t.title}
                        </h4>
                        <div className="flex flex-wrap items-center gap-2 mt-1.5">
                          <span
                            className="px-2 py-0.5 rounded-full text-[10px] font-bold text-white"
                            style={{ backgroundColor: subMeta.color }}
                          >
                            {subMeta.icon} {subMeta.id}
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold text-white ${
                              t.priority === 'High' ? 'bg-rose-500' : t.priority === 'Medium' ? 'bg-amber-500' : 'bg-emerald-500'
                            }`}
                          >
                            {t.priority || 'Medium'}
                          </span>
                          {t.date && (
                            <span className="inline-flex items-center gap-1 text-[11px] text-slate-500 font-medium">
                              <Calendar size={11} />
                              {t.date}{t.dueTime ? ` • ${t.dueTime}` : ''}
                            </span>
                          )}
                          {isOverdue && (
                            <>
                              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-100 text-rose-700 inline-flex items-center gap-1">
                                <BellRing size={10} /> {formatOverdueAgo(t)}
                              </span>
                              {onSnoozeTask && (
                                <button
                                  type="button"
                                  onClick={() => onSnoozeTask(t.id, 15)}
                                  className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-indigo-50 text-indigo-700 hover:bg-indigo-100"
                                >
                                  Snooze 15m
                                </button>
                              )}
                            </>
                          )}
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => onDeleteTask(t.id)}
                      aria-label="Delete task"
                      className="opacity-100 sm:opacity-0 sm:group-hover:opacity-100 p-2 text-rose-500 hover:bg-rose-50 rounded-xl transition-all shrink-0"
                    >
                      <Trash2 size={17} />
                    </button>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Session Intel Right Column */}
        <div className="flex flex-col gap-5">
          <h2 className="text-xl font-black text-slate-900 tracking-tight">Session Intel</h2>

          <div className="card p-5 flex flex-col gap-4">
            <SummaryStat icon={<CheckCircle2 className="text-emerald-500" size={20} />} label="Tasks Done" val={`${completedCount}/${tasks.length}`} />
            <SummaryStat icon={<TrendingUp className="text-indigo-600" size={20} />} label="Completion Rate" val={`${winRate}%`} />
            <SummaryStat icon={<Trophy className="text-amber-500" size={20} />} label="Total XP" val={`${xp} XP`} />
            <SummaryStat
              icon={<Clock className="text-blue-500" size={20} />}
              label="Time Logged"
              val={`${Math.round((activities.reduce((sum, a) => sum + (a.minutes || 0), 0) / 60) * 10) / 10} hrs`}
            />
          </div>

          <div className="card p-5 flex flex-col items-center h-64">
            <h4 className="text-[11px] font-black uppercase tracking-widest text-indigo-600 mb-2 self-start">
              Completed by Category
            </h4>
            <div className="w-full h-full flex items-center justify-center">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={chartData.length > 0 ? chartData : [{ name: 'No completed tasks', value: 1, color: '#E2E8F0' }]}
                    innerRadius={48}
                    outerRadius={68}
                    paddingAngle={4}
                    dataKey="value"
                    stroke="none"
                  >
                    {(chartData.length > 0 ? chartData : [{ color: '#E2E8F0' }]).map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  {chartData.length > 0 && <Tooltip />}
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

const TaskInput = ({ onAdd }) => {
  const [title, setTitle] = useState('');
  const [subject, setSubject] = useState('Work');
  const [priority, setPriority] = useState('Medium');
  const [date, setDate] = useState(() => offsetDate(0));
  const [dueTime, setDueTime] = useState('');

  const setAlarmInMinutes = (mins) => {
    const d = new Date(Date.now() + mins * 60000);
    setDate(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`);
    setDueTime(`${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`);
  };

  const submit = (e) => {
    e.preventDefault();
    if (!title.trim()) return;
    const dueAt = date && dueTime ? new Date(`${date}T${dueTime}:00`).toISOString() : null;
    onAdd({ title: title.trim(), subject, priority, date, dueTime, dueAt, completed: false });
    setTitle('');
    setDueTime('');
  };

  return (
    <form onSubmit={submit} className="card p-3.5 flex flex-col gap-3">
      <div className="flex gap-2.5">
        <input
          type="text"
          placeholder="Add a daily task, work item, errand, or study goal..."
          className="input-dark flex-1 bg-slate-50"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
        />
        <button type="submit" className="btn-primary px-4 flex items-center justify-center shrink-0" title="Add task">
          <Plus size={20} />
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-2 px-0.5">
        {SUBJECTS.slice(0, 6).map((sub) => (
          <button
            key={sub.id}
            type="button"
            onClick={() => setSubject(sub.id)}
            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-bold border transition-colors ${
              subject === sub.id
                ? 'bg-indigo-50 border-indigo-400 text-indigo-700'
                : 'border-transparent text-slate-500 hover:bg-slate-100'
            }`}
          >
            <span>{sub.icon}</span>
            <span>{sub.id}</span>
          </button>
        ))}
        <select
          aria-label="More categories"
          value={subject}
          onChange={(e) => setSubject(e.target.value)}
          className="text-xs font-bold text-slate-600 bg-slate-50 border border-slate-200 rounded-lg px-2 py-1 outline-none cursor-pointer"
        >
          {SUBJECTS.map((s) => (
            <option key={s.id} value={s.id}>{s.icon} {s.id}</option>
          ))}
        </select>

        <div className="ml-auto flex flex-wrap items-center gap-2">
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            aria-label="Due date"
            className="text-xs font-semibold text-slate-600 bg-slate-50 border border-slate-200 rounded-lg px-2 py-1 outline-none"
          />
          <input
            type="time"
            value={dueTime}
            onChange={(e) => setDueTime(e.target.value)}
            aria-label="Alarm due time"
            title="Set alarm time if incomplete"
            className="text-xs font-semibold text-slate-600 bg-slate-50 border border-slate-200 rounded-lg px-2 py-1 outline-none"
          />
          <button
            type="button"
            onClick={() => setAlarmInMinutes(1)}
            title="Set alarm for 1 minute from now"
            className="text-[11px] font-bold text-indigo-600 bg-indigo-50 hover:bg-indigo-100 rounded-lg px-2 py-1 transition-colors"
          >
            +1m Alarm
          </button>
          <select
            className="text-xs font-bold text-slate-600 bg-slate-50 border border-slate-200 rounded-lg px-2 py-1 outline-none cursor-pointer"
            value={priority}
            onChange={(e) => setPriority(e.target.value)}
          >
            <option value="High">High Priority</option>
            <option value="Medium">Medium Priority</option>
            <option value="Low">Low Priority</option>
          </select>
        </div>
      </div>
    </form>
  );
};

const SummaryStat = ({ icon, label, val }) => (
  <div className="flex items-center gap-3.5">
    <div className="p-2.5 bg-slate-50 border border-slate-100 rounded-xl">{icon}</div>
    <div>
      <p className="text-[10px] font-black uppercase text-slate-400 tracking-wider leading-none mb-1">{label}</p>
      <p className="text-lg font-black text-slate-900 tracking-tight leading-none">{val}</p>
    </div>
  </div>
);

export default Dashboard;
