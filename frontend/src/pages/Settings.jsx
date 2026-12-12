import React, { useState } from 'react';
import {
  User, Bell, BellRing, Clock, Sun, Moon, RefreshCw, Trash2,
  AlertTriangle, CheckCircle2, Volume2, VolumeX, Sliders, Database
} from 'lucide-react';

const Settings = ({
  settings, onUpdateSettings, onResetAll, onLoadDemoData,
  notifPermission, onEnableNotifications, onTestAlarm
}) => {
  const [showReset, setShowReset] = useState(false);

  const update = (patch) => {
    onUpdateSettings({ ...settings, ...patch });
  };

  return (
    <div className="flex flex-col gap-8 animate-in max-w-4xl pb-10">
      <header className="flex items-center gap-4">
        <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-indigo-600 to-violet-600 flex items-center justify-center shadow-md shadow-indigo-500/20">
          <Sliders className="text-white" size={22} />
        </div>
        <div>
          <h1 className="text-3xl font-black text-slate-900 tracking-tight leading-none mb-1.5">Core Settings</h1>
          <p className="text-sm text-slate-500 font-medium">Personalize your profile, theme, focus duration, and workspace data.</p>
        </div>
      </header>

      <section className="card p-6 sm:p-8 flex flex-col gap-8">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-8 border-b border-slate-100">
          <div className="flex-1 max-w-md">
            <label className="flex items-center gap-2 text-[11px] font-black uppercase text-indigo-600 tracking-widest mb-2.5">
              <User size={14} /> Display Name
            </label>
            <div className="relative group">
              <input
                type="text"
                className="input-dark text-lg font-bold py-3.5 pr-24"
                value={settings.name || ''}
                onChange={(e) => update({ name: e.target.value })}
                placeholder="Enter your name"
              />
              <span className="absolute right-4 top-1/2 -translate-y-1/2 text-emerald-600 text-xs font-bold inline-flex items-center gap-1">
                <CheckCircle2 size={14} /> Saved
              </span>
            </div>
          </div>

          <div>
            <label className="flex items-center gap-2 text-[11px] font-black uppercase text-indigo-600 tracking-widest mb-2.5">
              <Sun size={14} /> Interface Theme
            </label>
            <div className="flex items-center gap-2 bg-slate-50 p-1.5 rounded-2xl border border-slate-200">
              <button
                type="button"
                onClick={() => update({ theme: 'light' })}
                className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold transition-all ${
                  settings.theme !== 'dark'
                    ? 'bg-white text-indigo-600 shadow-sm border border-slate-200'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                <Sun size={15} /> Light
              </button>
              <button
                type="button"
                onClick={() => update({ theme: 'dark' })}
                className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold transition-all ${
                  settings.theme === 'dark'
                    ? 'bg-indigo-600 text-white shadow-sm'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                <Moon size={15} /> Dark
              </button>
            </div>
          </div>
        </div>

        <div className="grid lg:grid-cols-2 gap-8">
          <div>
            <label className="flex items-center gap-2 text-[11px] font-black uppercase text-indigo-600 tracking-widest mb-3">
              <Clock size={14} /> Focus Session Duration
            </label>
            <div className="grid grid-cols-4 gap-2.5">
              {[15, 25, 45, 60].map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => update({ pomodoro: t })}
                  className={`py-4 rounded-2xl font-black transition-all border ${
                    settings.pomodoro === t
                      ? 'bg-indigo-600 text-white border-indigo-600 shadow-md shadow-indigo-500/20'
                      : 'bg-slate-50 border-slate-200 text-slate-600 hover:border-indigo-300'
                  }`}
                >
                  <span className="text-xl block leading-none mb-1">{t}</span>
                  <span className="text-[10px] uppercase tracking-widest opacity-80">MIN</span>
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="flex items-center gap-2 text-[11px] font-black uppercase text-indigo-600 tracking-widest mb-3">
              <Bell size={14} /> Completion Chime
            </label>
            <button
              type="button"
              onClick={() => update({ sounds: !settings.sounds })}
              className={`w-full flex items-center justify-between p-4 rounded-2xl border transition-colors ${
                settings.sounds ? 'bg-indigo-50/60 border-indigo-200' : 'bg-slate-50 border-slate-200'
              }`}
            >
              <div className="flex items-center gap-3.5 text-left">
                <div className={`p-2.5 rounded-xl ${settings.sounds ? 'bg-indigo-100 text-indigo-600' : 'bg-slate-200 text-slate-500'}`}>
                  {settings.sounds ? <Volume2 size={20} /> : <VolumeX size={20} />}
                </div>
                <div>
                  <span className="block font-bold text-sm text-slate-900">Timer Alert Chime</span>
                  <span className="block text-xs text-slate-500">Play gentle harmonic chime on finish</span>
                </div>
              </div>
              <div className={`w-12 h-7 rounded-full p-1 transition-colors flex items-center ${settings.sounds ? 'bg-indigo-600' : 'bg-slate-300'}`}>
                <div className={`bg-white w-5 h-5 rounded-full shadow-sm transition-transform ${settings.sounds ? 'translate-x-5' : 'translate-x-0'}`} />
              </div>
            </button>
          </div>
        </div>
      </section>

      {/* Incomplete Task Alarms & OS Notifications */}
      <section className="card p-6 sm:p-8 flex flex-col gap-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-rose-50 text-rose-600">
              <BellRing size={20} />
            </div>
            <div>
              <h2 className="text-base font-black text-slate-900">Incomplete Task Alarms &amp; Notifications</h2>
              <p className="text-xs text-slate-500 font-medium">
                Automatically rings an alarm and sends notifications whenever a task passes its due time without completion.
              </p>
            </div>
          </div>
          {onTestAlarm && (
            <button type="button" onClick={onTestAlarm} className="btn-ghost text-xs font-bold inline-flex items-center gap-1.5">
              <Volume2 size={14} className="text-rose-600" /> Test Alarm Sound
            </button>
          )}
        </div>

        <div className="grid md:grid-cols-3 gap-4">
          <button
            type="button"
            onClick={() => update({ alarmSound: settings.alarmSound === false })}
            className={`p-4 rounded-2xl border text-left flex items-center justify-between gap-3 transition-colors ${
              settings.alarmSound !== false ? 'bg-indigo-50/60 border-indigo-200' : 'bg-slate-50 border-slate-200'
            }`}
          >
            <div>
              <p className="text-sm font-bold text-slate-900">Alarm Sound</p>
              <p className="text-xs text-slate-500">{settings.alarmSound !== false ? 'Repeating chime ON' : 'Muted'}</p>
            </div>
            <div className={`w-11 h-6 rounded-full p-0.5 flex items-center ${settings.alarmSound !== false ? 'bg-indigo-600 justify-end' : 'bg-slate-300 justify-start'}`}>
              <div className="bg-white w-5 h-5 rounded-full shadow-sm" />
            </div>
          </button>

          <div className="p-4 rounded-2xl border border-slate-200 bg-slate-50 flex items-center justify-between gap-3">
            <div>
              <p className="text-sm font-bold text-slate-900">OS Notifications</p>
              <p className="text-xs text-slate-500">
                {notifPermission === 'granted'
                  ? 'Allowed in browser'
                  : notifPermission === 'denied'
                  ? 'Blocked in browser'
                  : 'Click to allow desktop/mobile alerts'}
              </p>
            </div>
            {notifPermission !== 'granted' && notifPermission !== 'unsupported' && onEnableNotifications && (
              <button type="button" onClick={onEnableNotifications} className="btn-primary px-3 py-1.5 text-xs">
                Enable
              </button>
            )}
          </div>

          <div className="p-4 rounded-2xl border border-slate-200 bg-slate-50 flex items-center justify-between gap-3">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={Boolean(settings.dailyCheckInEnabled)}
                onChange={(e) => update({ dailyCheckInEnabled: e.target.checked })}
                className="w-4 h-4 accent-indigo-600"
              />
              <div>
                <p className="text-sm font-bold text-slate-900">Daily Check-In</p>
                <p className="text-xs text-slate-500">Alarm if tasks undone by:</p>
              </div>
            </label>
            <input
              type="time"
              value={settings.dailyCheckInTime || '20:00'}
              onChange={(e) => update({ dailyCheckInTime: e.target.value })}
              className="input-dark w-auto text-xs py-1.5 px-2"
            />
          </div>
        </div>
      </section>

      {/* Workspace Data Management */}
      <section className="card p-6 sm:p-7 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="p-3 rounded-2xl bg-indigo-50 text-indigo-600">
            <Database size={22} />
          </div>
          <div>
            <h3 className="text-base font-bold text-slate-900">Restore Sample Workspace Data</h3>
            <p className="text-xs text-slate-500 font-medium">
              Populates sample daily tasks, schedule items, exams, and activity logs.
            </p>
          </div>
        </div>
        <button type="button" onClick={onLoadDemoData} className="btn-ghost text-xs font-bold whitespace-nowrap">
          Load Sample Data
        </button>
      </section>

      {/* Danger Zone */}
      <section className="card p-6 sm:p-7 border-l-8 border-l-rose-500 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="p-3 rounded-2xl bg-rose-50 text-rose-600">
            <RefreshCw size={22} />
          </div>
          <div>
            <h3 className="text-base font-bold text-rose-900">Clear Workspace Data</h3>
            <p className="text-xs text-slate-500 font-medium">
              Removes local tasks, exams, timetable, and XP metrics from this browser.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setShowReset(true)}
          className="px-5 py-3 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold inline-flex items-center gap-2 transition-colors whitespace-nowrap"
        >
          <Trash2 size={15} /> Reset System
        </button>
      </section>

      {showReset && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-[100] flex items-center justify-center p-5">
          <div className="card p-8 text-center max-w-md w-full shadow-2xl">
            <div className="w-16 h-16 bg-rose-50 rounded-full flex items-center justify-center mx-auto mb-5 text-rose-600">
              <AlertTriangle size={30} />
            </div>
            <h2 className="text-2xl font-black mb-2 text-slate-900">Reset all local data?</h2>
            <p className="text-sm text-slate-500 mb-7 font-medium">
              All local tasks, exams, classes, and XP history will be cleared and you will return to the landing screen.
            </p>
            <div className="flex gap-3">
              <button type="button" onClick={() => setShowReset(false)} className="flex-1 btn-ghost">
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowReset(false);
                  onResetAll();
                }}
                className="flex-1 py-3 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-sm"
              >
                Confirm Reset
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Settings;
