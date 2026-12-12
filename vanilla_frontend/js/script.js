// =====================================================================
// StudyFlow – Full Application JavaScript
// =====================================================================

// ---- STATE ----
const state = {
  tasks:    [],
  sessions: [],
  notes:    [],
  settings: { name:'Alex Student', pomoDuration:25, shortBreak:5, longBreak:15, sound:true, accentColor:'#6366f1' },
  timer:    { interval:null, seconds:0, total:0, running:false, sessions:0, streakDays:0 },
  weekOffset: 0,
  currentPage: 'dashboard',
  selectedSessionColor: '#6366f1',
  selectedNoteColor: '#f8fafc',
  editingNoteId: null,
  noteCategory: 'all',
};

// ======================================================================
// BOOT
// ======================================================================
document.addEventListener('DOMContentLoaded', () => {
  initAuth(); // Auth runs first — launches app only after login
});

function bootApp() {
  loadFromStorage();
  initTheme();
  initNavigation();
  initDateTime();
  initDashboard();
  initTaskManager();
  initPomodoroTimer();
  initSchedule();
  initFullTaskManager();
  initAnalytics();
  initNotes();
  initSettings();
  initReminderEngine();
  renderAll();
}

// ─── Per-user storage keys ───────────────────────────────────────────────
function userKey(k) {
  const u = getCurrentUser();
  return u ? `sf_${k}_${u.email}` : `sf_${k}`;
}

function loadFromStorage() {
  state.tasks    = JSON.parse(localStorage.getItem(userKey('tasks')))    || defaultTasks();
  state.sessions = JSON.parse(localStorage.getItem(userKey('sessions'))) || [];
  state.notes    = JSON.parse(localStorage.getItem(userKey('notes')))    || defaultNotes();
  const savedSettings = JSON.parse(localStorage.getItem(userKey('settings')));
  if (savedSettings) Object.assign(state.settings, savedSettings);
  state.timer.sessions   = parseInt(localStorage.getItem(userKey('focus_sessions'))) || 0;
  state.timer.streakDays = parseInt(localStorage.getItem(userKey('streak_days')))    || 0;
  // Sync name from current user profile
  const u = getCurrentUser();
  if (u) state.settings.name = u.name;
}

function saveToStorage() {
  localStorage.setItem(userKey('tasks'),          JSON.stringify(state.tasks));
  localStorage.setItem(userKey('sessions'),       JSON.stringify(state.sessions));
  localStorage.setItem(userKey('notes'),          JSON.stringify(state.notes));
  localStorage.setItem(userKey('settings'),       JSON.stringify(state.settings));
  localStorage.setItem(userKey('focus_sessions'), state.timer.sessions);
  localStorage.setItem(userKey('streak_days'),    state.timer.streakDays);
}

function defaultTasks() {
  return [
    { id:1, text:'Review Data Structures Notes', subject:'CS',      priority:'high',   completed:false, due:'' },
    { id:2, text:'Complete Math Assignment 4',   subject:'Math',    priority:'medium', completed:false, due:'' },
    { id:3, text:'Read Chapter 5 Psychology',    subject:'Science', priority:'low',    completed:true,  due:'' },
    { id:4, text:'Essay Draft – English Lit',    subject:'English', priority:'high',   completed:false, due:'' },
  ];
}

// ======================================================================
// THEME
// ======================================================================
function initTheme() {
  const btn  = document.getElementById('theme-toggle');
  const html = document.documentElement;
  const savedTheme = localStorage.getItem('sf_theme') || 'light';
  applyTheme(savedTheme);

  btn.addEventListener('click', () => {
    const next = html.getAttribute('data-theme') === 'light' ? 'dark' : 'light';
    applyTheme(next);
  });

  // Settings toggle sync
  const darkToggle = document.getElementById('dark-mode-toggle');
  darkToggle.checked = (savedTheme === 'dark');
  darkToggle.addEventListener('change', () => {
    applyTheme(darkToggle.checked ? 'dark' : 'light');
  });
}

function applyTheme(theme) {
  document.documentElement.setAttribute('data-theme', theme);
  localStorage.setItem('sf_theme', theme);
  const icon = document.querySelector('#theme-toggle i');
  icon.className = theme === 'dark' ? 'fa-regular fa-sun' : 'fa-regular fa-moon';
  document.getElementById('dark-mode-toggle').checked = (theme === 'dark');
}

// ======================================================================
// NAVIGATION (SPA)
// ======================================================================
function initNavigation() {
  document.getElementById('nav-links').addEventListener('click', e => {
    const li = e.target.closest('li[data-page]');
    if (!li) return;
    switchPage(li.dataset.page);
  });
}

function switchPage(pageId) {
  document.querySelectorAll('.page').forEach(p => p.classList.add('hidden'));
  const target = document.getElementById(`page-${pageId}`);
  if (target) target.classList.remove('hidden');
  document.querySelectorAll('#nav-links li').forEach(li => {
    li.classList.toggle('active', li.dataset.page === pageId);
  });
  state.currentPage = pageId;
  if (pageId === 'analytics') refreshAnalytics();
  if (pageId === 'schedule')  renderWeeklyGrid();
  if (pageId === 'tasks')     renderFullTaskList();
  if (pageId === 'notes')     renderNotesGrid();
}

// ======================================================================
// DATE & GREETING
// ======================================================================
function initDateTime() {
  const dateEl     = document.getElementById('current-date');
  const greetingEl = document.getElementById('greeting-text');
  const now        = new Date();

  dateEl.textContent = now.toLocaleDateString('en-US', { weekday:'long', year:'numeric', month:'long', day:'numeric' });

  const hour  = now.getHours();
  const greet = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';
  const name  = state.settings.name.split(' ')[0];
  greetingEl.textContent = `${greet}, ${name} 👋`;
}

// ======================================================================
// DASHBOARD STATS
// ======================================================================
function initDashboard() {
  // "View Analytics" button handled in switchPage
}

function updateDashboardStats() {
  const pending   = state.tasks.filter(t => !t.completed).length;
  const completed = state.tasks.filter(t => t.completed).length;
  const total     = state.tasks.length;
  const pct       = total ? Math.round((completed / total) * 100) : 0;

  document.getElementById('dash-streak').textContent  = `${state.timer.streakDays} Days`;
  document.getElementById('dash-sessions').textContent = state.timer.sessions;
  document.getElementById('dash-pending').textContent  = pending;
  document.getElementById('completed-pct').textContent = pct + '%';
}

// ======================================================================
// TASK MANAGER (Dashboard widget)
// ======================================================================
function initTaskManager() {
  const openFormBtn = document.getElementById('open-task-form');
  const addBtn      = document.getElementById('add-task-btn');
  const taskInput   = document.getElementById('task-input');
  const taskForm    = document.getElementById('task-form');

  openFormBtn.addEventListener('click', () => {
    taskForm.classList.toggle('hidden');
    if (!taskForm.classList.contains('hidden')) taskInput.focus();
  });

  addBtn.addEventListener('click',  addDashTask);
  taskInput.addEventListener('keypress', e => { if (e.key === 'Enter') addDashTask(); });
}

function addDashTask() {
  const text     = document.getElementById('task-input').value.trim();
  const subject  = document.getElementById('task-subject').value;
  const priority = document.getElementById('task-priority').value;
  if (!text) return;

  state.tasks.unshift({ id: Date.now(), text, subject, priority, completed:false, due:'' });
  saveToStorage();
  renderAll();

  document.getElementById('task-input').value = '';
  document.getElementById('task-form').classList.add('hidden');
  showToast('Task added!', 'success');
}

function renderDashTaskList() {
  const list = document.getElementById('dash-task-list');
  list.innerHTML = '';
  const display = state.tasks.slice(0, 6);

  if (!display.length) {
    list.innerHTML = '<p style="text-align:center;color:var(--text-muted);padding:1rem;font-size:.9rem;">No tasks yet – click + to add one!</p>';
    return;
  }

  display.forEach(task => {
    const li = document.createElement('li');
    li.className = `task-item ${task.completed ? 'completed' : ''}`;
    li.innerHTML = `
      <div class="task-left">
        <div class="checkbox" data-id="${task.id}">${task.completed ? '<i class="fa-solid fa-check"></i>' : ''}</div>
        <div>
          <div class="task-text">${escHtml(task.text)}</div>
          <div class="task-meta">${task.subject}</div>
        </div>
      </div>
      <div class="task-right">
        <span class="priority-dot ${task.priority}" title="${task.priority}"></span>
        <button class="delete-btn" data-id="${task.id}" title="Delete"><i class="fa-regular fa-trash-can"></i></button>
      </div>`;
    list.appendChild(li);
  });

  attachTaskEvents(list);
}

function attachTaskEvents(container) {
  container.querySelectorAll('.checkbox').forEach(cb => {
    cb.addEventListener('click', () => toggleTask(parseInt(cb.dataset.id)));
  });
  container.querySelectorAll('.delete-btn').forEach(btn => {
    btn.addEventListener('click', () => deleteTask(parseInt(btn.dataset.id)));
  });
}

function toggleTask(id) {
  const task = state.tasks.find(t => t.id === id);
  if (task) { task.completed = !task.completed; saveToStorage(); renderAll(); }
}

function deleteTask(id) {
  state.tasks = state.tasks.filter(t => t.id !== id);
  saveToStorage();
  renderAll();
  showToast('Task deleted', 'info');
}

// ======================================================================
// FULL TASK MANAGER (Tasks page)
// ======================================================================
let fullTaskFilter   = 'all';
let fullSubjectFilter = 'all';
let fullPriorityFilter = 'all';

function initFullTaskManager() {
  const openBtn    = document.getElementById('open-full-task-form');
  const addBtn     = document.getElementById('add-full-task-btn');
  const cancelBtn  = document.getElementById('cancel-full-task');
  const form       = document.getElementById('full-task-form');
  const filterTabs = document.getElementById('task-filter-tabs');

  openBtn.addEventListener('click', () => {
    form.classList.toggle('hidden');
    if (!form.classList.contains('hidden')) document.getElementById('full-task-input').focus();
  });
  cancelBtn.addEventListener('click', () => form.classList.add('hidden'));
  addBtn.addEventListener('click', addFullTask);

  document.getElementById('full-task-input').addEventListener('keypress', e => {
    if (e.key === 'Enter') addFullTask();
  });

  filterTabs.addEventListener('click', e => {
    const btn = e.target.closest('.filter-btn');
    if (!btn) return;
    filterTabs.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    fullTaskFilter = btn.dataset.filter;
    renderFullTaskList();
  });

  document.getElementById('filter-subject').addEventListener('change', e => {
    fullSubjectFilter = e.target.value;
    renderFullTaskList();
  });

  document.getElementById('filter-priority').addEventListener('change', e => {
    fullPriorityFilter = e.target.value;
    renderFullTaskList();
  });
}

function addFullTask() {
  const text           = document.getElementById('full-task-input').value.trim();
  const subject        = document.getElementById('full-task-subject').value;
  const priority       = document.getElementById('full-task-priority').value;
  const due            = document.getElementById('full-task-due').value;
  const dueTime        = document.getElementById('full-task-time').value;      // HH:MM or ''
  const reminderBefore = parseInt(document.getElementById('full-task-reminder').value) || 0; // 0, 5, or 10

  if (!text) { showToast('Please enter a task!', 'error'); return; }
  if (reminderBefore > 0 && !dueTime) { showToast('Please set a start time to use the reminder.', 'error'); return; }
  if (reminderBefore > 0 && !due)     { showToast('Please set a due date to use the reminder.', 'error'); return; }

  state.tasks.unshift({ id: Date.now(), text, subject, priority, completed:false, due, dueTime, reminderBefore, notified:false });
  saveToStorage();
  renderFullTaskList();
  updateDashboardStats();
  document.getElementById('full-task-input').value = '';
  document.getElementById('full-task-due').value   = '';
  document.getElementById('full-task-time').value  = '';
  document.getElementById('full-task-reminder').value = '0';
  document.getElementById('full-task-form').classList.add('hidden');

  const msg = reminderBefore > 0
    ? `Task added! You'll be reminded ${reminderBefore} min before ${formatTime12(dueTime)}.`
    : 'Task added!';
  showToast(msg, 'success');
}

function renderFullTaskList() {
  const list      = document.getElementById('full-task-list');
  const emptyMsg  = document.getElementById('tasks-empty');
  list.innerHTML  = '';

  let filtered = state.tasks.filter(t => {
    if (fullTaskFilter    === 'active'    && t.completed)  return false;
    if (fullTaskFilter    === 'completed' && !t.completed) return false;
    if (fullSubjectFilter !== 'all' && t.subject !== fullSubjectFilter) return false;
    if (fullPriorityFilter !== 'all' && t.priority !== fullPriorityFilter) return false;
    return true;
  });

  if (!filtered.length) {
    emptyMsg.classList.remove('hidden');
    return;
  }
  emptyMsg.classList.add('hidden');

  filtered.forEach(task => {
    const li = document.createElement('li');
    const hasReminder = task.reminderBefore > 0 && task.dueTime && !task.completed;
    li.className = `task-item ${task.completed ? 'completed' : ''} ${hasReminder ? 'has-reminder' : ''}`;

    const dueStr = task.due
      ? `<span style="font-size:.72rem;color:var(--text-muted);margin-left:.5rem">Due: ${formatDate(task.due)}</span>`
      : '';
    const timeStr = task.dueTime
      ? `<span class="task-time-badge"><i class="fa-regular fa-clock"></i>${formatTime12(task.dueTime)}</span>`
      : '';
    const reminderBadge = (task.reminderBefore > 0 && !task.completed)
      ? `<span class="task-reminder-badge"><i class="fa-solid fa-bell"></i>${task.reminderBefore}m</span>`
      : '';

    li.innerHTML = `
      <div class="task-left">
        <div class="checkbox" data-id="${task.id}">${task.completed ? '<i class="fa-solid fa-check"></i>' : ''}</div>
        <div>
          <div class="task-text">${escHtml(task.text)}${dueStr}</div>
          <div class="task-meta" style="display:flex;align-items:center;gap:.5rem;margin-top:.2rem">${task.subject}${timeStr}${reminderBadge}</div>
        </div>
      </div>
      <div class="task-right">
        <span class="subject-tag">${task.subject}</span>
        <span class="priority-dot ${task.priority}"></span>
        <button class="delete-btn" data-id="${task.id}"><i class="fa-regular fa-trash-can"></i></button>
      </div>`;
    list.appendChild(li);
  });

  attachTaskEvents(list);
}

// ======================================================================
// POMODORO TIMER
// ======================================================================
function initPomodoroTimer() {
  const circle    = document.getElementById('timer-progress');
  const circ      = 2 * Math.PI * 90; // 565.48
  circle.style.strokeDasharray  = `${circ}`;
  circle.style.strokeDashoffset = 0;

  let totalSec  = state.settings.pomoDuration * 60;
  let currSec   = totalSec;
  let running   = false;
  let itvl      = null;

  const timeDisplay = document.getElementById('time-display');
  const modeLabel   = document.getElementById('current-mode-label');
  const startBtn    = document.getElementById('start-pause-btn');
  const startText   = document.getElementById('start-btn-text');
  const playIcon    = document.getElementById('play-icon');
  const resetBtn    = document.getElementById('reset-btn');
  const badgeEl     = document.getElementById('session-count-badge');

  updateDisplay();

  document.querySelectorAll('.mode-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.mode-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      const mins = parseInt(btn.dataset.min);
      modeLabel.textContent = btn.textContent.toUpperCase();

      // Adjust timer duration from settings
      const mode = btn.dataset.mode;
      if (mode === 'pomodoro')    totalSec = state.settings.pomoDuration * 60;
      if (mode === 'short-break') totalSec = state.settings.shortBreak * 60;
      if (mode === 'long-break')  totalSec = state.settings.longBreak * 60;

      // Accent color shift
      const root = document.documentElement;
      root.style.setProperty('--primary', mode === 'short-break' ? '#10b981' : mode === 'long-break' ? '#3b82f6' : state.settings.accentColor);
      root.style.setProperty('--secondary', mode === 'short-break' ? '#34d399' : mode === 'long-break' ? '#60a5fa' : '#a855f7');

      resetTimer();
    });
  });

  startBtn.addEventListener('click', () => {
    running ? pauseTimer() : startTimer();
  });
  resetBtn.addEventListener('click', resetTimer);

  function startTimer() {
    if (currSec <= 0) return;
    running = true;
    startText.textContent = 'Pause';
    playIcon.className = 'fa-solid fa-pause';
    itvl = setInterval(() => {
      currSec--;
      updateDisplay();
      updateProgress();
      if (currSec <= 0) {
        clearInterval(itvl);
        running = false;
        onTimerComplete();
      }
    }, 1000);
  }

  function pauseTimer() {
    running = false;
    clearInterval(itvl);
    startText.textContent = 'Resume';
    playIcon.className = 'fa-solid fa-play';
  }

  function resetTimer() {
    pauseTimer();
    currSec = totalSec;
    startText.textContent = 'Start';
    playIcon.className = 'fa-solid fa-play';
    updateDisplay();
    updateProgress();
  }

  function updateDisplay() {
    const m = Math.floor(currSec / 60).toString().padStart(2, '0');
    const s = (currSec % 60).toString().padStart(2, '0');
    timeDisplay.textContent = `${m}:${s}`;
    document.title = running ? `${m}:${s} – StudyFlow` : 'StudyFlow | Premium Student Study Planner';
  }

  function updateProgress() {
    const pct = currSec / totalSec;
    circle.style.strokeDashoffset = circ - circ * pct;
  }

  function onTimerComplete() {
    state.timer.sessions++;
    badgeEl.textContent = `${state.timer.sessions} session${state.timer.sessions !== 1 ? 's' : ''}`;
    updateDashboardStats();
    saveToStorage();
    resetTimer();
    showToast('🎉 Session complete! Great work.', 'success');
    if (state.settings.sound) playBeep();
  }
}

function playBeep() {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain); gain.connect(ctx.destination);
    osc.type = 'sine'; osc.frequency.value = 830;
    gain.gain.setValueAtTime(.4, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(.001, ctx.currentTime + 1.2);
    osc.start(); osc.stop(ctx.currentTime + 1.2);
  } catch(e) {}
}

// ======================================================================
// SCHEDULE (Weekly Planner)
// ======================================================================
function initSchedule() {
  document.getElementById('open-session-modal').addEventListener('click', () => {
    document.getElementById('session-modal').classList.remove('hidden');
  });
  document.getElementById('close-session-modal').addEventListener('click', closeSessionModal);
  document.getElementById('cancel-session').addEventListener('click', closeSessionModal);
  document.getElementById('session-modal').addEventListener('click', e => {
    if (e.target === document.getElementById('session-modal')) closeSessionModal();
  });

  document.getElementById('save-session').addEventListener('click', saveSession);
  document.getElementById('prev-week').addEventListener('click', () => { state.weekOffset--; renderWeeklyGrid(); });
  document.getElementById('next-week').addEventListener('click', () => { state.weekOffset++; renderWeeklyGrid(); });

  // Color picker
  document.getElementById('session-color-picker').addEventListener('click', e => {
    const dot = e.target.closest('.color-dot');
    if (!dot) return;
    document.querySelectorAll('#session-color-picker .color-dot').forEach(d => d.classList.remove('selected'));
    dot.classList.add('selected');
    state.selectedSessionColor = dot.dataset.color;
  });
}

function closeSessionModal() {
  document.getElementById('session-modal').classList.add('hidden');
}

function saveSession() {
  const subject  = document.getElementById('session-subject').value.trim();
  const day      = document.getElementById('session-day').value;
  const time     = document.getElementById('session-time').value;
  const duration = parseInt(document.getElementById('session-duration').value);
  const color    = state.selectedSessionColor;

  if (!subject) { showToast('Please enter a subject!','error'); return; }

  state.sessions.push({ id:Date.now(), subject, day, time, duration, color, weekOffset:state.weekOffset });
  saveToStorage();
  renderWeeklyGrid();
  closeSessionModal();
  showToast('Session added to schedule!','success');
  document.getElementById('session-subject').value = '';
}

function renderWeeklyGrid() {
  const days   = ['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'];
  const grid   = document.getElementById('weekly-grid');
  const weekLbl = document.getElementById('week-label');
  grid.innerHTML = '';

  const now    = new Date();
  const dayOfW = now.getDay(); // 0=Sun
  const monday = new Date(now);
  monday.setDate(now.getDate() - ((dayOfW + 6) % 7) + state.weekOffset * 7);

  const startDate = new Date(monday);
  const endDate   = new Date(monday); endDate.setDate(endDate.getDate() + 6);
  weekLbl.textContent = `${formatDateShort(startDate)} – ${formatDateShort(endDate)}`;

  const weekSessions = state.sessions.filter(s => s.weekOffset === state.weekOffset);

  days.forEach((day, idx) => {
    const date     = new Date(monday); date.setDate(monday.getDate() + idx);
    const isToday  = date.toDateString() === now.toDateString();
    const daySessions = weekSessions.filter(s => s.day === day).sort((a,b) => a.time.localeCompare(b.time));

    const col = document.createElement('div');
    col.className = 'day-column';

    const hdr = document.createElement('div');
    hdr.className = `day-header${isToday ? ' today-col' : ''}`;
    hdr.innerHTML = `<span>${day.slice(0,3)}</span><span class="day-num">${date.getDate()}</span>`;
    col.appendChild(hdr);

    if (!daySessions.length) {
      const empty = document.createElement('div');
      empty.className = 'empty-day';
      empty.textContent = 'Free';
      col.appendChild(empty);
    } else {
      daySessions.forEach(session => {
        const block = document.createElement('div');
        block.className = 'session-block';
        block.style.background = session.color;
        block.style.color = '#fff';
        block.innerHTML = `
          <span>${escHtml(session.subject)}</span>
          <span class="session-time">${session.time} · ${session.duration}m</span>
          <button class="session-delete" data-id="${session.id}" title="Remove"><i class="fa-solid fa-xmark"></i></button>`;
        block.querySelector('.session-delete').addEventListener('click', e => {
          e.stopPropagation();
          state.sessions = state.sessions.filter(s => s.id !== session.id);
          saveToStorage();
          renderWeeklyGrid();
          showToast('Session removed','info');
        });
        col.appendChild(block);
      });
    }

    grid.appendChild(col);
  });
}

// ======================================================================
// ANALYTICS
// ======================================================================
function initAnalytics() {
  // Initial render when page loads
}

function refreshAnalytics() {
  const total     = state.tasks.length;
  const done      = state.tasks.filter(t => t.completed).length;
  const sessions  = state.timer.sessions;
  const pct       = total ? Math.round((done / total) * 100) : 0;

  document.getElementById('an-total').textContent    = total;
  document.getElementById('an-done').textContent     = done;
  document.getElementById('an-sessions').textContent = sessions;
  document.getElementById('donut-pct').textContent   = pct + '%';

  // Donut
  const circ   = 2 * Math.PI * 80; // 502.65
  const offset = circ - (pct / 100) * circ;
  const donut  = document.getElementById('donut-fill-circle');
  donut.style.strokeDasharray  = `${circ}`;
  setTimeout(() => { donut.style.strokeDashoffset = offset; }, 100);

  // Weekly bar chart (mock distribution based on sessions)
  renderBarChart();
  renderSubjectBreakdown();
}

function renderBarChart() {
  const chart = document.getElementById('bar-chart');
  chart.innerHTML = '';
  const days  = ['Mon','Tue','Wed','Thu','Fri','Sat','Sun'];

  // Generate reasonable mock data seeded from real session count
  const seed = state.timer.sessions;
  const vals = days.map((d, i) => {
    const stored = parseInt(localStorage.getItem(`sf_day_${d}`)) || 0;
    return stored || Math.max(0, Math.floor(Math.random() * (seed + 3) + (i === new Date().getDay() - 1 ? seed : 0)));
  });
  const max = Math.max(...vals, 1);

  days.forEach((day, i) => {
    const grp = document.createElement('div');
    grp.className = 'bar-group';
    const pct = Math.round((vals[i] / max) * 100);
    grp.innerHTML = `
      <div class="bar-value">${vals[i]}</div>
      <div class="bar-fill" style="height:${pct}%;width:100%"></div>
      <div class="bar-label">${day}</div>`;
    chart.appendChild(grp);
  });
}

function renderSubjectBreakdown() {
  const container = document.getElementById('subject-breakdown');
  container.innerHTML = '';
  const subjects = ['Math','Science','English','CS','History','General'];
  const colors   = ['#6366f1','#10b981','#f59e0b','#3b82f6','#ef4444','#a855f7'];
  const total    = state.tasks.length || 1;

  subjects.forEach((sub, idx) => {
    const count = state.tasks.filter(t => t.subject === sub).length;
    if (!count) return;
    const pct = Math.round((count / total) * 100);
    const row = document.createElement('div');
    row.className = 'breakdown-item';
    row.innerHTML = `
      <div class="breakdown-subject">${sub}</div>
      <div class="breakdown-bar-track">
        <div class="breakdown-bar-fill" style="width:0%;background:${colors[idx]}"></div>
      </div>
      <div class="breakdown-count">${count}</div>`;
    container.appendChild(row);
    setTimeout(() => { row.querySelector('.breakdown-bar-fill').style.width = pct + '%'; }, 100);
  });

  if (!container.children.length) {
    container.innerHTML = '<p style="color:var(--text-muted);font-size:.9rem;">No tasks to show yet. Add tasks first!</p>';
  }
}

// ======================================================================
// SETTINGS
// ======================================================================
function initSettings() {
  // Populate fields from state
  document.getElementById('settings-name').value         = state.settings.name;
  document.getElementById('pomo-duration').value         = state.settings.pomoDuration;
  document.getElementById('short-break-duration').value  = state.settings.shortBreak;
  document.getElementById('long-break-duration').value   = state.settings.longBreak;
  document.getElementById('sound-toggle').checked        = state.settings.sound;

  // Save button
  document.getElementById('save-settings-btn').addEventListener('click', saveAllSettings);

  // Avatar preview
  document.getElementById('avatar-file-input').addEventListener('change', e => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = ev => {
      document.getElementById('preview-avatar').src = ev.target.result;
      document.getElementById('sidebar-avatar').src = ev.target.result;
    };
    reader.readAsDataURL(file);
  });

  // Accent color
  document.getElementById('accent-color-picker').addEventListener('click', e => {
    const dot = e.target.closest('.color-dot');
    if (!dot) return;
    document.querySelectorAll('#accent-color-picker .color-dot').forEach(d => d.classList.remove('selected'));
    dot.classList.add('selected');
    const accent = dot.dataset.accent;
    state.settings.accentColor = accent;
    document.documentElement.style.setProperty('--primary', accent);
    // derive secondary
    document.documentElement.style.setProperty('--secondary', shiftHue(accent, 30));
  });

  // Export
  document.getElementById('export-btn').addEventListener('click', () => {
    const blob = new Blob([JSON.stringify({ tasks: state.tasks, sessions: state.sessions }, null, 2)], { type:'application/json' });
    const url  = URL.createObjectURL(blob);
    const a    = document.createElement('a');
    a.href = url; a.download = 'studyflow_data.json'; a.click();
    URL.revokeObjectURL(url);
    showToast('Data exported!', 'success');
  });

  // Clear data
  document.getElementById('clear-data-btn').addEventListener('click', () => {
    if (!confirm('Are you sure? This will permanently delete all your tasks and sessions.')) return;
    state.tasks    = [];
    state.sessions = [];
    state.timer.sessions = 0;
    saveToStorage();
    renderAll();
    showToast('All data has been cleared.', 'info');
  });
}

function saveAllSettings() {
  state.settings.name         = document.getElementById('settings-name').value.trim() || 'Student';
  state.settings.pomoDuration = parseInt(document.getElementById('pomo-duration').value) || 25;
  state.settings.shortBreak   = parseInt(document.getElementById('short-break-duration').value) || 5;
  state.settings.longBreak    = parseInt(document.getElementById('long-break-duration').value) || 15;
  state.settings.sound        = document.getElementById('sound-toggle').checked;

  // Update sidebar name
  document.getElementById('sidebar-name').textContent  = state.settings.name;
  // Update greeting
  const hour = new Date().getHours();
  const greet = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';
  document.getElementById('greeting-text').textContent = `${greet}, ${state.settings.name.split(' ')[0]} 👋`;

  saveToStorage();
  showToast('Settings saved!', 'success');
}

// ======================================================================
// GLOBAL SEARCH
// ======================================================================
document.addEventListener('DOMContentLoaded', () => {
  document.getElementById('global-search').addEventListener('input', e => {
    const query = e.target.value.trim().toLowerCase();
    if (!query) return;
    const match = state.tasks.filter(t => t.text.toLowerCase().includes(query) || t.subject.toLowerCase().includes(query));
    if (match.length) {
      switchPage('tasks');
      fullTaskFilter = 'all'; fullSubjectFilter = 'all'; fullPriorityFilter = 'all';
      // Render filtered
      const list = document.getElementById('full-task-list');
      list.innerHTML = '';
      match.forEach(task => {
        const li = document.createElement('li');
        li.className = `task-item ${task.completed ? 'completed' : ''}`;
        li.innerHTML = `
          <div class="task-left">
            <div class="checkbox" data-id="${task.id}">${task.completed ? '<i class="fa-solid fa-check"></i>' : ''}</div>
            <div>
              <div class="task-text">${escHtml(task.text)}</div>
              <div class="task-meta">${task.subject}</div>
            </div>
          </div>
          <div class="task-right">
            <span class="subject-tag">${task.subject}</span>
            <span class="priority-dot ${task.priority}"></span>
            <button class="delete-btn" data-id="${task.id}"><i class="fa-regular fa-trash-can"></i></button>
          </div>`;
        list.appendChild(li);
      });
      attachTaskEvents(list);
    }
  });
});

// ======================================================================
// RENDER ALL
// ======================================================================
function renderAll() {
  updateDashboardStats();
  renderDashTaskList();
  document.getElementById('session-count-badge').textContent = `${state.timer.sessions} session${state.timer.sessions !== 1 ? 's' : ''}`;
  if (state.currentPage === 'tasks')     renderFullTaskList();
  if (state.currentPage === 'analytics') refreshAnalytics();
  if (state.currentPage === 'notes')     renderNotesGrid();
}

// ======================================================================
// TOAST
// ======================================================================
function showToast(msg, type='info') {
  const toast = document.getElementById('toast');
  toast.textContent = msg;
  toast.className   = `toast show ${type}`;
  setTimeout(() => { toast.className = 'toast'; }, 3000);
}

// ======================================================================
// HELPERS
// ======================================================================
function escHtml(str) {
  const d = document.createElement('div');
  d.textContent = str;
  return d.innerHTML;
}

function formatDate(dateStr) {
  if (!dateStr) return '';
  const d = new Date(dateStr + 'T00:00:00');
  return d.toLocaleDateString('en-US', { month:'short', day:'numeric' });
}

function formatDateShort(d) {
  return d.toLocaleDateString('en-US', { month:'short', day:'numeric' });
}

function shiftHue(hex, deg) {
  const map = { '#6366f1':'#a855f7', '#10b981':'#34d399', '#f59e0b':'#fbbf24', '#ef4444':'#f87171', '#3b82f6':'#60a5fa' };
  return map[hex] || '#a855f7';
}

// ======================================================================
// FORMAT TIME 12-HOUR
// ======================================================================
function formatTime12(timeStr) {
  if (!timeStr) return '';
  const [hStr, mStr] = timeStr.split(':');
  let h = parseInt(hStr), m = parseInt(mStr);
  const ampm = h >= 12 ? 'PM' : 'AM';
  h = h % 12 || 12;
  return `${h}:${String(m).padStart(2,'0')} ${ampm}`;
}

// ======================================================================
// REMINDER ENGINE 🔔
// ======================================================================
function initReminderEngine() {
  // --- Notification Permission Banner ---
  const banner     = document.getElementById('notif-banner');
  const enableBtn  = document.getElementById('enable-notif-btn');
  const dismissBtn = document.getElementById('dismiss-notif-banner');

  // Show banner only if permission not yet decided
  if ('Notification' in window && Notification.permission === 'default') {
    banner.classList.remove('hidden');
  }

  enableBtn.addEventListener('click', () => {
    Notification.requestPermission().then(p => {
      if (p === 'granted') {
        banner.classList.add('hidden');
        showToast('🔔 Notifications enabled! Reminders will pop up on time.', 'success');
        new Notification('StudyFlow Reminders Active!', {
          body: 'You will receive reminders before your tasks and study sessions.',
          icon: 'https://cdn-icons-png.flaticon.com/512/3602/3602123.png'
        });
      } else {
        showToast('Notification permission denied. Enable it in browser settings.', 'error');
        banner.classList.add('hidden');
      }
    });
  });

  dismissBtn.addEventListener('click', () => banner.classList.add('hidden'));

  // --- Reminder Check (every 30 seconds) ---
  // We track which IDs we've already notified this session in memory
  const notifiedIds = new Set(
    JSON.parse(localStorage.getItem('sf_notified_ids') || '[]')
  );

  function saveNotifiedIds() {
    localStorage.setItem('sf_notified_ids', JSON.stringify([...notifiedIds]));
  }

  function minutesUntil(dateStr, timeStr) {
    // Returns how many minutes from now until the given date+time
    // dateStr: 'YYYY-MM-DD', timeStr: 'HH:MM'
    const now    = new Date();
    const target = new Date(`${dateStr}T${timeStr}:00`);
    return (target - now) / 60000; // positive = future, negative = past
  }

  function minutesUntilTimeToday(timeStr) {
    // Returns minutes until a given HH:MM time today
    const now    = new Date();
    const today  = now.toISOString().slice(0, 10); // YYYY-MM-DD
    return minutesUntil(today, timeStr);
  }

  function fire(id, title, body) {
    if (notifiedIds.has(id)) return; // Already fired
    notifiedIds.add(id);
    saveNotifiedIds();

    // In-app toast
    showToast(`🔔 Reminder: ${title}`, 'info');

    // Browser notification
    if ('Notification' in window && Notification.permission === 'granted') {
      new Notification(`⏰ Reminder: ${title}`, {
        body,
        icon: 'https://cdn-icons-png.flaticon.com/512/3602/3602123.png',
        badge: 'https://cdn-icons-png.flaticon.com/512/3602/3602123.png',
        tag: String(id),  // prevents duplicate system notifications
      });
    }
  }

  function checkReminders() {
    const now         = new Date();
    const todayStr    = now.toISOString().slice(0, 10);
    const todayDay    = ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'][now.getDay()];

    // ---- 1. TASK REMINDERS ----
    state.tasks.forEach(task => {
      if (task.completed || !task.dueTime || !task.due || !task.reminderBefore) return;
      if (task.due !== todayStr) return; // Only remind on the due date

      const minsLeft  = minutesUntil(task.due, task.dueTime);
      const threshold = task.reminderBefore; // 5 or 10
      const remindId  = `task_${task.id}_${task.due}`;

      // Fire if within the window: [threshold-1 ... threshold+1] minutes left
      if (minsLeft >= threshold - 1 && minsLeft <= threshold + 1) {
        fire(
          remindId,
          task.text,
          `Starting in ${Math.round(minsLeft)} min at ${formatTime12(task.dueTime)}. Subject: ${task.subject}`
        );
      }
    });

    // ---- 2. SCHEDULE SESSION REMINDERS ----
    const weekSessions = state.sessions.filter(s => s.weekOffset === state.weekOffset);
    weekSessions.forEach(session => {
      if (session.day !== todayDay || !session.time) return;

      const minsLeft = minutesUntilTimeToday(session.time);
      const remindId = `session_${session.id}_${todayStr}`;

      // Default: remind 10 min before every session if no user-set time
      // Fire within 9-11 min window
      if (minsLeft >= 9 && minsLeft <= 11) {
        fire(
          remindId,
          session.subject,
          `Study session starting in ~10 min at ${formatTime12(session.time)} (${session.duration} min)`
        );
      }
      // Also fire at 5 min mark
      if (minsLeft >= 4 && minsLeft <= 6) {
        fire(
          `${remindId}_5`,
          session.subject,
          `⚡ Starting very soon (5 min)! Prepare for your ${session.subject} session at ${formatTime12(session.time)}.`
        );
      }
    });
  }

  // Run immediately and then every 30 seconds
  checkReminders();
  setInterval(checkReminders, 30_000);

  // Clear stale notification IDs once per day (keep today's only)
  const lastClear = localStorage.getItem('sf_notif_clear_date');
  if (lastClear !== todayDateStr()) {
    localStorage.removeItem('sf_notified_ids');
    localStorage.setItem('sf_notif_clear_date', todayDateStr());
  }
}

function todayDateStr() {
  return new Date().toISOString().slice(0, 10);
}



// ======================================================================
// DEFAULT NOTES
// ======================================================================
function defaultNotes() {
  return [
    {
      id: 1001, title: 'Welcome to Notes! 👋',
      content: 'Use this section to jot down anything — ideas, reminders, study summaries, or personal thoughts. Notes are color-coded and categorized for easy organization.',
      category: 'Personal', color: '#ede9fe', pinned: true,
      createdAt: new Date().toISOString()
    },
    {
      id: 1002, title: 'Study Tips',
      content: '1. Use the Pomodoro technique (25 min focus + 5 min break).\n2. Review notes within 24 hours.\n3. Teach concepts aloud to yourself.\n4. Use spaced repetition for memorization.',
      category: 'Study', color: '#dcfce7', pinned: false,
      createdAt: new Date().toISOString()
    },
    {
      id: 1003, title: 'Grocery List 🛒',
      content: '- Milk\n- Eggs\n- Bread\n- Fruits (apples, bananas)\n- Coffee\n- Pasta',
      category: 'Personal', color: '#fef9c3', pinned: false,
      createdAt: new Date().toISOString()
    },
  ];
}

// ======================================================================
// NOTES MODULE
// ======================================================================
function initNotes() {
  const openEditorBtn = document.getElementById('open-note-editor');
  const editor        = document.getElementById('note-editor');
  const saveBtn       = document.getElementById('save-note-btn');
  const cancelBtn     = document.getElementById('cancel-note');
  const catFilterRow  = document.querySelectorAll('.note-cat-btn');
  const searchInput   = document.getElementById('notes-search');
  const colorPicker   = document.getElementById('note-color-picker');

  // Open editor
  openEditorBtn.addEventListener('click', () => {
    state.editingNoteId = null;
    document.getElementById('note-title-input').value   = '';
    document.getElementById('note-content-input').value = '';
    document.getElementById('note-category-select').value = 'Personal';
    resetNoteColorPicker();
    editor.classList.toggle('hidden');
    if (!editor.classList.contains('hidden')) document.getElementById('note-title-input').focus();
  });

  // Cancel editor
  cancelBtn.addEventListener('click', () => {
    editor.classList.add('hidden');
    state.editingNoteId = null;
  });

  // Save / Update note
  saveBtn.addEventListener('click', saveNote);
  document.getElementById('note-title-input').addEventListener('keypress', e => {
    if (e.key === 'Enter') saveNote();
  });

  // Note color picker
  colorPicker.addEventListener('click', e => {
    const dot = e.target.closest('.note-color-dot');
    if (!dot) return;
    colorPicker.querySelectorAll('.note-color-dot').forEach(d => d.classList.remove('selected'));
    dot.classList.add('selected');
    state.selectedNoteColor = dot.dataset.ncolor;
  });

  // Category filter buttons
  catFilterRow.forEach(btn => {
    btn.addEventListener('click', () => {
      catFilterRow.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      state.noteCategory = btn.dataset.cat;
      renderNotesGrid();
    });
  });

  // Search
  searchInput.addEventListener('input', () => renderNotesGrid());
}

function resetNoteColorPicker() {
  const picker = document.getElementById('note-color-picker');
  picker.querySelectorAll('.note-color-dot').forEach(d => d.classList.remove('selected'));
  const first = picker.querySelector('.note-color-dot');
  if (first) first.classList.add('selected');
  state.selectedNoteColor = '#f8fafc';
}

function saveNote() {
  const title    = document.getElementById('note-title-input').value.trim();
  const content  = document.getElementById('note-content-input').value.trim();
  const category = document.getElementById('note-category-select').value;
  const color    = state.selectedNoteColor;

  if (!title && !content) { showToast('Please enter a title or content!', 'error'); return; }

  if (state.editingNoteId) {
    // Update existing
    const note = state.notes.find(n => n.id === state.editingNoteId);
    if (note) { note.title = title; note.content = content; note.category = category; note.color = color; }
    state.editingNoteId = null;
    showToast('Note updated!', 'success');
  } else {
    // Create new
    state.notes.unshift({
      id: Date.now(),
      title: title || 'Untitled',
      content,
      category,
      color,
      pinned: false,
      createdAt: new Date().toISOString()
    });
    showToast('Note saved!', 'success');
  }

  saveToStorage();
  document.getElementById('note-editor').classList.add('hidden');
  resetNoteColorPicker();
  renderNotesGrid();
}

function renderNotesGrid() {
  const grid      = document.getElementById('notes-grid');
  const emptyMsg  = document.getElementById('notes-empty');
  const searchQ   = (document.getElementById('notes-search').value || '').trim().toLowerCase();
  grid.innerHTML  = '';

  let filtered = state.notes.filter(n => {
    if (state.noteCategory !== 'all' && n.category !== state.noteCategory) return false;
    if (searchQ && !n.title.toLowerCase().includes(searchQ) && !n.content.toLowerCase().includes(searchQ)) return false;
    return true;
  });

  // Pinned first
  filtered.sort((a, b) => (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0));

  if (!filtered.length) {
    emptyMsg.classList.remove('hidden');
    return;
  }
  emptyMsg.classList.add('hidden');

  filtered.forEach(note => {
    const card = document.createElement('div');
    card.className = `note-card ${note.pinned ? 'pinned' : ''}`;
    card.style.background = note.color || '#f8fafc';

    // Truncate content for card preview
    const preview = note.content.length > 150 ? note.content.slice(0, 150) + '…' : note.content;

    card.innerHTML = `
      <span class="note-pinned-badge" title="Pinned"><i class="fa-solid fa-thumbtack"></i></span>
      <div class="note-card-top">
        <div class="note-card-title">${escHtml(note.title)}</div>
        <div class="note-card-actions">
          <button class="note-action-btn pin-note" data-id="${note.id}" title="${note.pinned ? 'Unpin' : 'Pin'}">
            <i class="fa-solid fa-thumbtack${note.pinned ? '' : ' fa-rotate-90'}"></i>
          </button>
          <button class="note-action-btn edit-note" data-id="${note.id}" title="Edit">
            <i class="fa-regular fa-pen-to-square"></i>
          </button>
          <button class="note-action-btn delete-note" data-id="${note.id}" title="Delete">
            <i class="fa-regular fa-trash-can"></i>
          </button>
        </div>
      </div>
      <div class="note-card-body">${escHtml(preview).replace(/\n/g, '<br>')}</div>
      <div class="note-card-footer">
        <span class="note-category-pill">${note.category}</span>
        <span class="note-date">${formatDateShort(new Date(note.createdAt))}</span>
      </div>`;

    // Pin button
    card.querySelector('.pin-note').addEventListener('click', e => {
      e.stopPropagation();
      const n = state.notes.find(x => x.id === note.id);
      if (n) { n.pinned = !n.pinned; saveToStorage(); renderNotesGrid(); showToast(n.pinned ? 'Note pinned 📌' : 'Note unpinned', 'info'); }
    });

    // Edit button
    card.querySelector('.edit-note').addEventListener('click', e => {
      e.stopPropagation();
      const n = state.notes.find(x => x.id === note.id);
      if (!n) return;
      state.editingNoteId = n.id;
      document.getElementById('note-title-input').value         = n.title;
      document.getElementById('note-content-input').value       = n.content;
      document.getElementById('note-category-select').value     = n.category;
      state.selectedNoteColor = n.color;
      // Set color picker selection
      const picker = document.getElementById('note-color-picker');
      picker.querySelectorAll('.note-color-dot').forEach(d => {
        d.classList.toggle('selected', d.dataset.ncolor === n.color);
      });
      document.getElementById('note-editor').classList.remove('hidden');
      document.getElementById('note-title-input').focus();
      document.getElementById('note-editor').scrollIntoView({ behavior:'smooth', block:'start' });
    });

    // Delete button
    card.querySelector('.delete-note').addEventListener('click', e => {
      e.stopPropagation();
      if (!confirm('Delete this note? This cannot be undone.')) return;
      state.notes = state.notes.filter(x => x.id !== note.id);
      saveToStorage();
      renderNotesGrid();
      showToast('Note deleted', 'info');
    });

    grid.appendChild(card);
  });
}

// ======================================================================
// AUTH MODULE 🔐
// ======================================================================

// --- User Registry helpers (localStorage) ---
function getUsers() {
  return JSON.parse(localStorage.getItem('sf_users') || '{}');
}
function saveUsers(users) {
  localStorage.setItem('sf_users', JSON.stringify(users));
}
function getCurrentUser() {
  const email = localStorage.getItem('sf_current_user');
  if (!email) return null;
  return getUsers()[email] || null;
}
function setCurrentUser(email) {
  localStorage.setItem('sf_current_user', email);
}
function clearCurrentUser() {
  localStorage.removeItem('sf_current_user');
}

// Simple password "hash" — deterministic string transform (client demo only)
function hashPassword(pw) {
  let hash = 0;
  for (let i = 0; i < pw.length; i++) {
    hash = ((hash << 5) - hash) + pw.charCodeAt(i);
    hash |= 0;
  }
  return `sfh_${Math.abs(hash).toString(36)}_${pw.length}`;
}

// --- Show auth message ---
function showAuthMessage(msg, type = 'error') {
  const el = document.getElementById('auth-message');
  el.textContent = msg;
  el.className   = `auth-message ${type}`;
  el.classList.remove('hidden');
}
function hideAuthMessage() {
  document.getElementById('auth-message').classList.add('hidden');
}

// --- Switch sidebar to logged-in user ---
function updateSidebarForUser(user) {
  const initials = user.name.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase();
  document.getElementById('sidebar-avatar').src =
    `https://ui-avatars.com/api/?name=${encodeURIComponent(initials)}&background=6366f1&color=fff&rounded=true`;
  document.getElementById('sidebar-name').textContent  = user.name;
  document.getElementById('sidebar-email').textContent = user.email;
}

// --- Sign out ---
function signOutUser() {
  clearCurrentUser();
  // Reset state
  state.tasks = []; state.sessions = []; state.notes = [];
  state.timer.sessions = 0; state.timer.streakDays = 0;
  // Hide app, show auth
  document.getElementById('app-container').style.display = 'none';
  document.getElementById('auth-overlay').classList.remove('hidden');
  // Switch to login tab
  switchAuthTab('login');
  showToast('You have been signed out.', 'info');
  // Send browser notification on logout
  if ('Notification' in window && Notification.permission === 'granted') {
    new Notification('👋 See you soon!', {
      body: 'You have been signed out of StudyFlow. Your data is safely saved.',
      icon: 'https://cdn-icons-png.flaticon.com/512/3602/3602123.png'
    });
  }
}

// --- Switch between login/signup tabs ---
function switchAuthTab(tab) {
  const loginForm  = document.getElementById('login-form');
  const signupForm = document.getElementById('signup-form');
  const tabLogin   = document.getElementById('tab-login');
  const tabSignup  = document.getElementById('tab-signup');
  hideAuthMessage();

  if (tab === 'login') {
    loginForm.classList.remove('hidden');
    signupForm.classList.add('hidden');
    tabLogin.classList.add('active');
    tabSignup.classList.remove('active');
  } else {
    signupForm.classList.remove('hidden');
    loginForm.classList.add('hidden');
    tabSignup.classList.add('active');
    tabLogin.classList.remove('active');
  }
}

// --- Main Auth Initializer ---
function initAuth() {
  const overlay = document.getElementById('auth-overlay');

  // If already logged in, launch app immediately
  const existing = getCurrentUser();
  if (existing) {
    overlay.classList.add('hidden');
    document.getElementById('app-container').style.display = 'flex';
    updateSidebarForUser(existing);
    bootApp();
    return;
  }

  // --- Tab switching ---
  document.getElementById('tab-login').addEventListener('click',  () => switchAuthTab('login'));
  document.getElementById('tab-signup').addEventListener('click', () => switchAuthTab('signup'));
  document.getElementById('go-signup').addEventListener('click',  (e) => { e.preventDefault(); switchAuthTab('signup'); });
  document.getElementById('go-login').addEventListener('click',   (e) => { e.preventDefault(); switchAuthTab('login'); });

  // --- Show/hide password toggles ---
  document.querySelectorAll('.pw-toggle').forEach(btn => {
    btn.addEventListener('click', () => {
      const inp  = document.getElementById(btn.dataset.target);
      const icon = btn.querySelector('i');
      if (inp.type === 'password') {
        inp.type = 'text';
        icon.className = 'fa-regular fa-eye-slash';
      } else {
        inp.type = 'password';
        icon.className = 'fa-regular fa-eye';
      }
    });
  });

  // --- LOGIN FORM ---
  document.getElementById('login-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const email    = document.getElementById('login-email').value.trim().toLowerCase();
    const password = document.getElementById('login-password').value;

    if (!email || !password) { showAuthMessage('Please fill in all fields.'); return; }

    const users = getUsers();
    const user  = users[email];

    if (!user) {
      showAuthMessage('No account found with that email. Please sign up.');
      return;
    }
    if (user.password !== hashPassword(password)) {
      showAuthMessage('Incorrect password. Please try again.');
      return;
    }

    // SUCCESS
    setCurrentUser(email);
    overlay.classList.add('hidden');
    document.getElementById('app-container').style.display = 'flex';
    updateSidebarForUser(user);
    bootApp();

    // Welcome back notification
    const firstName = user.name.split(' ')[0];
    showToast(`👋 Welcome back, ${firstName}!`, 'success');
    if ('Notification' in window && Notification.permission === 'granted') {
      new Notification(`👋 Welcome back, ${firstName}!`, {
        body: `You're signed in to StudyFlow. Reminders are active.`,
        icon: 'https://cdn-icons-png.flaticon.com/512/3602/3602123.png'
      });
    }
  });

  // --- SIGNUP FORM ---
  document.getElementById('signup-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const name        = document.getElementById('signup-name').value.trim();
    const email       = document.getElementById('signup-email').value.trim().toLowerCase();
    const password    = document.getElementById('signup-password').value;
    const institution = document.getElementById('signup-institution').value.trim();

    if (!name || !email || !password) { showAuthMessage('Please fill in all required fields.'); return; }
    if (password.length < 6) { showAuthMessage('Password must be at least 6 characters.'); return; }
    // Basic email validation
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { showAuthMessage('Please enter a valid email address.'); return; }

    const users = getUsers();
    if (users[email]) {
      showAuthMessage('An account with this email already exists. Please sign in.');
      return;
    }

    // Create new user
    users[email] = {
      name,
      email,
      password: hashPassword(password),
      institution: institution || '',
      joinedAt: new Date().toISOString()
    };
    saveUsers(users);
    setCurrentUser(email);

    overlay.classList.add('hidden');
    document.getElementById('app-container').style.display = 'flex';
    updateSidebarForUser(users[email]);
    bootApp();

    const firstName = name.split(' ')[0];
    showToast(`🎉 Account created! Welcome to StudyFlow, ${firstName}!`, 'success');

    // Request notification permission on new signup
    if ('Notification' in window && Notification.permission === 'default') {
      Notification.requestPermission().then(p => {
        if (p === 'granted') {
          new Notification(`🎉 Welcome, ${firstName}!`, {
            body: 'StudyFlow will now send you smart reminders for tasks and study sessions.',
            icon: 'https://cdn-icons-png.flaticon.com/512/3602/3602123.png'
          });
        }
      });
    } else if ('Notification' in window && Notification.permission === 'granted') {
      new Notification(`🎉 Welcome, ${firstName}!`, {
        body: 'Your StudyFlow account is ready. Stay productive!',
        icon: 'https://cdn-icons-png.flaticon.com/512/3602/3602123.png'
      });
    }

    // Pre-fill settings with user's name and institution
    const savedSettings = JSON.parse(localStorage.getItem(userKey('settings'))) || {};
    savedSettings.name = name;
    if (institution) savedSettings.institution = institution;
    localStorage.setItem(userKey('settings'), JSON.stringify(savedSettings));
  });

  // --- LOGOUT BUTTON ---
  document.getElementById('logout-btn').addEventListener('click', () => {
    if (confirm('Are you sure you want to sign out?')) signOutUser();
  });
}
