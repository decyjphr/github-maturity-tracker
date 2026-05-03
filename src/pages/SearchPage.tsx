import { useState, useMemo } from 'react';
import { useOKR } from '../context/OKRContext';
import {
  getPhaseShortName,
  getScoreColor,
  getScoreLabel,
  PHASE_COLORS,
} from '../types/okr';
import {
  Search,
  ExternalLink,
  Link as LinkIcon,
  Filter,
} from 'lucide-react';

interface SearchResult {
  phaseIndex: number;
  phase: string;
  krIndex: number;
  key_result: string;
  category: string;
  score: number | null;
  notes?: string;
  link?: string;
}

export default function SearchPage() {
  const { data } = useOKR();
  const [query, setQuery] = useState('');
  const [filterPhase, setFilterPhase] = useState<string>('');
  const [filterCategory, setFilterCategory] = useState<string>('');
  const [filterScore, setFilterScore] = useState<string>('');

  if (!data) return null;

  const allCategories = useMemo(() => {
    const cats = new Set<string>();
    data.okrs.forEach((p) =>
      p.key_results.forEach((kr) => cats.add(kr.category))
    );
    return [...cats].sort();
  }, [data]);

  const results = useMemo<SearchResult[]>(() => {
    const q = query.toLowerCase().trim();
    const matches: SearchResult[] = [];

    data.okrs.forEach((phase, phaseIndex) => {
      if (filterPhase && phase.phase !== filterPhase) return;

      phase.key_results.forEach((kr, krIndex) => {
        if (filterCategory && kr.category !== filterCategory) return;

        if (filterScore === 'complete' && kr.score !== 1) return;
        if (filterScore === 'partial' && (kr.score === null || kr.score === 0 || kr.score === 1)) return;
        if (filterScore === 'not-started' && kr.score !== 0) return;
        if (filterScore === 'na' && kr.score !== null) return;

        if (q) {
          const haystack = [
            kr.key_result,
            kr.category,
            kr.notes ?? '',
            kr.link ?? '',
          ]
            .join(' ')
            .toLowerCase();
          if (!haystack.includes(q)) return;
        }

        matches.push({
          phaseIndex,
          phase: phase.phase,
          krIndex,
          key_result: kr.key_result,
          category: kr.category,
          score: kr.score,
          notes: kr.notes,
          link: kr.link,
        });
      });
    });

    return matches;
  }, [data, query, filterPhase, filterCategory, filterScore]);

  // Group results by phase
  const groupedByPhase = useMemo(() => {
    const groups: Record<string, SearchResult[]> = {};
    for (const r of results) {
      if (!groups[r.phase]) groups[r.phase] = [];
      groups[r.phase].push(r);
    }
    return groups;
  }, [results]);

  const highlightMatch = (text: string) => {
    if (!query.trim()) return text;
    const q = query.trim();
    const idx = text.toLowerCase().indexOf(q.toLowerCase());
    if (idx === -1) return text;
    return (
      <>
        {text.slice(0, idx)}
        <mark className="bg-[#d29922]/30 text-[#d29922] rounded px-0.5">
          {text.slice(idx, idx + q.length)}
        </mark>
        {text.slice(idx + q.length)}
      </>
    );
  };

  const totalKRs = data.okrs.reduce(
    (sum, p) => sum + p.key_results.length,
    0
  );

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-white mb-1">
          Search Key Results
        </h2>
        <p className="text-[#8b949e]">
          Search across all phases and categories.{' '}
          <span className="text-[#484f58]">
            {totalKRs} total key results
          </span>
        </p>
      </div>

      {/* Search bar */}
      <div className="relative">
        <Search
          size={18}
          className="absolute left-4 top-1/2 -translate-y-1/2 text-[#484f58]"
        />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder='Search key results, categories, notes... (e.g. "ruleset")'
          autoFocus
          className="w-full pl-12 pr-4 py-3 bg-[#0d1117] border border-[#30363d] rounded-lg text-[#e6edf3] placeholder-[#484f58] focus:outline-none focus:border-[#58a6ff] focus:ring-1 focus:ring-[#58a6ff] text-sm"
        />
      </div>

      {/* Filters */}
      <div className="flex items-center gap-3 flex-wrap">
        <Filter size={14} className="text-[#484f58]" />
        <select
          value={filterPhase}
          onChange={(e) => setFilterPhase(e.target.value)}
          className="bg-[#0d1117] border border-[#30363d] rounded-md px-3 py-1.5 text-sm text-[#e6edf3] focus:outline-none focus:border-[#58a6ff]"
        >
          <option value="">All Phases</option>
          {data.okrs.map((p) => (
            <option key={p.phase} value={p.phase}>
              {getPhaseShortName(p.phase)}
            </option>
          ))}
        </select>
        <select
          value={filterCategory}
          onChange={(e) => setFilterCategory(e.target.value)}
          className="bg-[#0d1117] border border-[#30363d] rounded-md px-3 py-1.5 text-sm text-[#e6edf3] focus:outline-none focus:border-[#58a6ff]"
        >
          <option value="">All Categories</option>
          {allCategories.map((cat) => (
            <option key={cat} value={cat}>
              {cat}
            </option>
          ))}
        </select>
        <select
          value={filterScore}
          onChange={(e) => setFilterScore(e.target.value)}
          className="bg-[#0d1117] border border-[#30363d] rounded-md px-3 py-1.5 text-sm text-[#e6edf3] focus:outline-none focus:border-[#58a6ff]"
        >
          <option value="">Any Score</option>
          <option value="complete">Complete (100%)</option>
          <option value="partial">In Progress (1–99%)</option>
          <option value="not-started">Not Started (0%)</option>
          <option value="na">N/A</option>
        </select>

        {(query || filterPhase || filterCategory || filterScore) && (
          <button
            onClick={() => {
              setQuery('');
              setFilterPhase('');
              setFilterCategory('');
              setFilterScore('');
            }}
            className="text-xs text-[#8b949e] hover:text-white cursor-pointer underline"
          >
            Clear all filters
          </button>
        )}
      </div>

      {/* Results count */}
      <div className="text-sm text-[#8b949e]">
        {results.length === totalKRs
          ? `Showing all ${totalKRs} key results`
          : `${results.length} of ${totalKRs} key results match`}
      </div>

      {/* Results grouped by phase */}
      {results.length === 0 ? (
        <div className="text-center py-16 text-[#8b949e]">
          <Search size={40} className="mx-auto mb-3 opacity-30" />
          <p>No key results match your search.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {Object.entries(groupedByPhase).map(([phase, items]) => (
            <div
              key={phase}
              className="bg-[#161b22] border border-[#30363d] rounded-lg overflow-hidden"
            >
              <div
                className="px-5 py-3 border-b border-[#30363d] flex items-center justify-between"
                style={{
                  borderLeftWidth: 3,
                  borderLeftColor: PHASE_COLORS[phase],
                }}
              >
                <span
                  className="font-semibold text-sm"
                  style={{ color: PHASE_COLORS[phase] }}
                >
                  {getPhaseShortName(phase)}
                </span>
                <span className="text-xs text-[#484f58]">
                  {items.length} result{items.length !== 1 ? 's' : ''}
                </span>
              </div>

              <div>
                {items.map((r) => (
                  <div
                    key={`${r.phaseIndex}-${r.krIndex}`}
                    className="flex items-start gap-4 px-5 py-3 border-b border-[#21262d] last:border-b-0 hover:bg-[#0d1117]/30"
                  >
                    {/* Score dot */}
                    <div
                      className="w-2 h-2 rounded-full flex-shrink-0 mt-1.5"
                      style={{
                        backgroundColor:
                          r.score === null
                            ? '#484f58'
                            : getScoreColor(r.score),
                      }}
                    />

                    {/* Content */}
                    <div className="flex-1 min-w-0">
                      <div className="text-sm text-[#e6edf3] leading-snug">
                        {highlightMatch(r.key_result)}
                      </div>
                      <div className="flex items-center gap-2 mt-1">
                        <span className="text-xs text-[#8b949e] bg-[#21262d] rounded px-2 py-0.5">
                          {highlightMatch(r.category)}
                        </span>
                        {r.notes && (
                          <span className="text-xs text-[#484f58] truncate max-w-[300px]">
                            {highlightMatch(r.notes)}
                          </span>
                        )}
                      </div>
                      {r.link && (
                        <a
                          href={r.link}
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
                      className="text-xs font-bold px-2.5 py-0.5 rounded flex-shrink-0"
                      style={{
                        backgroundColor:
                          r.score === null
                            ? '#484f5820'
                            : getScoreColor(r.score) + '20',
                        color:
                          r.score === null
                            ? '#8b949e'
                            : getScoreColor(r.score),
                      }}
                    >
                      {getScoreLabel(r.score)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
