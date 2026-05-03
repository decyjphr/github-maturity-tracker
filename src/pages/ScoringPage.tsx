import { useState, useMemo } from 'react';
import { useOKR } from '../context/OKRContext';
import {
  getPhaseShortName,
  getCategoriesForPhase,
  getScoreColor,
  getScoreLabel,
  computePhaseScore,
  PHASE_COLORS,
} from '../types/okr';
import { ChevronDown, ChevronRight, Check, X, Minus, ExternalLink, Link as LinkIcon, Search } from 'lucide-react';

export default function ScoringPage() {
  const { data, updateScore } = useOKR();
  const [activePhase, setActivePhase] = useState(0);
  const [expandedCats, setExpandedCats] = useState<Set<string>>(
    new Set(['__all__'])
  );
  const [filterCategory, setFilterCategory] = useState<string>('');
  const [searchQuery, setSearchQuery] = useState('');

  if (!data) return null;

  const phase = data.okrs[activePhase];
  const categories = useMemo(
    () => getCategoriesForPhase(phase.key_results),
    [phase]
  );

  // Build filtered key results with original indexes preserved
  const filteredByCategory = useMemo(() => {
    const indexed = phase.key_results.map((kr, idx) => ({ ...kr, globalIdx: idx }));
    let filtered = filterCategory
      ? indexed.filter((kr) => kr.category === filterCategory)
      : indexed;

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      filtered = filtered.filter(
        (kr) =>
          kr.key_result.toLowerCase().includes(q) ||
          kr.category.toLowerCase().includes(q) ||
          (kr.notes?.toLowerCase().includes(q) ?? false)
      );
    }

    // Group by category
    const grouped: Record<string, typeof filtered> = {};
    for (const kr of filtered) {
      if (!grouped[kr.category]) grouped[kr.category] = [];
      grouped[kr.category].push(kr);
    }
    return grouped;
  }, [phase.key_results, filterCategory, searchQuery]);

  const visibleCategories = Object.keys(filteredByCategory);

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

  const handleScoreChange = (krIndex: number, value: string) => {
    if (value === 'null') {
      updateScore(activePhase, krIndex, null);
      return;
    }
    const num = parseFloat(value);
    if (!isNaN(num) && num >= 0 && num <= 1) {
      updateScore(activePhase, krIndex, num);
    }
  };

  const quickScore = (krIndex: number, score: number | null) => {
    updateScore(activePhase, krIndex, score);
  };

  const phaseScore = computePhaseScore(phase.key_results);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-white mb-1">Score Key Results</h2>
        <p className="text-[#8b949e]">
          Set scores for each key result (0.0 – 1.0). Use quick buttons or type
          a value.
        </p>
      </div>

      {/* Phase tabs */}
      <div className="flex gap-2 overflow-x-auto pb-2">
        {data.okrs.map((p, i) => (
          <button
            key={p.phase}
            onClick={() => setActivePhase(i)}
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
          </button>
        ))}
      </div>

      {/* Phase score header */}
      <div className="bg-[#161b22] border border-[#30363d] rounded-lg p-4 flex items-center justify-between">
        <div>
          <span
            className="font-semibold"
            style={{ color: PHASE_COLORS[phase.phase] }}
          >
            {phase.phase}
          </span>
          <span className="text-[#8b949e] ml-3 text-sm">
            {phase.key_results.filter((kr) => kr.score !== null).length}/
            {phase.key_results.length} scored
          </span>
        </div>
        <div className="flex items-center gap-3">
          <select
            value={filterCategory}
            onChange={(e) => setFilterCategory(e.target.value)}
            className="bg-[#0d1117] border border-[#30363d] rounded-md px-3 py-1.5 text-sm text-[#e6edf3] focus:outline-none focus:border-[#58a6ff]"
          >
            <option value="">All Categories</option>
            {categories.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
          <span
            className="text-2xl font-bold"
            style={{ color: getScoreColor(phaseScore) }}
          >
            {getScoreLabel(phaseScore)}
          </span>
        </div>
      </div>

      {/* Search within phase */}
      <div className="relative">
        <Search
          size={16}
          className="absolute left-3 top-1/2 -translate-y-1/2 text-[#484f58]"
        />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Filter key results in this phase..."
          className="w-full pl-10 pr-4 py-2.5 bg-[#0d1117] border border-[#30363d] rounded-md text-sm text-[#e6edf3] placeholder-[#484f58] focus:outline-none focus:border-[#58a6ff]"
        />
      </div>

      {/* Category groups */}
      <div className="space-y-3">
        {visibleCategories.length === 0 && searchQuery && (
          <div className="text-center py-8 text-[#8b949e] text-sm">
            No key results match "{searchQuery}" in this phase.
          </div>
        )}
        {visibleCategories.map((cat) => {
          const catKRs = filteredByCategory[cat];
          const catScored = catKRs.filter((kr) => kr.score !== null);
          const catScore =
            catScored.length > 0
              ? catScored.reduce((s, kr) => s + (kr.score ?? 0), 0) /
                catScored.length
              : 0;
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
                    ({catScored.length}/{catKRs.length})
                  </span>
                </div>
                <span
                  className="font-bold"
                  style={{ color: getScoreColor(catScore) }}
                >
                  {getScoreLabel(catScore)}
                </span>
              </button>

              {expanded && (
                <div className="border-t border-[#30363d]">
                  {catKRs.map((kr) => (
                    <div
                      key={kr.globalIdx}
                      className="flex items-center gap-4 px-5 py-3 border-b border-[#21262d] last:border-b-0 hover:bg-[#0d1117]/30"
                    >
                      {/* Score indicator */}
                      <div
                        className="w-2 h-2 rounded-full flex-shrink-0"
                        style={{
                          backgroundColor:
                            kr.score === null
                              ? '#484f58'
                              : getScoreColor(kr.score),
                        }}
                      />

                      {/* Key result text */}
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

                      {/* Quick score buttons */}
                      <div className="flex items-center gap-1 flex-shrink-0">
                        <button
                          onClick={() => quickScore(kr.globalIdx, 0)}
                          title="Not started (0%)"
                          className={`w-7 h-7 rounded flex items-center justify-center text-xs cursor-pointer transition-colors ${
                            kr.score === 0
                              ? 'bg-[#f85149]/20 text-[#f85149] ring-1 ring-[#f85149]'
                              : 'bg-[#21262d] text-[#8b949e] hover:bg-[#30363d]'
                          }`}
                        >
                          <X size={12} />
                        </button>
                        <button
                          onClick={() => quickScore(kr.globalIdx, 0.5)}
                          title="In progress (50%)"
                          className={`w-7 h-7 rounded flex items-center justify-center text-xs cursor-pointer transition-colors ${
                            kr.score === 0.5
                              ? 'bg-[#d29922]/20 text-[#d29922] ring-1 ring-[#d29922]'
                              : 'bg-[#21262d] text-[#8b949e] hover:bg-[#30363d]'
                          }`}
                        >
                          <Minus size={12} />
                        </button>
                        <button
                          onClick={() => quickScore(kr.globalIdx, 1)}
                          title="Complete (100%)"
                          className={`w-7 h-7 rounded flex items-center justify-center text-xs cursor-pointer transition-colors ${
                            kr.score === 1
                              ? 'bg-[#3fb950]/20 text-[#3fb950] ring-1 ring-[#3fb950]'
                              : 'bg-[#21262d] text-[#8b949e] hover:bg-[#30363d]'
                          }`}
                        >
                          <Check size={12} />
                        </button>
                        <button
                          onClick={() => quickScore(kr.globalIdx, null)}
                          title="N/A"
                          className={`w-7 h-7 rounded flex items-center justify-center text-[10px] cursor-pointer transition-colors ${
                            kr.score === null
                              ? 'bg-[#484f58]/20 text-[#8b949e] ring-1 ring-[#484f58]'
                              : 'bg-[#21262d] text-[#8b949e] hover:bg-[#30363d]'
                          }`}
                        >
                          N/A
                        </button>
                      </div>

                      {/* Score input */}
                      <input
                        type="number"
                        min="0"
                        max="1"
                        step="0.1"
                        value={kr.score === null ? '' : kr.score}
                        onChange={(e) =>
                          handleScoreChange(
                            kr.globalIdx,
                            e.target.value === '' ? 'null' : e.target.value
                          )
                        }
                        placeholder="N/A"
                        className="w-16 px-2 py-1 bg-[#0d1117] border border-[#30363d] rounded text-sm text-center text-[#e6edf3] focus:outline-none focus:border-[#58a6ff] [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                      />
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
