import React, { useState } from 'react';
import { Sparkles, ArrowRight, ArrowLeft, Mail, Lock, User, CheckCircle2, Eye, EyeOff, Zap } from 'lucide-react';
import { INITIAL_SETTINGS, safeJSONParse } from '../data/studyDefaults';
import { registerUserInApi, loginUserInApi } from '../services/taskApi';

const Login = ({ onLogin, onBackToLanding, onDemoLaunch }) => {
  const [isRegistering, setIsRegistering] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showRecoveryHint, setShowRecoveryHint] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [formData, setFormData] = useState({ name: '', email: '', password: '' });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    const email = formData.email.trim();
    const password = formData.password;
    const name = formData.name.trim();

    if (!email || !password.trim()) {
      setErrorMsg('Please enter both your email and password.');
      return;
    }
    if (password.length < 4) {
      setErrorMsg('Password must be at least 4 characters long.');
      return;
    }
    if (isRegistering && !name) {
      setErrorMsg('Please enter your full name to personalize your planner.');
      return;
    }

    setSubmitting(true);
    const result = isRegistering
      ? await registerUserInApi({ name, email, password })
      : await loginUserInApi({ email, password });
    setSubmitting(false);

    if (!result.ok && !result.offline) {
      setErrorMsg(result.message);
      return;
    }

    const existingSettings = safeJSONParse('settings', INITIAL_SETTINGS);
    const resolvedName = result.user?.name || (isRegistering ? name : existingSettings.name || email.split('@')[0]);
    const resolvedEmail = result.user?.email || email;

    localStorage.setItem(
      'settings',
      JSON.stringify({
        ...INITIAL_SETTINGS,
        ...existingSettings,
        name: resolvedName,
        email: resolvedEmail,
      })
    );
    onLogin(result.user || { name: resolvedName, email: resolvedEmail });
  };

  return (
    <div className="min-h-screen gradient-bg flex flex-col items-center justify-center p-5 sm:p-8 text-[var(--text-primary)]">
      <div className="w-full max-w-[980px] mb-4 flex items-center justify-between">
        <button
          type="button"
          onClick={onBackToLanding}
          className="inline-flex items-center gap-2 text-sm font-semibold text-slate-600 hover:text-indigo-600 transition-colors"
        >
          <ArrowLeft size={16} />
          Back to Landing Page
        </button>
        <button
          type="button"
          onClick={() => onDemoLaunch()}
          className="inline-flex items-center gap-1.5 text-xs font-bold px-3.5 py-2 rounded-xl bg-indigo-50 text-indigo-600 hover:bg-indigo-100 transition-colors"
        >
          <Zap size={14} />
          1-Click Instant Demo
        </button>
      </div>

      <div className="w-full max-w-[980px] card overflow-hidden flex flex-col md:flex-row shadow-xl animate-in">
        {/* Brand Side */}
        <div className="w-full md:w-1/2 bg-slate-50 p-10 lg:p-14 flex flex-col justify-center border-b md:border-b-0 md:border-r border-slate-100">
          <div className="flex items-center gap-3 mb-7">
            <div className="bg-gradient-to-r from-indigo-600 to-violet-600 p-3 rounded-2xl shadow-md shadow-indigo-500/20 inline-flex">
              <Sparkles size={26} className="text-white" />
            </div>
            <div>
              <h1 className="text-2xl font-black tracking-tight text-slate-900 leading-none">StudyFlow</h1>
              <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-indigo-600">Daily Task OS</span>
            </div>
          </div>

          <h2 className="text-2xl lg:text-3xl font-black text-slate-900 tracking-tight mb-3">
            Your calm command center for work, life, and learning.
          </h2>
          <p className="text-slate-600 font-medium text-sm leading-relaxed mb-8">
            Track daily tasks, receive real-time alarms on incomplete deadlines, organize your calendar, and run deep focus sprints with real persistence.
          </p>

          <div className="flex flex-col gap-3">
            <Feature text="Built-in Overdue Task Alarms & OS Notifications" />
            <Feature text="Smart Calendar, Priority Matrix & Kanban Board" />
            <Feature text="Pomodoro Focus Studio + MongoDB Account Sync" />
          </div>
        </div>

        {/* Form Side */}
        <div className="w-full md:w-1/2 p-10 lg:p-14 flex flex-col justify-center bg-white">
          <div className="mb-7">
            <h2 className="text-2xl sm:text-3xl font-black tracking-tight mb-1.5 text-slate-900">
              {isRegistering ? 'Create your free account' : 'Welcome back'}
            </h2>
            <p className="text-sm text-slate-500 font-medium">
              {isRegistering ? 'Set up your personal daily task & alarm workspace.' : 'Sign in to access your tasks, alarms, calendar, and focus timer.'}
            </p>
          </div>

          {errorMsg && (
            <div className="mb-4 px-4 py-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold">
              {errorMsg}
            </div>
          )}

          {showRecoveryHint && (
            <div className="mb-4 px-4 py-3 rounded-xl bg-indigo-50 border border-indigo-200 text-indigo-800 text-xs font-medium">
              Accounts are stored in MongoDB (<code className="font-mono font-bold">studyplanner.users</code>). Click <strong>Create an account</strong> below to register your email &amp; password, or click <strong>1-Click Instant Demo</strong> above.
            </div>
          )}

          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            {isRegistering && (
              <InputField
                icon={<User size={18} />}
                type="text"
                placeholder="Full Name (e.g., Alex Morgan)"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              />
            )}

            <InputField
              icon={<Mail size={18} />}
              type="email"
              placeholder="Email Address (e.g., alex@example.com)"
              value={formData.email}
              onChange={(e) => setFormData({ ...formData, email: e.target.value })}
            />

            <div className="relative">
              <div className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400">
                <Lock size={18} />
              </div>
              <input
                type={showPassword ? 'text' : 'password'}
                placeholder="Password (min. 4 characters)"
                value={formData.password}
                onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl py-3.5 pl-11 pr-11 text-slate-800 font-semibold text-sm focus:bg-white focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10 transition-all outline-none"
                required
              />
              <button
                type="button"
                onClick={() => setShowPassword((s) => !s)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
              >
                {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
              </button>
            </div>

            {!isRegistering && (
              <div className="text-right">
                <button
                  type="button"
                  onClick={() => setShowRecoveryHint((v) => !v)}
                  className="text-xs font-bold text-indigo-600 hover:text-indigo-700"
                >
                  Need login help?
                </button>
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full btn-primary py-3.5 text-sm font-bold mt-1 flex items-center justify-center gap-2 group disabled:opacity-60"
            >
              {submitting
                ? isRegistering ? 'Creating account...' : 'Signing in...'
                : isRegistering ? 'Create Workspace' : 'Sign In to StudyFlow'}
              <ArrowRight size={17} className="group-hover:translate-x-1 transition-transform" />
            </button>
          </form>

          <div className="mt-6 text-center">
            <p className="text-sm font-medium text-slate-500">
              {isRegistering ? 'Already have a profile?' : 'New to StudyFlow?'}
              <button
                type="button"
                onClick={() => {
                  setIsRegistering((r) => !r);
                  setErrorMsg('');
                }}
                className="ml-2 font-bold text-indigo-600 hover:text-indigo-700 underline decoration-indigo-200 underline-offset-4"
              >
                {isRegistering ? 'Sign in here' : 'Create an account'}
              </button>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

const InputField = ({ icon, ...rest }) => (
  <div className="relative">
    <div className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400">{icon}</div>
    <input
      className="w-full bg-slate-50 border border-slate-200 rounded-xl py-3.5 pl-11 pr-4 text-slate-800 font-semibold text-sm focus:bg-white focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10 transition-all outline-none"
      required
      {...rest}
    />
  </div>
);

const Feature = ({ text }) => (
  <div className="flex items-center gap-3 bg-white p-3 rounded-xl border border-slate-200/70 shadow-sm">
    <div className="bg-indigo-50 text-indigo-600 p-1.5 rounded-lg shrink-0">
      <CheckCircle2 size={15} />
    </div>
    <span className="text-xs font-bold text-slate-700">{text}</span>
  </div>
);

export default Login;
