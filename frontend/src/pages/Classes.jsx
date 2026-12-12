import React, { useState, useMemo } from 'react';
import { Book, Plus, Trash2, Clock, MapPin, User } from 'lucide-react';
import { SUBJECTS, getSubjectMeta } from '../data/studyDefaults';

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const DAY_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

const Classes = ({ classes = [], setClasses, showToast }) => {
  const todayDay = DAY_SHORT[new Date().getDay()];
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({
    name: '',
    code: '',
    subject: 'Computer Science',
    day: 'Mon',
    startTime: '09:00',
    endTime: '10:30',
    room: '',
    instructor: '',
  });

  const classesByDay = useMemo(() => {
    const grouped = {};
    DAYS.forEach((d) => {
      grouped[d] = classes
        .filter((c) => c.day === d)
        .sort((a, b) => a.startTime.localeCompare(b.startTime));
    });
    return grouped;
  }, [classes]);

  const handleAdd = (e) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    setClasses((prev) => [
      ...prev,
      {
        id: `cls-${Date.now()}`,
        name: form.name.trim(),
        code: form.code.trim() || 'COURSE',
        subject: form.subject,
        day: form.day,
        startTime: form.startTime,
        endTime: form.endTime,
        room: form.room.trim() || 'TBA',
        instructor: form.instructor.trim() || 'Faculty',
      },
    ]);
    showToast && showToast('Class added to weekly timetable');
    setForm({ name: '', code: '', subject: 'Computer Science', day: 'Mon', startTime: '09:00', endTime: '10:30', room: '', instructor: '' });
    setShowForm(false);
  };

  const deleteClass = (id) => {
    setClasses((prev) => prev.filter((c) => c.id !== id));
    showToast && showToast('Class removed');
  };

  return (
    <div className="flex flex-col gap-7 max-w-6xl pb-10 animate-in">
      <header className="flex flex-wrap justify-between items-center gap-4">
        <div>
          <h1 className="text-3xl font-black text-slate-900 tracking-tight mb-1">Class Timetable</h1>
          <p className="text-sm text-slate-500 font-medium">
            Your recurring weekly lectures, labs, and room assignments ({classes.length} sessions/week).
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowForm((s) => !s)}
          className="btn-primary inline-flex items-center gap-2 text-sm px-4 py-2.5"
        >
          <Plus size={17} /> {showForm ? 'Close' : 'Add Class'}
        </button>
      </header>

      {showForm && (
        <form onSubmit={handleAdd} className="card p-6 grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="sm:col-span-2">
            <label className="text-[11px] font-bold uppercase text-slate-500 block mb-1">Course Name</label>
            <input
              type="text"
              required
              placeholder="e.g. Computer Networks"
              className="input-dark text-sm"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
            />
          </div>
          <div>
            <label className="text-[11px] font-bold uppercase text-slate-500 block mb-1">Code</label>
            <input
              type="text"
              placeholder="e.g. CS305"
              className="input-dark text-sm"
              value={form.code}
              onChange={(e) => setForm({ ...form, code: e.target.value })}
            />
          </div>
          <div>
            <label className="text-[11px] font-bold uppercase text-slate-500 block mb-1">Subject</label>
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
            <label className="text-[11px] font-bold uppercase text-slate-500 block mb-1">Day</label>
            <select
              className="input-dark text-sm"
              value={form.day}
              onChange={(e) => setForm({ ...form, day: e.target.value })}
            >
              {DAYS.map((d) => (
                <option key={d} value={d}>{d}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-[11px] font-bold uppercase text-slate-500 block mb-1">Start</label>
            <input
              type="time"
              className="input-dark text-sm"
              value={form.startTime}
              onChange={(e) => setForm({ ...form, startTime: e.target.value })}
            />
          </div>
          <div>
            <label className="text-[11px] font-bold uppercase text-slate-500 block mb-1">End</label>
            <input
              type="time"
              className="input-dark text-sm"
              value={form.endTime}
              onChange={(e) => setForm({ ...form, endTime: e.target.value })}
            />
          </div>
          <div>
            <label className="text-[11px] font-bold uppercase text-slate-500 block mb-1">Room / Instructor</label>
            <input
              type="text"
              placeholder="CS-102"
              className="input-dark text-sm"
              value={form.room}
              onChange={(e) => setForm({ ...form, room: e.target.value })}
            />
          </div>
          <div className="sm:col-span-2 lg:col-span-4 flex justify-end">
            <button type="submit" className="btn-primary px-6 py-2.5 text-sm">
              Save to Timetable
            </button>
          </div>
        </form>
      )}

      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {DAYS.map((day) => {
          const dayClasses = classesByDay[day] || [];
          const isToday = day === todayDay;
          return (
            <div key={day} className={`card p-5 flex flex-col gap-3.5 ${isToday ? 'border-indigo-400 ring-2 ring-indigo-500/15' : ''}`}>
              <div className="flex items-center justify-between pb-2.5 border-b border-slate-100">
                <div className="flex items-center gap-2">
                  <Book size={16} className={isToday ? 'text-indigo-600' : 'text-slate-400'} />
                  <h3 className="text-base font-black text-slate-900">{day}</h3>
                </div>
                {isToday ? (
                  <span className="badge badge-purple">Today</span>
                ) : (
                  <span className="text-xs font-bold text-slate-400">{dayClasses.length} class{dayClasses.length === 1 ? '' : 'es'}</span>
                )}
              </div>

              {dayClasses.length === 0 ? (
                <div className="py-8 text-center text-xs font-semibold text-slate-400">
                  No lectures scheduled
                </div>
              ) : (
                <div className="flex flex-col gap-3">
                  {dayClasses.map((cls) => {
                    const meta = getSubjectMeta(cls.subject);
                    return (
                      <div
                        key={cls.id}
                        className="p-3.5 rounded-2xl bg-slate-50/80 border border-slate-100 group relative"
                        style={{ borderLeft: `4px solid ${meta.color}` }}
                      >
                        <div className="flex items-center justify-between gap-2 mb-1">
                          <span className="text-[10px] font-black uppercase tracking-wider" style={{ color: meta.color }}>
                            {cls.code} • {meta.id}
                          </span>
                          <button
                            type="button"
                            onClick={() => deleteClass(cls.id)}
                            className="opacity-100 sm:opacity-0 sm:group-hover:opacity-100 text-slate-400 hover:text-rose-600"
                            aria-label="Remove class"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                        <h4 className="text-sm font-bold text-slate-900 mb-2">{cls.name}</h4>
                        <div className="flex flex-wrap gap-3 text-[11px] font-medium text-slate-500">
                          <span className="inline-flex items-center gap-1"><Clock size={12} /> {cls.startTime}–{cls.endTime}</span>
                          <span className="inline-flex items-center gap-1"><MapPin size={12} /> {cls.room}</span>
                          {cls.instructor && <span className="inline-flex items-center gap-1"><User size={12} /> {cls.instructor}</span>}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default Classes;
