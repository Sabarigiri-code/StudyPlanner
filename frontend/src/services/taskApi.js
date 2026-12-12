const API_ROOT = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '');
const API_BASE = `${API_ROOT}/api/tasks`;
const AUTH_BASE = `${API_ROOT}/api/auth`;

export const isMongoId = (id) => typeof id === 'string' && /^[a-f0-9]{24}$/i.test(id);

const fetchWithTimeout = async (url, options = {}, timeoutMs = 4000) => {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      ...options,
      signal: controller.signal,
      headers: {
        'Content-Type': 'application/json',
        ...(options.headers || {}),
      },
    });
    return res;
  } finally {
    clearTimeout(timer);
  }
};

export const normalizeTask = (task) => ({
  ...task,
  id: task._id || task.id || `local-${Date.now()}`,
  priority: task.priority || 'Medium',
  status: task.completed ? 'done' : (task.status || 'queued'),
  type: task.type || 'Revision',
  date: task.date || new Date().toISOString().slice(0, 10),
  dueTime: task.dueTime || '',
  dueAt: task.dueAt || null,
  reminderEnabled: task.reminderEnabled !== undefined ? Boolean(task.reminderEnabled) : true,
  completed: Boolean(task.completed),
});

export const checkApiHealth = async () => {
  try {
    const res = await fetchWithTimeout(`${API_ROOT}/api/health`, {}, 2000);
    if (!res.ok) return { online: false, database: 'disconnected' };
    const data = await res.json();
    return { online: true, database: data.database || 'connected' };
  } catch {
    return { online: false, database: 'offline' };
  }
};

export const fetchTasksFromApi = async () => {
  try {
    const res = await fetchWithTimeout(API_BASE, {}, 3000);
    if (!res.ok) return null;
    const data = await res.json();
    if (!Array.isArray(data)) return null;
    return data.map(normalizeTask);
  } catch {
    return null;
  }
};

export const createTaskInApi = async (task) => {
  try {
    const res = await fetchWithTimeout(API_BASE, {
      method: 'POST',
      body: JSON.stringify({
        title: task.title,
        subject: task.subject,
        date: task.date || new Date().toISOString().slice(0, 10),
        dueTime: task.dueTime || '',
        dueAt: task.dueAt || null,
        reminderEnabled: task.reminderEnabled !== undefined ? Boolean(task.reminderEnabled) : true,
        priority: task.priority || 'Medium',
        status: task.status || 'queued',
        type: task.type || 'Revision',
        completed: Boolean(task.completed),
      }),
    });
    if (!res.ok) return null;
    const saved = await res.json();
    return normalizeTask(saved);
  } catch {
    return null;
  }
};

export const updateTaskInApi = async (id, updates) => {
  if (!isMongoId(id)) return null;
  try {
    const res = await fetchWithTimeout(`${API_BASE}/${id}`, {
      method: 'PUT',
      body: JSON.stringify(updates),
    });
    if (!res.ok) return null;
    const updated = await res.json();
    return normalizeTask(updated);
  } catch {
    return null;
  }
};

export const deleteTaskInApi = async (id) => {
  if (!isMongoId(id)) return false;
  try {
    const res = await fetchWithTimeout(`${API_BASE}/${id}`, { method: 'DELETE' });
    return res.ok;
  } catch {
    return false;
  }
};

const submitAuthRequest = async (action, payload) => {
  try {
    const res = await fetchWithTimeout(`${AUTH_BASE}/${action}`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }, 5000);
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      return {
        ok: false,
        offline: res.status === 503 || res.status >= 500,
        message: data.message || 'Authentication failed',
      };
    }
    return { ok: true, user: data.user };
  } catch {
    return { ok: false, offline: true, message: 'Backend offline' };
  }
};

export const registerUserInApi = (payload) => submitAuthRequest('register', payload);

export const loginUserInApi = (payload) => submitAuthRequest('login', payload);
