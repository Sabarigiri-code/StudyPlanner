import React, { useState, useEffect, useRef } from 'react';
import { Sparkles, Flame, X, Minus, Pause, Play, Plus, Volume2 } from 'lucide-react';
import { AmbientSoundEngine, playCompletionChime } from '../utils/audio';

const SOUNDS = ['Lo-Fi Pad', 'Heavy Rain', 'Silence'];

const FocusMode = ({ exit, topTask, settings, onComplete, showToast }) => {
  const defaultMins = settings?.pomodoro || 25;
  const soundsEnabled = settings?.sounds !== false;

  const [timeLeft, setTimeLeft] = useState(defaultMins * 60);
  const [isActive, setIsActive] = useState(true);
  const [ambient, setAmbient] = useState('Silence');
  const audioRef = useRef(null);

  useEffect(() => {
    audioRef.current = new AmbientSoundEngine();
    return () => {
      audioRef.current?.stop();
    };
  }, []);

  useEffect(() => {
    audioRef.current?.start(ambient);
  }, [ambient]);

  useEffect(() => {
    if (!isActive) return;
    const interval = setInterval(() => {
      setTimeLeft((prev) => (prev > 1 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(interval);
  }, [isActive]);

  useEffect(() => {
    if (timeLeft === 0 && isActive) {
      setIsActive(false);
      playCompletionChime(soundsEnabled);
      onComplete && onComplete(defaultMins, topTask?.subject || 'General');
      showToast && showToast('Deep focus session complete! +50 XP');
      exit();
    }
  }, [timeLeft, isActive, defaultMins, topTask, soundsEnabled, onComplete, showToast, exit]);

  useEffect(() => {
    const handleEsc = (e) => {
      if (e.key === 'Escape') exit();
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [exit]);

  const addTime = (minutes) => {
    setTimeLeft((prev) => Math.max(60, prev + minutes * 60));
  };

  const setManualTime = (minutes) => {
    const clamped = Math.max(1, Math.min(180, minutes));
    setTimeLeft(clamped * 60);
  };

  return (
    <div className="fixed inset-0 bg-slate-950 z-[100] flex flex-col items-center justify-between p-6 lg:p-10 select-none text-slate-50 overflow-y-auto">
      {/* Header Controls */}
      <div className="w-full max-w-6xl flex justify-between items-center border-b border-white/10 pb-4">
        <div className="flex items-center gap-3">
          <div className={`w-2.5 h-2.5 rounded-full ${isActive ? 'bg-rose-500 animate-pulse' : 'bg-slate-500'}`} />
          <span className="text-slate-300 font-bold tracking-widest uppercase text-xs">
            {isActive ? 'Deep Focus Active' : 'Paused'}
          </span>
        </div>
        <button
          type="button"
          onClick={exit}
          className="group flex items-center gap-2.5 px-4 py-2 rounded-full bg-white/5 border border-white/15 text-slate-300 hover:text-white hover:bg-rose-500/20 hover:border-rose-500/50 transition-colors font-bold uppercase tracking-wider text-[11px]"
        >
          Press ESC to exit
          <X size={14} />
        </button>
      </div>

      {/* Main Timer */}
      <div className="text-center max-w-3xl w-full flex flex-col items-center my-6">
        <div className="inline-flex items-center gap-2 px-5 py-1.5 rounded-full border border-indigo-500/30 bg-indigo-500/10 mb-6">
          <Sparkles size={15} className="text-indigo-400" />
          <p className="text-indigo-300 font-black uppercase tracking-[0.2em] text-xs">Distraction-Free Studio</p>
        </div>

        <h1 className="font-mono text-7xl sm:text-8xl lg:text-[10rem] font-black text-white leading-none tracking-tight tabular-nums mb-10">
          {String(Math.floor(timeLeft / 60)).padStart(2, '0')}:{String(timeLeft % 60).padStart(2, '0')}
        </h1>

        <div className="flex items-center gap-4 mb-8">
          <button
            type="button"
            onClick={() => addTime(-5)}
            className="w-12 h-12 rounded-full bg-slate-800 border border-slate-700 flex items-center justify-center text-slate-300 hover:text-white hover:bg-slate-700 transition-colors"
            title="Subtract 5 minutes"
          >
            <Minus size={20} />
          </button>
          <button
            type="button"
            onClick={() => setIsActive((a) => !a)}
            className={`w-16 h-16 rounded-full flex items-center justify-center text-white transition-all shadow-xl ${
              isActive ? 'bg-indigo-600 border-2 border-indigo-400' : 'bg-emerald-600 border-2 border-emerald-400'
            }`}
          >
            {isActive ? <Pause size={26} fill="currentColor" /> : <Play size={26} fill="currentColor" className="ml-0.5" />}
          </button>
          <button
            type="button"
            onClick={() => addTime(5)}
            className="w-12 h-12 rounded-full bg-slate-800 border border-slate-700 flex items-center justify-center text-slate-300 hover:text-white hover:bg-slate-700 transition-colors"
            title="Add 5 minutes"
          >
            <Plus size={20} />
          </button>
        </div>

        <div className="flex items-center gap-2 rounded-2xl bg-slate-900 border border-slate-800 p-1.5 mb-8">
          {[15, 25, 45, 60].map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setManualTime(m)}
              className="px-4 py-2 rounded-xl text-slate-400 font-bold text-xs hover:text-white hover:bg-slate-800 transition-colors"
            >
              {m}m
            </button>
          ))}
        </div>

        {/* Active Objective */}
        <div className="bg-slate-900/90 border border-slate-800 px-7 py-5 rounded-3xl w-full max-w-lg">
          <h3 className="text-indigo-400 uppercase font-black text-[10px] mb-2 tracking-[0.2em] flex justify-center items-center gap-1.5">
            <Flame size={14} className="text-rose-500" /> Active Objective
          </h3>
          <span className="inline-block px-2.5 py-0.5 rounded bg-indigo-500/20 text-indigo-300 text-[10px] font-bold uppercase tracking-wider mb-1.5">
            {topTask?.subject || 'General'}
          </span>
          <p className="text-xl sm:text-2xl font-black text-white">{topTask?.title || 'Deep Study Sprint'}</p>
        </div>
      </div>

      {/* Ambient Sound Selector */}
      <div className="flex items-center gap-2 bg-slate-900 border border-slate-800 p-1.5 rounded-2xl">
        <Volume2 size={15} className="text-slate-400 ml-2 mr-1" />
        {SOUNDS.map((s) => (
          <button
            key={s}
            type="button"
            onClick={() => setAmbient(s)}
            className={`px-3.5 py-2 text-xs font-bold uppercase tracking-wider rounded-xl transition-colors ${
              ambient === s ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white hover:bg-slate-800'
            }`}
          >
            {s}
          </button>
        ))}
      </div>
    </div>
  );
};

export default FocusMode;
