import { offsetDate } from '../data/studyDefaults';

let alarmCtx = null;
let alarmLoopId = null;

const getAudioContext = () => {
  if (typeof window === 'undefined') return null;
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return null;
  if (!alarmCtx || alarmCtx.state === 'closed') {
    alarmCtx = new Ctx();
  }
  if (alarmCtx.state === 'suspended') {
    alarmCtx.resume().catch(() => {});
  }
  return alarmCtx;
};

const playDualTone = (ctx, freqA = 880, freqB = 1046.5, duration = 0.22) => {
  const now = ctx.currentTime;
  [0, 0.28].forEach((offset, idx) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(idx === 0 ? freqA : freqB, now + offset);
    gain.gain.setValueAtTime(0.001, now + offset);
    gain.gain.exponentialRampToValueAtTime(0.24, now + offset + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.001, now + offset + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now + offset);
    osc.stop(now + offset + duration + 0.02);
  });
};

export const playAlarmPulseOnce = () => {
  try {
    const ctx = getAudioContext();
    if (!ctx) return false;
    playDualTone(ctx, 880, 1174.66, 0.22);
    return true;
  } catch {
    return false;
  }
};

export const startAlarmRingtone = () => {
  stopAlarmRingtone();
  playAlarmPulseOnce();
  alarmLoopId = setInterval(() => {
    playAlarmPulseOnce();
  }, 1600);
};

export const stopAlarmRingtone = () => {
  if (alarmLoopId) {
    clearInterval(alarmLoopId);
    alarmLoopId = null;
  }
};

export const getNotificationPermissionStatus = () => {
  if (typeof window === 'undefined' || !('Notification' in window)) return 'unsupported';
  return window.Notification.permission;
};

export const requestBrowserNotificationPermission = async () => {
  if (typeof window === 'undefined' || !('Notification' in window)) return 'unsupported';
  try {
    if (window.Notification.permission === 'granted') return 'granted';
    return await window.Notification.requestPermission();
  } catch {
    return 'denied';
  }
};

export const sendBrowserNotification = ({ title, body, tag = 'studyflow-alarm', onClick }) => {
  if (typeof window === 'undefined' || !('Notification' in window)) return null;
  if (window.Notification.permission !== 'granted') return null;
  try {
    const notif = new window.Notification(title, {
      body,
      tag,
      requireInteraction: true,
    });
    if (onClick) {
      notif.onclick = () => {
        window.focus();
        onClick();
        notif.close();
      };
    }
    return notif;
  } catch {
    return null;
  }
};

export const resolveTaskDueMs = (task) => {
  if (!task) return NaN;
  if (task.dueAt) {
    const ms = new Date(task.dueAt).getTime();
    if (!Number.isNaN(ms)) return ms;
  }
  if (task.date && /^\d{2}:\d{2}$/.test(task.dueTime || '')) {
    const ms = new Date(`${task.date}T${task.dueTime}:00`).getTime();
    if (!Number.isNaN(ms)) return ms;
  }
  if (task.date && /^\d{4}-\d{2}-\d{2}$/.test(task.date)) {
    const todayStr = offsetDate(0);
    if (task.date < todayStr) {
      // Past-day task with no specific hour is overdue at end of that day
      const ms = new Date(`${task.date}T23:59:59`).getTime();
      if (!Number.isNaN(ms)) return ms;
    }
  }
  return NaN;
};

export const getOverdueIncompleteTasks = (tasks = [], nowMs = Date.now()) => {
  const rank = { High: 3, Medium: 2, Low: 1 };
  return tasks
    .filter((t) => {
      if (!t || t.completed || t.reminderEnabled === false) return false;
      const dueMs = resolveTaskDueMs(t);
      return !Number.isNaN(dueMs) && dueMs <= nowMs;
    })
    .sort((a, b) => {
      const pDiff = (rank[b.priority] || 0) - (rank[a.priority] || 0);
      if (pDiff !== 0) return pDiff;
      return resolveTaskDueMs(a) - resolveTaskDueMs(b);
    });
};

export const formatOverdueAgo = (task, nowMs = Date.now()) => {
  const dueMs = resolveTaskDueMs(task);
  if (Number.isNaN(dueMs)) return 'Overdue';
  const diffMin = Math.max(0, Math.floor((nowMs - dueMs) / 60000));
  if (diffMin < 1) return 'Due just now';
  if (diffMin < 60) return `${diffMin}m overdue`;
  const hrs = Math.floor(diffMin / 60);
  if (hrs < 24) return `${hrs}h ${diffMin % 60}m overdue`;
  const days = Math.floor(hrs / 24);
  return `${days}d overdue`;
};
