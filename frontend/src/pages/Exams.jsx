import React, { useState, useMemo } from 'react';
import { Target, Plus, Trash2, CheckCircle2, Circle, MapPin, Clock, Calendar } from 'lucide-react';
import { SUBJECTS, getSubjectMeta, offsetDate } from '../data/studyDefaults';

const Exams = ({ exams = [], setExams, showToast }) => {
  const todayStr = offsetDate(0);
  const [showForm, setShowForm] = useState(false);
  const [newTopicText, setNewTopicText] = useState({});
  const [form, setForm] = useState({
    title: '',
    subject: 'Physics',
    date: offsetDate(7),
    time: '09:00',
    location: 'Main Hall',
    topicsRaw: '',
  });

  const sortedExams = useMemo(
    () => [...exams].sort((a, b) => a.date.localeCompare(b.date)),
    [exams]
  );

  const getDaysLeft = (dateStr) => {
    const diff = Math.ceil((new Date(dateStr) - new Date(todayStr)) / (1000 * 60 * 60 * 24));
    return diff;
  };

  const handleAddExam = (e) => {
    e.preventDefault();
    if (!form.title.trim()) return;
    const topics = form.topicsRaw
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
      .map((name, idx) => ({ id: `tp-${Date.now()}-${idx}`, name, done: false }));

    const created = {
      id: `exam-${Date.now()}`,
      title: form.title.trim(),
      subject: form.subject,
      date: form.date,
      time: form.time,
      location: form.location.trim() || 'TBA',
      topics: topics.length > 0 ? topics : [{ id: `tp-${Date.now()}`, name: 'Full Syllabus Review', done: false }],
    };
    setExams((prev) => [...prev, created]);
    showToast && showToast('Exam added to countdown tracker');
    setForm({ title: '', subject: 'Physics', date: offsetDate(7), time: '09:00', location: 'Main Hall', topicsRaw: '' });
    setShowForm(false);
  };

  const toggleTopic = (examId, topicId) => {
    setExams((prev) =>
      prev.map((ex) => {
        if (ex.id !== examId) return ex;
        return {
          ...ex,
          topics: (ex.topics || []).map((t) => (t.id === topicId ? { ...t, done: !t.done } : t)),
        };
      })
    );
  };

  const addTopic = (examId) => {
    const text = (newTopicText[examId] || '').trim();
    if (!text) return;
    setExams((prev) =>
      prev.map((ex) => {
        if (ex.id !== examId) return ex;
        return {
          ...ex,
          topics: [...(ex.topics || []), { id: `tp-${Date.now()}`, name: text, done: false }],
        };
      })
    );
    setNewTopicText((prev) => ({ ...prev, [examId]: '' }));
  };

  const deleteExam = (examId) => {
    setExams((prev) => prev.filter((ex) => ex.id !== examId));
    showToast && showToast('Exam removed');
  };

  return (
    <div className="flex flex-col gap-7 max-w-5xl pb-10 animate-in">
      <header className="flex flex-wrap justify-between items-center gap-4">
        <div>
          <h1 className="text-3xl font-black text-slate-900 tracking-tight mb-1">Exam Center</h1>
          <p className="text-sm text-slate-500 font-medium">
            Track countdowns and check off syllabus topics to measure exam readiness.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowForm((s) => !s)}
          className="btn-primary inline-flex items-center gap-2 text-sm px-4 py-2.5"
        >
          <Plus size={17} /> {showForm ? 'Close Form' : 'Add Exam'}
        </button>
      </header>

      {showForm && (
        <form onSubmit={handleAddExam} className="card p-6 grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <div className="sm:col-span-2 lg:col-span-2">
            <label className="text-[11px] font-bold uppercase text-slate-500 block mb-1">Exam Title</label>
            <input
              type="text"
              required
              placeholder="e.g. Operating Systems Final"
              className="input-dark text-sm"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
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
            <label className="text-[11px] font-bold uppercase text-slate-500 block mb-1">Date</label>
            <input
              type="date"
              required
              className="input-dark text-sm"
              value={form.date}
              onChange={(e) => setForm({ ...form, date: e.target.value })}
            />
          </div>
          <div>
            <label className="text-[11px] font-bold uppercase text-slate-500 block mb-1">Time</label>
            <input
              type="time"
              className="input-dark text-sm"
              value={form.time}
              onChange={(e) => setForm({ ...form, time: e.target.value })}
            />
          </div>
          <div>
            <label className="text-[11px] font-bold uppercase text-slate-500 block mb-1">Room / Location</label>
            <input
              type="text"
              placeholder="Hall A - 102"
              className="input-dark text-sm"
              value={form.location}
              onChange={(e) => setForm({ ...form, location: e.target.value })}
            />
          </div>
          <div className="sm:col-span-2 lg:col-span-3">
            <label className="text-[11px] font-bold uppercase text-slate-500 block mb-1">
              Syllabus Topics (comma-separated)
            </label>
            <input
              type="text"
              placeholder="e.g. Processes & Threads, Deadlocks, Virtual Memory"
              className="input-dark text-sm"
              value={form.topicsRaw}
              onChange={(e) => setForm({ ...form, topicsRaw: e.target.value })}
            />
          </div>
          <div className="sm:col-span-2 lg:col-span-3 flex justify-end">
            <button type="submit" className="btn-primary px-6 py-2.5 text-sm">
              Save Exam
            </button>
          </div>
        </form>
      )}

      {sortedExams.length === 0 ? (
        <div className="card p-12 text-center text-slate-400 font-medium">
          No upcoming exams scheduled. Click <strong>Add Exam</strong> to start tracking countdowns.
        </div>
      ) : (
        <div className="grid md:grid-cols-2 gap-6">
          {sortedExams.map((ex) => {
            const meta = getSubjectMeta(ex.subject);
            const daysLeft = getDaysLeft(ex.date);
            const topics = ex.topics || [];
            const doneCount = topics.filter((t) => t.done).length;
            const mastery = topics.length > 0 ? Math.round((doneCount / topics.length) * 100) : 0;

            return (
              <div key={ex.id} className="card p-6 flex flex-col gap-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <span
                      className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold text-white mb-2"
                      style={{ backgroundColor: meta.color }}
                    >
                      {meta.icon} {meta.id}
                    </span>
                    <h3 className="text-lg font-black text-slate-900 leading-snug">{ex.title}</h3>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <span
                      className={`badge ${
                        daysLeft < 0 ? 'badge-green' : daysLeft <= 5 ? 'badge-rose' : 'badge-amber'
                      }`}
                    >
                      {daysLeft < 0 ? 'Completed' : daysLeft === 0 ? 'Today' : `${daysLeft}d left`}
                    </span>
                    <button
                      type="button"
                      onClick={() => deleteExam(ex.id)}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50"
                      aria-label="Delete exam"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                </div>

                <div className="flex flex-wrap gap-4 text-xs font-semibold text-slate-500">
                  <span className="inline-flex items-center gap-1"><Calendar size={13} /> {ex.date}</span>
                  <span className="inline-flex items-center gap-1"><Clock size={13} /> {ex.time}</span>
                  <span className="inline-flex items-center gap-1"><MapPin size={13} /> {ex.location}</span>
                </div>

                {/* Mastery Bar */}
                <div>
                  <div className="flex justify-between text-xs font-bold mb-1.5">
                    <span className="text-slate-500 flex items-center gap-1">
                      <Target size={13} className="text-indigo-600" /> Syllabus Mastery
                    </span>
                    <span className="text-indigo-600">{doneCount}/{topics.length} ({mastery}%)</span>
                  </div>
                  <div className="w-full h-2 xp-bar-bg">
                    <div className="xp-bar-fill" style={{ width: `${mastery}%` }} />
                  </div>
                </div>

                {/* Topics Checklist */}
                <div className="space-y-1.5 pt-1">
                  {topics.map((tp) => (
                    <button
                      key={tp.id}
                      type="button"
                      onClick={() => toggleTopic(ex.id, tp.id)}
                      className="w-full text-left flex items-center gap-2.5 p-2 rounded-xl hover:bg-slate-50 transition-colors"
                    >
                      {tp.done ? (
                        <CheckCircle2 size={16} className="text-emerald-500 shrink-0" />
                      ) : (
                        <Circle size={16} className="text-slate-300 shrink-0" />
                      )}
                      <span className={`text-xs font-semibold ${tp.done ? 'line-through text-slate-400' : 'text-slate-700'}`}>
                        {tp.name}
                      </span>
                    </button>
                  ))}
                </div>

                {/* Add Topic */}
                <div className="flex gap-2 pt-2 border-t border-slate-100">
                  <input
                    type="text"
                    placeholder="Add syllabus topic..."
                    className="input-dark text-xs py-1.5"
                    value={newTopicText[ex.id] || ''}
                    onChange={(e) => setNewTopicText((prev) => ({ ...prev, [ex.id]: e.target.value }))}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        addTopic(ex.id);
                      }
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => addTopic(ex.id)}
                    className="btn-ghost text-xs px-3 py-1.5 font-bold"
                  >
                    Add
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default Exams;
