import React, { useState, useEffect, useRef } from 'react';
import { Play, Pause, RotateCcw, BookOpen, Flame } from 'lucide-react';
import { SUBJECTS } from '../data/studyDefaults';
import { playCompletionChime } from '../utils/audio';

const QuantumTimer = ({ settings, onComplete, sessionsToday = 0 }) => {
  const focusMins = settings?.pomodoro || 25;
  const shortMins = settings?.shortBreak || 5;
  const longMins = settings?.longBreak || 15;
  const soundsEnabled = settings?.sounds !== false;

  const [timerMode, setTimerMode] = useState('focus');
  const [timeLeft, setTimeLeft] = useState(focusMins * 60);
  const [totalTime, setTotalTime] = useState(focusMins * 60);
  const [isActive, setIsActive] = useState(false);
  const [focusSubject, setFocusSubject] = useState(SUBJECTS[0].id);

  // Sync focus duration if user changes Pomodoro length in Settings while idle
  const prevFocusMins = useRef(focusMins);
  useEffect(() => {
    if (prevFocusMins.current !== focusMins) {
      prevFocusMins.current = focusMins;
      if (timerMode === 'focus' && !isActive) {
        setTimeLeft(focusMins * 60);
        setTotalTime(focusMins * 60);
      }
    }
  }, [focusMins, timerMode, isActive]);

  useEffect(() => {
    if (!isActive) return;
    const interval = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [isActive]);

  useEffect(() => {
    if (timeLeft === 0 && isActive) {
      setIsActive(false);
      playCompletionChime(soundsEnabled);

      if (timerMode === 'focus') {
        onComplete && onComplete(focusMins, focusSubject);
        setTimerMode('shortBreak');
        setTimeLeft(shortMins * 60);
        setTotalTime(shortMins * 60);
      } else {
        setTimerMode('focus');
        setTimeLeft(focusMins * 60);
        setTotalTime(focusMins * 60);
      }
    }
  }, [timeLeft, isActive, timerMode, focusMins, shortMins, soundsEnabled, focusSubject, onComplete]);

  const changeMode = (mode) => {
    setIsActive(false);
    setTimerMode(mode);
    const mins = mode === 'focus' ? focusMins : mode === 'shortBreak' ? shortMins : longMins;
    setTimeLeft(mins * 60);
    setTotalTime(mins * 60);
  };

  const formatTime = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  const circumference = 2 * Math.PI * 100;
  const dashOffset = totalTime > 0 ? circumference * (1 - timeLeft / totalTime) : 0;

  return (
    <div className="card p-6 flex flex-col items-center">
      <div className="flex items-center justify-between w-full mb-5">
        <h4 className="text-[11px] font-black uppercase tracking-[0.18em] text-indigo-600">
          Pomodoro Studio
        </h4>
        <span className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-600 bg-amber-50 px-2.5 py-0.5 rounded-full">
          <Flame size={12} /> {sessionsToday} today
        </span>
      </div>

      <div className="flex gap-1.5 mb-6 bg-slate-50 p-1 rounded-xl border border-slate-100 w-full">
        <button
          type="button"
          onClick={() => changeMode('focus')}
          className={`flex-1 py-2 rounded-lg text-[10px] font-black uppercase tracking-wider transition-colors ${
            timerMode === 'focus' ? 'bg-indigo-600 text-white shadow-sm' : 'text-slate-500 hover:text-slate-800'
          }`}
        >
          Focus ({focusMins}m)
        </button>
        <button
          type="button"
          onClick={() => changeMode('shortBreak')}
          className={`flex-1 py-2 rounded-lg text-[10px] font-black uppercase tracking-wider transition-colors ${
            timerMode === 'shortBreak' ? 'bg-emerald-600 text-white shadow-sm' : 'text-slate-500 hover:text-slate-800'
          }`}
        >
          Break ({shortMins}m)
        </button>
        <button
          type="button"
          onClick={() => changeMode('longBreak')}
          className={`flex-1 py-2 rounded-lg text-[10px] font-black uppercase tracking-wider transition-colors ${
            timerMode === 'longBreak' ? 'bg-emerald-600 text-white shadow-sm' : 'text-slate-500 hover:text-slate-800'
          }`}
        >
          Long ({longMins}m)
        </button>
      </div>

      <div className="relative inline-flex items-center justify-center mb-6 w-52 h-52">
        <svg className="absolute w-full h-full -rotate-90" viewBox="0 0 224 224">
          <circle cx="112" cy="112" r="100" stroke="#E2E8F0" strokeWidth="11" fill="none" />
          <circle
            cx="112"
            cy="112"
            r="100"
            stroke={timerMode === 'focus' ? '#6366F1' : '#10B981'}
            strokeWidth="11"
            fill="none"
            strokeDasharray={circumference}
            strokeDashoffset={dashOffset}
            strokeLinecap="round"
            style={{ transition: 'stroke-dashoffset 0.5s linear' }}
          />
        </svg>
        <div className="relative text-center pointer-events-none">
          <div className="font-mono text-5xl font-black text-slate-900 tracking-tight tabular-nums">
            {formatTime(timeLeft)}
          </div>
          <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400 mt-1">
            {timerMode === 'focus' ? focusSubject : 'Recovery'}
          </p>
        </div>
      </div>

      <div className="flex gap-3 w-full mb-5">
        <button
          type="button"
          onClick={() => setIsActive((a) => !a)}
          className={`flex-1 py-3.5 rounded-2xl flex justify-center items-center gap-2 font-bold text-sm text-white transition-all shadow-md ${
            timerMode === 'focus'
              ? 'bg-indigo-600 hover:bg-indigo-700 shadow-indigo-500/25'
              : 'bg-emerald-600 hover:bg-emerald-700 shadow-emerald-500/25'
          }`}
        >
          {isActive ? <Pause size={18} fill="currentColor" /> : <Play size={18} fill="currentColor" />}
          {isActive ? 'Pause' : 'Start'}
        </button>
        <button
          type="button"
          onClick={() => {
            setIsActive(false);
            setTimeLeft(totalTime);
          }}
          aria-label="Reset timer"
          className="w-12 bg-slate-50 hover:bg-slate-100 text-slate-600 rounded-2xl flex items-center justify-center transition-colors border border-slate-200"
        >
          <RotateCcw size={18} />
        </button>
      </div>

      <div className="w-full bg-slate-50 rounded-2xl p-3.5 border border-slate-100 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs font-bold text-slate-600">
          <BookOpen size={15} className="text-indigo-600" />
          <span>Logging to:</span>
        </div>
        <select
          value={focusSubject}
          onChange={(e) => setFocusSubject(e.target.value)}
          className="text-xs font-bold text-slate-800 bg-white border border-slate-200 rounded-lg px-2.5 py-1 outline-none cursor-pointer"
        >
          {SUBJECTS.map((s) => (
            <option key={s.id} value={s.id}>{s.id}</option>
          ))}
        </select>
      </div>
    </div>
  );
};

export default QuantumTimer;
