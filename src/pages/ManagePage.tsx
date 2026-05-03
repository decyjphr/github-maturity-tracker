import { useState, useMemo, useRef } from 'react';
import { useOKR } from '../context/OKRContext';
import {
  getPhaseShortName,
  getCategoriesForPhase,
  getAllCategories,
  getScoreColor,
  getScoreLabel,
  PHASE_COLORS,
  type KeyResult,
} from '../types/okr';
import {
  Plus,
  Pencil,
  Trash2,
  Save,
  XCircle,
  ExternalLink,
  Link as LinkIcon,
  ChevronDown,
  ChevronRight,
  Search,
  GripVertical,
} from 'lucide-react';

interface FormState {
  key_result: string;
  category: string;
  newCategory: string;
  score: string;
  notes: string;
  link: string;
  targetPhase: number;
}

const emptyForm: FormState = {
  key_result: '',
  category: '',
  newCategory: '',
  score: '0',
  notes: '',
  link: '',
  targetPhase: 0,
};

function formToKR(form: FormState): KeyResult {
  const category = form.newCategory.trim() || form.category;
  const scoreVal = form.score === '' ? null : parseFloat(form.score);
  return {
    key_result: form.key_result.trim(),
    category,
    score: scoreVal !== null && !isNaN(scoreVal) ? scoreVal : null,
    notes: form.notes.trim() || undefined,
    link: form.link.trim() || undefined,
  };
}

function krToForm(kr: KeyResult, phaseIndex: number): FormState {
  return {
    key_result: kr.key_result,
    category: kr.category,
    newCategory: '',
    score: kr.score === null ? '' : String(kr.score),
    notes: kr.notes ?? '',
    link: kr.link ?? '',
    targetPhase: phaseIndex,
  };
}

export default function ManagePage() {
  const { data, addKeyResult, updateKeyResult, moveKeyResult, reorderKeyResult, deleteKeyResult } = useOKR();
  const [activePhase, setActivePhase] = useState(0);
  const [expandedCats, setExpandedCats] = useState<Set<string>>(
    new Set(['__all__'])
  );
  const [searchQuery, setSearchQuery] = useState('');

  // Modal state
  const [showModal, setShowModal] = useState(false);
  const [editTarget, setEditTarget] = useState<number | null>(null); // null = add, number = edit index
  const [form, setForm] = useState<FormState>(emptyForm);

  // Delete confirmation
  const [deleteTarget, setDeleteTarget] = useState<{
    idx: number;
    name: string;
  } | null>(null);

  // Drag-and-drop state
  const dragItem = useRef<{ globalIdx: number; category: string } | null>(null);
  const [dropTarget, setDropTarget] = useState<number | null>(null);

  if (!data) return null;

  const phase = data.okrs[activePhase];
  const categories = useMemo(
    () => getCategoriesForPhase(phase.key_results),
    [phase]
  );
  const allCategories = getAllCategories(data);

  const filteredKRsByCategory = useMemo(() => {
    const query = searchQuery.toLowerCase();
    const indexed = phase.key_results.map((kr, idx) => ({ ...kr, globalIdx: idx }));
    const filtered = query
      ? indexed.filter(
          (kr) =>
            kr.key_result.toLowerCase().includes(query) ||
            kr.category.toLowerCase().includes(query) ||
            (kr.notes?.toLowerCase().includes(query) ?? false)
        )
      : indexed;

    const grouped: Record<string, typeof filtered> = {};
    for (const kr of filtered) {
      if (!grouped[kr.category]) grouped[kr.category] = [];
      grouped[kr.category].push(kr);
    }
    return grouped;
  }, [phase.key_results, searchQuery]);

  const visibleCategories = Object.keys(filteredKRsByCategory);

  const toggleCategory = (cat: string) => {
    setExpandedCats((prev) => {
      const next = new Set(prev);
      if (next.has(cat)) next.delete(cat);
      else next.add(cat);
      return next;
    });
  };

  const isCatExpanded = (cat: string) =>
    expandedCats.has('__all__') || expandedCats.has(cat);

  const openAddModal = () => {
    setEditTarget(null);
    setForm({ ...emptyForm, category: categories[0] ?? '', targetPhase: activePhase });
    setShowModal(true);
  };

  const openEditModal = (krIndex: number) => {
    setEditTarget(krIndex);
    setForm(krToForm(phase.key_results[krIndex], activePhase));
    setShowModal(true);
  };

  const confirmDelete = (krIndex: number) => {
    setDeleteTarget({
      idx: krIndex,
      name: phase.key_results[krIndex].key_result,
    });
  };

  const handleSave = () => {
    if (!form.key_result.trim()) return;
    if (!form.category && !form.newCategory.trim()) return;

    const kr = formToKR(form);

    if (editTarget !== null) {
      const targetPhaseIdx = form.targetPhase;
      if (targetPhaseIdx !== activePhase) {
        // Move to a different phase (removes from source, adds to target with updates)
        moveKeyResult(activePhase, editTarget, targetPhaseIdx, kr);
      } else {
        updateKeyResult(activePhase, editTarget, kr);
      }
    } else {
      addKeyResult(form.targetPhase, kr);
    }
    setShowModal(false);
  };

  const handleDelete = () => {
    if (deleteTarget) {
      deleteKeyResult(activePhase, deleteTarget.idx);
      setDeleteTarget(null);
    }
  };

  const updateField = (field: keyof FormState, value: string | number) =>
    setForm((prev) => ({ ...prev, [field]: value }));

  // Drag-and-drop handlers
  const canDrag = !searchQuery; // disable reorder while filtering

  const handleDragStart = (globalIdx: number, category: string) => {
    dragItem.current = { globalIdx, category };
  };

  const handleDragOver = (e: React.DragEvent, globalIdx: number, category: string) => {
    e.preventDefault();
    if (!dragItem.current) return;
    // Only allow drops within the same category
    if (dragItem.current.category !== category) return;
    if (dragItem.current.globalIdx === globalIdx) {
      setDropTarget(null);
      return;
    }
    setDropTarget(globalIdx);
  };

  const handleDrop = (e: React.DragEvent, globalIdx: number, category: string) => {
    e.preventDefault();
    if (!dragItem.current) return;
    if (dragItem.current.category !== category) return;
    if (dragItem.current.globalIdx !== globalIdx) {
      reorderKeyResult(activePhase, dragItem.current.globalIdx, globalIdx);
    }
    dragItem.current = null;
    setDropTarget(null);
  };

  const handleDragEnd = () => {
    dragItem.current = null;
    setDropTarget(null);
  };

  const inputClass =
    'w-full px-3 py-2 bg-[#0d1117] border border-[#30363d] rounded-md text-sm text-[#e6edf3] placeholder-[#484f58] focus:outline-none focus:border-[#58a6ff] focus:ring-1 focus:ring-[#58a6ff]';
  const labelClass = 'block text-xs font-medium text-[#8b949e] mb-1.5';

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-white mb-1">Manage OKRs</h2>
          <p className="text-[#8b949e]">
            Create, edit, and delete key results. Add documentation links for
            reference.
          </p>
        </div>
        <button
          onClick={openAddModal}
          className="flex items-center gap-2 px-4 py-2 bg-[#238636] hover:bg-[#2ea043] text-white rounded-md text-sm font-medium transition-colors cursor-pointer"
        >
          <Plus size={16} />
          Add Key Result
        </button>
      </div>

      {/* Phase tabs */}
      <div className="flex gap-2 overflow-x-auto pb-2">
        {data.okrs.map((p, i) => (
          <button
            key={p.phase}
            onClick={() => {
              setActivePhase(i);
              setSearchQuery('');
            }}
            className={`px-4 py-2 rounded-md text-sm font-medium whitespace-nowrap transition-colors cursor-pointer ${
              i === activePhase
                ? 'text-white'
                : 'text-[#8b949e] hover:text-white bg-[#161b22] hover:bg-[#161b22]/80'
            }`}
            style={
              i === activePhase
                ? {
                    backgroundColor: PHASE_COLORS[p.phase] + '30',
                    borderBottom: `2px solid ${PHASE_COLORS[p.phase]}`,
                    color: PHASE_COLORS[p.phase],
                  }
                : undefined
            }
          >
            {getPhaseShortName(p.phase)}
            <span className="ml-1.5 text-xs opacity-70">
              ({p.key_results.length})
            </span>
          </button>
        ))}
      </div>

      {/* Search */}
      <div className="relative">
        <Search
          size={16}
          className="absolute left-3 top-1/2 -translate-y-1/2 text-[#484f58]"
        />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search key results..."
          className="w-full pl-10 pr-4 py-2.5 bg-[#0d1117] border border-[#30363d] rounded-md text-sm text-[#e6edf3] placeholder-[#484f58] focus:outline-none focus:border-[#58a6ff]"
        />
      </div>

      {/* Category groups */}
      <div className="space-y-3">
        {visibleCategories.length === 0 && (
          <div className="text-center py-12 text-[#8b949e]">
            {searchQuery
              ? 'No key results match your search.'
              : 'No key results in this phase. Click "Add Key Result" to create one.'}
          </div>
        )}

        {visibleCategories.map((cat) => {
          const catKRs = filteredKRsByCategory[cat];
          const expanded = isCatExpanded(cat);

          return (
            <div
              key={cat}
              className="bg-[#161b22] border border-[#30363d] rounded-lg overflow-hidden"
            >
              <button
                onClick={() => toggleCategory(cat)}
                className="w-full flex items-center justify-between px-5 py-3 hover:bg-[#0d1117]/50 transition-colors cursor-pointer"
              >
                <div className="flex items-center gap-2">
                  {expanded ? (
                    <ChevronDown size={16} className="text-[#8b949e]" />
                  ) : (
                    <ChevronRight size={16} className="text-[#8b949e]" />
                  )}
                  <span className="font-medium text-white">{cat}</span>
                  <span className="text-xs text-[#484f58]">
                    ({catKRs.length})
                  </span>
                </div>
              </button>

              {expanded && (
                <div className="border-t border-[#30363d]">
                  {catKRs.map((kr) => (
                    <div
                      key={kr.globalIdx}
                      draggable={canDrag}
                      onDragStart={() => handleDragStart(kr.globalIdx, cat)}
                      onDragOver={(e) => handleDragOver(e, kr.globalIdx, cat)}
                      onDrop={(e) => handleDrop(e, kr.globalIdx, cat)}
                      onDragEnd={handleDragEnd}
                      className={`flex items-start gap-3 px-5 py-3 border-b last:border-b-0 hover:bg-[#0d1117]/30 group transition-colors ${
                        dropTarget === kr.globalIdx
                          ? 'border-indigo-500 border-2'
                          : 'border-[#21262d]'
                      }`}
                    >
                      {/* Drag handle */}
                      {canDrag && (
                        <span
                          className="flex-shrink-0 mt-0.5 cursor-grab active:cursor-grabbing text-[#484f58] hover:text-[#8b949e] select-none"
                          title="Drag to reorder"
                        >
                          <GripVertical size={16} />
                        </span>
                      )}

                      {/* Score indicator */}
                      <div
                        className="w-2 h-2 rounded-full flex-shrink-0 mt-1.5"
                        style={{
                          backgroundColor:
                            kr.score === null
                              ? '#484f58'
                              : getScoreColor(kr.score),
                        }}
                      />

                      {/* Content */}
                      <div className="flex-1 min-w-0">
                        <div className="text-sm text-[#e6edf3] leading-snug">
                          {kr.key_result}
                        </div>
                        {kr.notes && (
                          <div className="text-xs text-[#484f58] mt-0.5">
                            {kr.notes}
                          </div>
                        )}
                        {kr.link && (
                          <a
                            href={kr.link}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-xs text-[#58a6ff] hover:underline mt-1"
                          >
                            <LinkIcon size={10} />
                            Documentation
                            <ExternalLink size={10} />
                          </a>
                        )}
                      </div>

                      {/* Score badge */}
                      <span
                        className="text-xs font-bold px-2 py-0.5 rounded flex-shrink-0"
                        style={{
                          backgroundColor:
                            kr.score === null
                              ? '#484f5820'
                              : getScoreColor(kr.score) + '20',
                          color:
                            kr.score === null
                              ? '#8b949e'
                              : getScoreColor(kr.score),
                        }}
                      >
                        {getScoreLabel(kr.score)}
                      </span>

                      {/* Action buttons */}
                      <div className="flex items-center gap-1 flex-shrink-0 opacity-0 group-hover:opacity-100 transition-opacity">
                        <button
                          onClick={() => openEditModal(kr.globalIdx)}
                          title="Edit"
                          className="w-7 h-7 rounded flex items-center justify-center text-[#8b949e] hover:text-[#58a6ff] hover:bg-[#58a6ff]/10 cursor-pointer transition-colors"
                        >
                          <Pencil size={13} />
                        </button>
                        <button
                          onClick={() => confirmDelete(kr.globalIdx)}
                          title="Delete"
                          className="w-7 h-7 rounded flex items-center justify-center text-[#8b949e] hover:text-[#f85149] hover:bg-[#f85149]/10 cursor-pointer transition-colors"
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Add/Edit Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60">
          <div className="bg-[#161b22] border border-[#30363d] rounded-xl w-full max-w-lg mx-4 shadow-2xl">
            <div className="flex items-center justify-between px-6 py-4 border-b border-[#30363d]">
              <h3 className="text-lg font-semibold text-white">
                {editTarget !== null ? 'Edit Key Result' : 'Add Key Result'}
              </h3>
              <button
                onClick={() => setShowModal(false)}
                className="text-[#8b949e] hover:text-white cursor-pointer"
              >
                <XCircle size={20} />
              </button>
            </div>

            <div className="px-6 py-5 space-y-4">
              {/* Phase */}
              <div>
                <label className={labelClass}>Phase</label>
                <select
                  value={form.targetPhase}
                  onChange={(e) =>
                    updateField('targetPhase', Number(e.target.value))
                  }
                  className={inputClass}
                >
                  {data!.okrs.map((p, i) => (
                    <option key={p.phase} value={i}>
                      {p.phase}
                      {i === activePhase ? ' (current)' : ''}
                    </option>
                  ))}
                </select>
              </div>

              {/* Key Result */}
              <div>
                <label className={labelClass}>
                  Key Result <span className="text-[#f85149]">*</span>
                </label>
                <textarea
                  value={form.key_result}
                  onChange={(e) => updateField('key_result', e.target.value)}
                  placeholder="Describe the key result..."
                  rows={2}
                  className={inputClass + ' resize-none'}
                />
              </div>

              {/* Category */}
              <div>
                <label className={labelClass}>
                  Category <span className="text-[#f85149]">*</span>
                </label>
                <select
                  value={form.category}
                  onChange={(e) => updateField('category', e.target.value)}
                  className={inputClass}
                >
                  <option value="">— Select existing —</option>
                  {allCategories.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
                <div className="mt-2">
                  <input
                    type="text"
                    value={form.newCategory}
                    onChange={(e) => updateField('newCategory', e.target.value)}
                    placeholder="Or type a new category name..."
                    className={inputClass}
                  />
                  {form.newCategory.trim() && (
                    <p className="text-xs text-[#d29922] mt-1">
                      New category will override the selection above.
                    </p>
                  )}
                </div>
              </div>

              {/* Score */}
              <div>
                <label className={labelClass}>Score (0.0 – 1.0, blank for N/A)</label>
                <input
                  type="number"
                  min="0"
                  max="1"
                  step="0.1"
                  value={form.score}
                  onChange={(e) => updateField('score', e.target.value)}
                  placeholder="N/A"
                  className={inputClass + ' [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none'}
                />
              </div>

              {/* Notes */}
              <div>
                <label className={labelClass}>Notes</label>
                <input
                  type="text"
                  value={form.notes}
                  onChange={(e) => updateField('notes', e.target.value)}
                  placeholder="Optional notes..."
                  className={inputClass}
                />
              </div>

              {/* Link */}
              <div>
                <label className={labelClass}>
                  <span className="flex items-center gap-1">
                    <LinkIcon size={12} />
                    Documentation Link
                  </span>
                </label>
                <input
                  type="url"
                  value={form.link}
                  onChange={(e) => updateField('link', e.target.value)}
                  placeholder="https://docs.github.com/..."
                  className={inputClass}
                />
                <p className="text-xs text-[#484f58] mt-1">
                  Link to documentation or reference material for this key
                  result.
                </p>
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-[#30363d]">
              <button
                onClick={() => setShowModal(false)}
                className="px-4 py-2 text-sm text-[#8b949e] hover:text-white bg-[#21262d] hover:bg-[#30363d] rounded-md transition-colors cursor-pointer border border-[#30363d]"
              >
                Cancel
              </button>
              <button
                onClick={handleSave}
                disabled={
                  !form.key_result.trim() ||
                  (!form.category && !form.newCategory.trim())
                }
                className="flex items-center gap-2 px-4 py-2 text-sm text-white bg-[#238636] hover:bg-[#2ea043] rounded-md font-medium transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <Save size={14} />
                {editTarget !== null ? 'Save Changes' : 'Add Key Result'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60">
          <div className="bg-[#161b22] border border-[#30363d] rounded-xl w-full max-w-md mx-4 shadow-2xl">
            <div className="px-6 py-4 border-b border-[#30363d]">
              <h3 className="text-lg font-semibold text-white">
                Delete Key Result
              </h3>
            </div>
            <div className="px-6 py-5">
              <p className="text-sm text-[#8b949e]">
                Are you sure you want to delete this key result?
              </p>
              <p className="text-sm text-[#e6edf3] mt-2 bg-[#0d1117] rounded-md p-3 border border-[#21262d]">
                "{deleteTarget.name}"
              </p>
            </div>
            <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-[#30363d]">
              <button
                onClick={() => setDeleteTarget(null)}
                className="px-4 py-2 text-sm text-[#8b949e] hover:text-white bg-[#21262d] hover:bg-[#30363d] rounded-md transition-colors cursor-pointer border border-[#30363d]"
              >
                Cancel
              </button>
              <button
                onClick={handleDelete}
                className="flex items-center gap-2 px-4 py-2 text-sm text-white bg-[#da3633] hover:bg-[#f85149] rounded-md font-medium transition-colors cursor-pointer"
              >
                <Trash2 size={14} />
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
