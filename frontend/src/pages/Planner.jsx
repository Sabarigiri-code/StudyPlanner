import React, { useState, useMemo } from 'react';
import { GripVertical, Zap, Trophy, Clock, ChevronLeft, ChevronRight, Trash2 } from 'lucide-react';
import { getSubjectMeta } from '../data/studyDefaults';

const COLUMNS = [
  { id: 'queued', title: 'Queued', icon: <Clock size={18} className="text-slate-400" /> },
  { id: 'motion', title: 'In Motion', icon: <Zap size={18} className="text-amber-500" /> },
  { id: 'crushed', title: 'Crushed It', icon: <Trophy size={18} className="text-emerald-500" /> },
];

const getTaskCol = (t) => {
  if (t.completed || t.status === 'done') return 'crushed';
  if (t.status === 'motion') return 'motion';
  return 'queued';
};

const Planner = ({ tasks, onMoveTaskStatus, onDeleteTask }) => {
  const [draggedItem, setDraggedItem] = useState(null);

  const groupedTasks = useMemo(() => {
    const map = { queued: [], motion: [], crushed: [] };
    tasks.forEach((t) => {
      map[getTaskCol(t)].push(t);
    });
    return map;
  }, [tasks]);

  const handleDragStart = (e, task) => {
    setDraggedItem(task);
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleDragOver = (e) => {
    e.preventDefault();
  };

  const handleDrop = (e, colId) => {
    e.preventDefault();
    if (!draggedItem) return;
    onMoveTaskStatus(draggedItem.id, colId);
    setDraggedItem(null);
  };

  const stepColumn = (taskId, currentCol, dir) => {
    const order = ['queued', 'motion', 'crushed'];
    const idx = order.indexOf(currentCol);
    const nextIdx = idx + dir;
    if (nextIdx >= 0 && nextIdx < order.length) {
      onMoveTaskStatus(taskId, order[nextIdx]);
    }
  };

  return (
    <div className="flex flex-col gap-7 max-w-6xl pb-10 animate-in">
      <header>
        <h1 className="text-3xl font-black text-slate-900 tracking-tight mb-1">⚡ Power Track</h1>
        <p className="text-sm text-slate-500 font-medium">
          Drag cards across columns—or use quick arrow controls—to move tasks from backlog to completion.
        </p>
      </header>

      <div className="grid md:grid-cols-3 gap-5 min-h-[500px]">
        {COLUMNS.map((col) => {
          const colTasks = groupedTasks[col.id] || [];
          return (
            <div
              key={col.id}
              className="card bg-slate-50/70 p-5 flex flex-col gap-3.5"
              onDragOver={handleDragOver}
              onDrop={(e) => handleDrop(e, col.id)}
            >
              <div className="flex items-center gap-2.5 pb-2 border-b border-slate-200/70">
                {col.icon}
                <h3 className="text-sm font-black uppercase tracking-wider text-slate-800">{col.title}</h3>
                <span className="ml-auto bg-white border border-slate-200 text-slate-600 text-xs font-bold px-2.5 py-0.5 rounded-full">
                  {colTasks.length}
                </span>
              </div>

              <div className="flex-1 flex flex-col gap-3">
                {colTasks.length === 0 ? (
                  <div className="flex-1 flex items-center justify-center p-6 border-2 border-dashed border-slate-200 rounded-2xl text-xs font-bold uppercase tracking-wider text-slate-400">
                    Drop tasks here
                  </div>
                ) : (
                  colTasks.map((t) => {
                    const subMeta = getSubjectMeta(t.subject);
                    return (
                      <div
                        key={t.id}
                        draggable
                        onDragStart={(e) => handleDragStart(e, t)}
                        className="bg-white border border-slate-200/80 p-4 rounded-2xl flex flex-col gap-2.5 group cursor-grab active:cursor-grabbing shadow-sm hover:shadow-md transition-shadow"
                        style={{ borderLeft: `5px solid ${subMeta.color}` }}
                      >
                        <div className="flex justify-between items-center gap-2">
                          <span
                            className="px-2 py-0.5 rounded-full text-[10px] font-bold"
                            style={{
                              color: subMeta.color,
                              backgroundColor: `${subMeta.color}18`,
                            }}
                          >
                            {subMeta.icon} {subMeta.id}
                          </span>
                          <GripVertical size={15} className="text-slate-300 group-hover:text-slate-500" />
                        </div>

                        <p className={`text-sm font-bold leading-snug ${t.completed ? 'line-through text-slate-400' : 'text-slate-800'}`}>
                          {t.title}
                        </p>

                        <div className="flex items-center justify-between pt-1 border-t border-slate-100">
                          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                            {t.type || 'Revision'} • {t.priority || 'Medium'}
                          </span>
                          <div className="flex items-center gap-1">
                            {col.id !== 'queued' && (
                              <button
                                type="button"
                                onClick={() => stepColumn(t.id, col.id, -1)}
                                title="Move left"
                                className="p-1 rounded-lg text-slate-400 hover:text-indigo-600 hover:bg-indigo-50"
                              >
                                <ChevronLeft size={14} />
                              </button>
                            )}
                            {col.id !== 'crushed' && (
                              <button
                                type="button"
                                onClick={() => stepColumn(t.id, col.id, 1)}
                                title="Move right"
                                className="p-1 rounded-lg text-slate-400 hover:text-emerald-600 hover:bg-emerald-50"
                              >
                                <ChevronRight size={14} />
                              </button>
                            )}
                            {onDeleteTask && (
                              <button
                                type="button"
                                onClick={() => onDeleteTask(t.id)}
                                title="Delete task"
                                className="p-1 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50"
                              >
                                <Trash2 size={13} />
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default Planner;
