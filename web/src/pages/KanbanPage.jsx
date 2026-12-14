import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  DndContext,
  DragOverlay,
  PointerSensor,
  useSensor,
  useSensors,
  closestCorners,
} from '@dnd-kit/core';
import {
  SortableContext,
  useSortable,
  verticalListSortingStrategy,
  arrayMove,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { applicationApi } from '../services/api';
import toast from 'react-hot-toast';
import {
  Trash2, GripVertical, ExternalLink, StickyNote,
  CheckCircle, Briefcase, Clock, X,
} from 'lucide-react';
import clsx from 'clsx';

// ── Column config ─────────────────────────────────────────────────────────────
const COLUMNS = [
  { id: 'saved',     label: 'Saved',     emoji: '🔖', headerCls: 'bg-gray-50 border-gray-200',    countCls: 'bg-gray-200 text-gray-600' },
  { id: 'applied',   label: 'Applied',   emoji: '📤', headerCls: 'bg-blue-50 border-blue-200',   countCls: 'bg-blue-200 text-blue-700' },
  { id: 'interview', label: 'Interview', emoji: '🎙', headerCls: 'bg-yellow-50 border-yellow-200', countCls: 'bg-yellow-200 text-yellow-700' },
  { id: 'offer',     label: 'Offer',     emoji: '🎉', headerCls: 'bg-green-50 border-green-200', countCls: 'bg-green-200 text-green-700' },
  { id: 'rejected',  label: 'Rejected',  emoji: '❌', headerCls: 'bg-red-50 border-red-200',     countCls: 'bg-red-200 text-red-600' },
];

const COL_IDS = COLUMNS.map(c => c.id);

// ── Notes edit modal ──────────────────────────────────────────────────────────
function NotesModal({ app, onSave, onClose }) {
  const [text, setText] = useState(app.notes || '');
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    setSaving(true);
    try {
      await applicationApi.update(app._id, { notes: text });
      onSave(app._id, text);
      onClose();
    } catch {
      toast.error('Failed to save notes');
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <div className="fixed inset-0 bg-black/40 z-40" onClick={onClose} />
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl shadow-xl w-full max-w-md">
          <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
            <div>
              <p className="font-semibold text-gray-900">{app.job?.title}</p>
              <p className="text-xs text-gray-400">{app.job?.company}</p>
            </div>
            <button onClick={onClose} className="text-gray-400 hover:text-gray-700"><X size={18} /></button>
          </div>
          <div className="p-5">
            <label className="block text-sm font-medium text-gray-700 mb-2">Notes</label>
            <textarea
              className="w-full border border-gray-300 rounded-lg p-3 text-sm resize-none h-28 focus:outline-none focus:ring-2 focus:ring-brand-500"
              placeholder="Follow-up date, interviewer name, next steps…"
              value={text}
              onChange={e => setText(e.target.value)}
              autoFocus
            />
          </div>
          <div className="flex justify-end gap-3 px-5 pb-5">
            <button onClick={onClose} className="btn-secondary text-sm">Cancel</button>
            <button onClick={handleSave} disabled={saving} className="btn-primary text-sm">
              {saving ? 'Saving…' : 'Save Notes'}
            </button>
          </div>
        </div>
      </div>
    </>
  );
}

// ── Single card ───────────────────────────────────────────────────────────────
function AppCard({ app, onDelete, onNotes, isDragging = false }) {
  return (
    <div className={clsx(
      'bg-white rounded-xl border p-3 select-none transition-shadow',
      isDragging
        ? 'border-brand-400 shadow-lg rotate-1 opacity-90'
        : 'border-gray-200 shadow-sm hover:shadow-md hover:border-gray-300'
    )}>
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-sm font-semibold text-gray-900 truncate">{app.job?.title || 'Unknown Role'}</p>
          <p className="text-xs text-gray-400 truncate">{app.job?.company}</p>
        </div>
        <div className="flex gap-1 flex-shrink-0">
          <button
            onClick={() => onNotes(app)}
            className="text-gray-300 hover:text-brand-500 transition-colors"
            title="Notes"
          >
            <StickyNote size={13} />
          </button>
          <button
            onClick={() => onDelete(app._id)}
            className="text-gray-300 hover:text-red-500 transition-colors"
            title="Remove"
          >
            <Trash2 size={13} />
          </button>
        </div>
      </div>

      {app.job?.location && (
        <p className="text-xs text-gray-400 mt-1.5 flex items-center gap-1">
          📍 {app.job.location}
        </p>
      )}

      {app.notes && (
        <p className="text-xs text-brand-600 mt-1.5 italic truncate">📝 {app.notes}</p>
      )}

      {app.job?.type && (
        <span className={clsx('badge mt-2 text-xs', {
          'bg-blue-100 text-blue-700': app.job.type === 'internship',
          'bg-green-100 text-green-700': app.job.type === 'full-time',
          'bg-purple-100 text-purple-700': app.job.type === 'part-time',
        })}>
          {app.job.type}
        </span>
      )}
    </div>
  );
}

// ── Sortable card wrapper ─────────────────────────────────────────────────────
function SortableCard({ app, onDelete, onNotes }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: app._id,
    data: { type: 'card', app },
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.3 : 1,
  };

  return (
    <div ref={setNodeRef} style={style}>
      <div className="flex items-start gap-1.5">
        <button
          {...attributes}
          {...listeners}
          className="mt-3 text-gray-300 hover:text-gray-500 cursor-grab active:cursor-grabbing flex-shrink-0"
        >
          <GripVertical size={14} />
        </button>
        <div className="flex-1 min-w-0">
          <AppCard app={app} onDelete={onDelete} onNotes={onNotes} />
        </div>
      </div>
    </div>
  );
}

// ── Column drop zone ──────────────────────────────────────────────────────────
function KanbanColumn({ col, apps, onDelete, onNotes, isOver }) {
  const { setNodeRef } = useSortable({
    id: col.id,
    data: { type: 'column' },
  });

  return (
    <div
      ref={setNodeRef}
      className={clsx(
        'flex-shrink-0 w-64 rounded-xl border flex flex-col transition-all',
        col.headerCls,
        isOver && 'ring-2 ring-brand-400 ring-offset-1'
      )}
    >
      {/* Column header */}
      <div className={clsx('px-3 py-2.5 border-b flex items-center justify-between', col.headerCls)}>
        <span className="text-sm font-semibold text-gray-700">
          {col.emoji} {col.label}
        </span>
        <span className={clsx('text-xs rounded-full px-2 py-0.5 font-semibold', col.countCls)}>
          {apps.length}
        </span>
      </div>

      {/* Cards */}
      <div className={clsx(
        'flex-1 p-2 space-y-2 min-h-32',
        isOver && 'bg-brand-50/50'
      )}>
        <SortableContext items={apps.map(a => a._id)} strategy={verticalListSortingStrategy}>
          {apps.map(app => (
            <SortableCard
              key={app._id}
              app={app}
              onDelete={onDelete}
              onNotes={onNotes}
            />
          ))}
        </SortableContext>
        {apps.length === 0 && (
          <div className={clsx(
            'flex flex-col items-center justify-center h-24 rounded-lg border-2 border-dashed transition-colors',
            isOver ? 'border-brand-300 bg-brand-50' : 'border-gray-200'
          )}>
            <p className="text-xs text-gray-300">Drop here</p>
          </div>
        )}
      </div>
    </div>
  );
}

// ── Stats bar ─────────────────────────────────────────────────────────────────
function StatsBar({ columns }) {
  const total = COL_IDS.reduce((acc, id) => acc + (columns[id]?.length || 0), 0);
  const offers = columns['offer']?.length || 0;
  const interviews = columns['interview']?.length || 0;
  const applied = columns['applied']?.length || 0;
  const convRate = total > 0 ? Math.round((offers / total) * 100) : 0;

  return (
    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
      {[
        { label: 'Total Tracked', value: total, icon: Briefcase, color: 'text-brand-600' },
        { label: 'Applied', value: applied, icon: ExternalLink, color: 'text-blue-600' },
        { label: 'Interviews', value: interviews, icon: Clock, color: 'text-yellow-600' },
        { label: 'Offers', value: offers, icon: CheckCircle, color: 'text-green-600' },
      ].map(({ label, value, icon: Icon, color }) => (
        <div key={label} className="card py-3 px-4">
          <div className={clsx('flex items-center gap-1.5 mb-1', color)}>
            <Icon size={14} />
            <span className="text-xs font-medium text-gray-500">{label}</span>
          </div>
          <p className={clsx('text-2xl font-bold', color)}>{value}</p>
        </div>
      ))}
    </div>
  );
}

// ── Main page ─────────────────────────────────────────────────────────────────
export default function KanbanPage() {
  const [columns, setColumns] = useState(() =>
    Object.fromEntries(COL_IDS.map(id => [id, []]))
  );
  const [loading, setLoading] = useState(true);
  const [activeCard, setActiveCard] = useState(null);
  const [overColId, setOverColId] = useState(null);
  const [notesApp, setNotesApp] = useState(null);
  const pendingMoves = useRef(new Map()); // appId → timeout

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } })
  );

  // ── Load ────────────────────────────────────────────────────────────────────
  const fetchKanban = useCallback(async () => {
    try {
      const res = await applicationApi.kanban();
      setColumns(res.data.data.columns || Object.fromEntries(COL_IDS.map(id => [id, []])));
    } catch {
      toast.error('Failed to load applications');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchKanban(); }, [fetchKanban]);

  // ── Find which column contains an appId ─────────────────────────────────────
  const findColForApp = useCallback((appId) => {
    return COL_IDS.find(colId => columns[colId]?.some(a => a._id === appId));
  }, [columns]);

  // ── Drag handlers ───────────────────────────────────────────────────────────
  const handleDragStart = ({ active }) => {
    const colId = findColForApp(active.id);
    if (!colId) return;
    const app = columns[colId].find(a => a._id === active.id);
    setActiveCard(app || null);
  };

  const handleDragOver = ({ active, over }) => {
    if (!over) { setOverColId(null); return; }
    const overId = over.id;
    // over a column directly
    if (COL_IDS.includes(overId)) {
      setOverColId(overId);
      return;
    }
    // over another card — find its column
    const targetCol = findColForApp(overId);
    setOverColId(targetCol || null);
  };

  const handleDragEnd = ({ active, over }) => {
    setActiveCard(null);
    setOverColId(null);
    if (!over) return;

    const activeId = active.id;
    const overId = over.id;
    const sourceColId = findColForApp(activeId);
    if (!sourceColId) return;

    // Determine target column
    const targetColId = COL_IDS.includes(overId)
      ? overId
      : findColForApp(overId) || sourceColId;

    if (sourceColId === targetColId) {
      // Reorder within column
      const col = columns[sourceColId];
      const oldIdx = col.findIndex(a => a._id === activeId);
      const newIdx = col.findIndex(a => a._id === overId);
      if (oldIdx !== -1 && newIdx !== -1 && oldIdx !== newIdx) {
        setColumns(prev => ({
          ...prev,
          [sourceColId]: arrayMove(prev[sourceColId], oldIdx, newIdx),
        }));
      }
      return;
    }

    // Move to different column — optimistic update
    const app = columns[sourceColId].find(a => a._id === activeId);
    if (!app) return;

    setColumns(prev => ({
      ...prev,
      [sourceColId]: prev[sourceColId].filter(a => a._id !== activeId),
      [targetColId]: [{ ...app, status: targetColId }, ...prev[targetColId]],
    }));

    // Debounce API call (cancel if card is moved again quickly)
    if (pendingMoves.current.has(activeId)) {
      clearTimeout(pendingMoves.current.get(activeId));
    }
    const tid = setTimeout(async () => {
      try {
        await applicationApi.update(activeId, { status: targetColId });
        pendingMoves.current.delete(activeId);
      } catch {
        toast.error('Move failed — reverting');
        fetchKanban(); // revert on error
      }
    }, 400);
    pendingMoves.current.set(activeId, tid);

    const col = COLUMNS.find(c => c.id === targetColId);
    toast.success(`Moved to ${col?.label || targetColId}`);
  };

  // ── Delete ──────────────────────────────────────────────────────────────────
  const handleDelete = async (appId) => {
    if (!window.confirm('Remove this application from tracking?')) return;
    const colId = findColForApp(appId);
    if (!colId) return;

    // Optimistic
    setColumns(prev => ({
      ...prev,
      [colId]: prev[colId].filter(a => a._id !== appId),
    }));

    try {
      await applicationApi.delete(appId);
      toast.success('Removed');
    } catch {
      toast.error('Delete failed');
      fetchKanban();
    }
  };

  // ── Notes ───────────────────────────────────────────────────────────────────
  const handleNotesSaved = (appId, notes) => {
    setColumns(prev => {
      const colId = COL_IDS.find(id => prev[id]?.some(a => a._id === appId));
      if (!colId) return prev;
      return {
        ...prev,
        [colId]: prev[colId].map(a => a._id === appId ? { ...a, notes } : a),
      };
    });
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-24 text-gray-400 gap-3">
        <div className="animate-spin w-8 h-8 border-4 border-brand-500 border-t-transparent rounded-full" />
        <p>Loading your tracker…</p>
      </div>
    );
  }

  const totalApps = COL_IDS.reduce((acc, id) => acc + (columns[id]?.length || 0), 0);

  return (
    <div className="space-y-5 max-w-full">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Application Tracker</h1>
          <p className="text-gray-500 text-sm mt-0.5">
            Drag cards between columns · {totalApps} application{totalApps !== 1 ? 's' : ''} tracked
          </p>
        </div>
        <button onClick={fetchKanban} className="btn-secondary text-sm">↻ Refresh</button>
      </div>

      {/* Stats */}
      <StatsBar columns={columns} />

      {/* Board */}
      <DndContext
        sensors={sensors}
        collisionDetection={closestCorners}
        onDragStart={handleDragStart}
        onDragOver={handleDragOver}
        onDragEnd={handleDragEnd}
      >
        <div className="flex gap-4 overflow-x-auto pb-4 pt-1">
          {COLUMNS.map(col => (
            <KanbanColumn
              key={col.id}
              col={col}
              apps={columns[col.id] || []}
              onDelete={handleDelete}
              onNotes={setNotesApp}
              isOver={overColId === col.id}
            />
          ))}
        </div>

        {/* Drag overlay — ghost card that follows the cursor */}
        <DragOverlay dropAnimation={{ duration: 200, easing: 'ease' }}>
          {activeCard && (
            <div className="w-64 pl-5">
              <AppCard app={activeCard} onDelete={() => {}} onNotes={() => {}} isDragging />
            </div>
          )}
        </DragOverlay>
      </DndContext>

      {/* Notes modal */}
      {notesApp && (
        <NotesModal
          app={notesApp}
          onSave={handleNotesSaved}
          onClose={() => setNotesApp(null)}
        />
      )}
    </div>
  );
}
