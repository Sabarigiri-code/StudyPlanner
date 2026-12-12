import React, { useState, useMemo } from 'react';
import { Activity, Clock, Flame, Award, Plus, Trash2, BookOpen } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import { SUBJECTS, getSubjectMeta, calculateStudyStreak, offsetDate } from '../data/studyDefaults';

const Activities = ({ activities = [], setActivities, showToast, onEarnXp }) => {
  const [filterSubject, setFilterSubject] = useState('All');
  const [form, setForm] = useState({
    subject: 'Work',
    minutes: 45,
    type: 'Focus Sprint',
    note: '',
  });

  const totalMinutes = useMemo(
    () => activities.reduce((sum, a) => sum + (Number(a.minutes) || 0), 0),
    [activities]
  );
  const streak = useMemo(() => calculateStudyStreak(activities), [activities]);

  const topSubject = useMemo(() => {
    const map = {};
    activities.forEach((a) => {
      const m = getSubjectMeta(a.subject).id;
      map[m] = (map[m] || 0) + (Number(a.minutes) || 0);
    });
    const entries = Object.entries(map).sort((a, b) => b[1] - a[1]);
    return entries[0]?.[0] || 'None yet';
  }, [activities]);

  // Past 7 days bar chart data
  const weeklyData = useMemo(() => {
    const days = [];
    for (let i = 6; i >= 0; i--) {
      const d = offsetDate(-i);
      const label = new Date(`${d}T00:00:00`).toLocaleDateString('en-US', { weekday: 'short' });
      const mins = activities
        .filter((a) => a.date === d)
        .reduce((s, a) => s + (Number(a.minutes) || 0), 0);
      days.push({ day: label, minutes: mins });
    }
    return days;
  }, [activities]);

  const subjectBreakdown = useMemo(() => {
    const map = {};
    activities.forEach((a) => {
      const id = getSubjectMeta(a.subject).id;
      map[id] = (map[id] || 0) + (Number(a.minutes) || 0);
    });
    return Object.entries(map).map(([name, minutes]) => ({
      name,
      minutes,
      color: getSubjectMeta(name).color,
    }));
  }, [activities]);

  const filteredLog = useMemo(() => {
    const sorted = [...activities].sort((a, b) => (b.date || '').localeCompare(a.date || ''));
    if (filterSubject === 'All') return sorted;
    return sorted.filter((a) => getSubjectMeta(a.subject).id === filterSubject);
  }, [activities, filterSubject]);

  const handleLog = (e) => {
    e.preventDefault();
    const mins = Math.max(5, Math.min(360, Number(form.minutes) || 25));
    const entry = {
      id: `act-${Date.now()}`,
      date: offsetDate(0),
      subject: form.subject,
      minutes: mins,
      type: form.type,
      note: form.note.trim() || `${form.subject} focus block`,
    };
    setActivities((prev) => [entry, ...prev]);
    onEarnXp && onEarnXp(Math.max(10, Math.round(mins / 2)));
    showToast && showToast(`Logged ${mins} min of ${form.subject}!`);
    setForm({ subject: form.subject, minutes: 45, type: 'Focus Sprint', note: '' });
  };

  const deleteActivity = (id) => {
    setActivities((prev) => prev.filter((a) => a.id !== id));
  };

  return (
    <div className="flex flex-col gap-7 max-w-6xl pb-10 animate-in">
      <header>
        <h1 className="text-3xl font-black text-slate-900 tracking-tight mb-1">Activities Ledger</h1>
        <p className="text-sm text-slate-500 font-medium">
          Track focus hours across daily categories, monitor streaks, and log manual or timed sprints.
        </p>
      </header>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard icon={<Clock className="text-indigo-600" size={20} />} label="Total Focus Time" value={`${(totalMinutes / 60).toFixed(1)} hrs`} />
        <StatCard icon={<Flame className="text-amber-500" size={20} />} label="Active Streak" value={`${streak} day${streak === 1 ? '' : 's'}`} />
        <StatCard icon={<Activity className="text-emerald-600" size={20} />} label="Sessions Logged" value={activities.length} />
        <StatCard icon={<Award className="text-violet-600" size={20} />} label="Top Category" value={topSubject} />
      </div>

      {/* Charts */}
      <div className="grid lg:grid-cols-2 gap-6">
        <section className="card p-6 h-72 flex flex-col">
          <h3 className="text-xs font-black uppercase tracking-widest text-slate-500 mb-4">
            Last 7 Days (Minutes Focused)
          </h3>
          <div className="flex-1 min-h-0">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={weeklyData}>
                <XAxis dataKey="day" axisLine={false} tickLine={false} tick={{ fontSize: 11, fontWeight: 700, fill: '#64748B' }} />
                <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: '#94A3B8' }} width={32} />
                <Tooltip contentStyle={{ borderRadius: '12px', border: '1px solid #E2E8F0' }} />
                <Bar dataKey="minutes" fill="#6366F1" radius={[8, 8, 8, 8]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="card p-6 h-72 flex flex-col">
          <h3 className="text-xs font-black uppercase tracking-widest text-slate-500 mb-4">
            Minutes by Category
          </h3>
          <div className="flex-1 min-h-0">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={subjectBreakdown}>
                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 10, fontWeight: 700, fill: '#64748B' }} />
                <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: '#94A3B8' }} width={32} />
                <Tooltip contentStyle={{ borderRadius: '12px', border: '1px solid #E2E8F0' }} />
                <Bar dataKey="minutes" radius={[8, 8, 8, 8]}>
                  {subjectBreakdown.map((entry, idx) => (
                    <Cell key={idx} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>

      {/* Log Session Form */}
      <form onSubmit={handleLog} className="card p-5 grid sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end">
        <div>
          <label className="text-[10px] font-black uppercase text-slate-400 block mb-1">Category</label>
          <select
            className="input-dark text-sm"
            value={form.subject}
            onChange={(e) => setForm({ ...form, subject: e.target.value })}
          >
            {SUBJECTS.map((s) => (
              <option key={s.id} value={s.id}>{s.id}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="text-[10px] font-black uppercase text-slate-400 block mb-1">Minutes</label>
          <input
            type="number"
            min="5"
            max="360"
            className="input-dark text-sm"
            value={form.minutes}
            onChange={(e) => setForm({ ...form, minutes: e.target.value })}
          />
        </div>
        <div>
          <label className="text-[10px] font-black uppercase text-slate-400 block mb-1">Session Type</label>
          <select
            className="input-dark text-sm"
            value={form.type}
            onChange={(e) => setForm({ ...form, type: e.target.value })}
          >
            <option>Focus Sprint</option>
            <option>Lab Session</option>
            <option>Exam Prep</option>
            <option>Revision</option>
          </select>
        </div>
        <div>
          <label className="text-[10px] font-black uppercase text-slate-400 block mb-1">Topic / Notes</label>
          <input
            type="text"
            placeholder="What did you cover?"
            className="input-dark text-sm"
            value={form.note}
            onChange={(e) => setForm({ ...form, note: e.target.value })}
          />
        </div>
        <button type="submit" className="btn-primary py-3 inline-flex items-center justify-center gap-2 text-sm">
          <Plus size={16} /> Log Session
        </button>
      </form>

      {/* Activity Ledger */}
      <section className="card p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <h3 className="text-base font-black text-slate-900">Recent Study History</h3>
          <select
            value={filterSubject}
            onChange={(e) => setFilterSubject(e.target.value)}
            className="input-dark w-auto text-xs py-1.5"
          >
            <option value="All">All Subjects</option>
            {SUBJECTS.map((s) => (
              <option key={s.id} value={s.id}>{s.id}</option>
            ))}
          </select>
        </div>

        <div className="space-y-2.5">
          {filteredLog.length === 0 ? (
            <p className="text-sm text-slate-400 py-6 text-center">No study sessions logged yet.</p>
          ) : (
            filteredLog.map((act) => {
              const meta = getSubjectMeta(act.subject);
              return (
                <div key={act.id} className="flex items-center justify-between gap-3 p-3.5 rounded-2xl bg-slate-50/70 border border-slate-100">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-9 h-9 rounded-xl flex items-center justify-center text-white font-bold shrink-0" style={{ backgroundColor: meta.color }}>
                      <BookOpen size={16} />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-slate-800 truncate">{act.note}</p>
                      <p className="text-xs text-slate-500 font-medium">
                        {act.date} • {meta.id} • {act.type}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <span className="badge badge-purple">{act.minutes} min</span>
                    <button
                      type="button"
                      onClick={() => deleteActivity(act.id)}
                      className="text-slate-400 hover:text-rose-600 p-1"
                      aria-label="Delete session"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </section>
    </div>
  );
};

const StatCard = ({ icon, label, value }) => (
  <div className="card p-5 flex items-center gap-3.5">
    <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100">{icon}</div>
    <div>
      <p className="text-[10px] font-black uppercase tracking-wider text-slate-400 mb-0.5">{label}</p>
      <p className="text-lg font-black text-slate-900 leading-none">{value}</p>
    </div>
  </div>
);

export default Activities;
