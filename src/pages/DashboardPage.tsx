import { useOKR } from '../context/OKRContext';
import {
  RadarChart,
  Radar,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Cell,
  Legend,
} from 'recharts';
import {
  computePhaseScore,
  getPhaseShortName,
  getCategoriesForPhase,
  getCategoryScore,
  getScoreColor,
  getScoreLabel,
  PHASE_COLORS,
  getAllCategories,
} from '../types/okr';

export default function DashboardPage() {
  const { data, customerName } = useOKR();

  if (!data) return null;

  const phaseScores = data.okrs.map((p) => ({
    phase: getPhaseShortName(p.phase),
    fullPhase: p.phase,
    score: computePhaseScore(p.key_results),
    total: p.key_results.length,
    scored: p.key_results.filter((kr) => kr.score !== null).length,
    completed: p.key_results.filter((kr) => kr.score === 1.0).length,
  }));

  const allCategories = getAllCategories(data);
  const radarData = allCategories.map((cat) => {
    const entry: Record<string, string | number> = { category: cat };
    data.okrs.forEach((p) => {
      entry[getPhaseShortName(p.phase)] = Math.round(
        getCategoryScore(p.key_results, cat) * 100
      );
    });
    return entry;
  });

  const categoryOverall = allCategories.map((cat) => {
    const allKRs = data.okrs.flatMap((p) =>
      p.key_results.filter((kr) => kr.category === cat && kr.score !== null)
    );
    const score =
      allKRs.length > 0
        ? allKRs.reduce((sum, kr) => sum + (kr.score ?? 0), 0) / allKRs.length
        : 0;
    return { category: cat, score, count: allKRs.length };
  });

  const overallScore =
    phaseScores.reduce((sum, p) => sum + p.score, 0) / phaseScores.length;

  return (
    <div className="space-y-8">
      {/* Header */}
      <div>
        <h2 className="text-2xl font-bold text-white mb-1">
          {customerName ? `${customerName} — ` : ''}Maturity Dashboard
        </h2>
        <p className="text-[#8b949e]">
          Overall maturity score across all phases and categories
        </p>
      </div>

      {/* Overall score + Phase cards */}
      <div className="grid grid-cols-6 gap-4">
        <div className="bg-[#161b22] border border-[#30363d] rounded-lg p-5 text-center">
          <div className="text-[#8b949e] text-xs uppercase tracking-wider mb-2">
            Overall
          </div>
          <div
            className="text-3xl font-bold"
            style={{ color: getScoreColor(overallScore) }}
          >
            {getScoreLabel(overallScore)}
          </div>
        </div>
        {phaseScores.map((p) => (
          <div
            key={p.phase}
            className="bg-[#161b22] border border-[#30363d] rounded-lg p-5 text-center"
          >
            <div
              className="text-xs uppercase tracking-wider mb-2"
              style={{ color: PHASE_COLORS[p.fullPhase] }}
            >
              {p.phase}
            </div>
            <div
              className="text-3xl font-bold"
              style={{ color: getScoreColor(p.score) }}
            >
              {getScoreLabel(p.score)}
            </div>
            <div className="text-[#8b949e] text-xs mt-1">
              {p.completed}/{p.total} completed
            </div>
          </div>
        ))}
      </div>

      {/* Maturity Pipeline */}
      <div className="bg-[#161b22] border border-[#30363d] rounded-lg p-6">
        <h3 className="text-lg font-semibold text-white mb-4">
          Maturity Pipeline
        </h3>
        <div className="flex items-center gap-1">
          {phaseScores.map((p, i) => (
            <div key={p.phase} className="flex-1 flex items-center">
              <div
                className="flex-1 rounded-md p-4 text-center relative"
                style={{
                  backgroundColor: PHASE_COLORS[p.fullPhase] + '20',
                  borderLeft: `3px solid ${PHASE_COLORS[p.fullPhase]}`,
                }}
              >
                <div
                  className="text-sm font-semibold"
                  style={{ color: PHASE_COLORS[p.fullPhase] }}
                >
                  {p.phase}
                </div>
                <div className="text-2xl font-bold text-white mt-1">
                  {getScoreLabel(p.score)}
                </div>
                <div className="mt-2 bg-[#0d1117] rounded-full h-2 overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all"
                    style={{
                      width: `${p.score * 100}%`,
                      backgroundColor: PHASE_COLORS[p.fullPhase],
                    }}
                  />
                </div>
              </div>
              {i < phaseScores.length - 1 && (
                <div className="text-[#30363d] text-xl mx-1">→</div>
              )}
            </div>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-6">
        {/* Radar Chart */}
        <div className="bg-[#161b22] border border-[#30363d] rounded-lg p-6">
          <h3 className="text-lg font-semibold text-white mb-4">
            Category Maturity by Phase
          </h3>
          <ResponsiveContainer width="100%" height={420}>
            <RadarChart data={radarData}>
              <PolarGrid stroke="#30363d" />
              <PolarAngleAxis
                dataKey="category"
                tick={{ fill: '#8b949e', fontSize: 10 }}
              />
              <PolarRadiusAxis
                domain={[0, 100]}
                tick={{ fill: '#484f58', fontSize: 10 }}
              />
              {data.okrs.map((p) => (
                <Radar
                  key={p.phase}
                  name={getPhaseShortName(p.phase)}
                  dataKey={getPhaseShortName(p.phase)}
                  stroke={PHASE_COLORS[p.phase]}
                  fill={PHASE_COLORS[p.phase]}
                  fillOpacity={0.15}
                />
              ))}
              <Legend />
              <Tooltip />
            </RadarChart>
          </ResponsiveContainer>
        </div>

        {/* Bar Chart of Categories */}
        <div className="bg-[#161b22] border border-[#30363d] rounded-lg p-6">
          <h3 className="text-lg font-semibold text-white mb-4">
            Category Overall Scores
          </h3>
          <ResponsiveContainer width="100%" height={420}>
            <BarChart
              data={categoryOverall}
              layout="vertical"
              margin={{ left: 10, right: 30, top: 5, bottom: 5 }}
            >
              <XAxis type="number" domain={[0, 1]} tick={{ fill: '#8b949e' }} />
              <YAxis
                dataKey="category"
                type="category"
                width={180}
                tick={{ fill: '#8b949e', fontSize: 11 }}
              />
              <Tooltip
                formatter={(value) => getScoreLabel(Number(value))}
                contentStyle={{
                  background: '#161b22',
                  border: '1px solid #30363d',
                  borderRadius: 6,
                }}
              />
              <Bar dataKey="score" radius={[0, 4, 4, 0]}>
                {categoryOverall.map((entry, idx) => (
                  <Cell
                    key={idx}
                    fill={getScoreColor(entry.score)}
                    fillOpacity={0.8}
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Phase detail cards */}
      <div className="space-y-4">
        <h3 className="text-lg font-semibold text-white">
          Phase Category Breakdown
        </h3>
        {data.okrs.map((phase) => {
          const categories = getCategoriesForPhase(phase.key_results);
          return (
            <div
              key={phase.phase}
              className="bg-[#161b22] border border-[#30363d] rounded-lg p-5"
            >
              <h4
                className="font-semibold mb-3"
                style={{ color: PHASE_COLORS[phase.phase] }}
              >
                {phase.phase}
              </h4>
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
                {categories.map((cat) => {
                  const score = getCategoryScore(phase.key_results, cat);
                  const count = phase.key_results.filter(
                    (kr) => kr.category === cat
                  ).length;
                  return (
                    <div
                      key={cat}
                      className="bg-[#0d1117] rounded-md p-3 flex flex-col"
                    >
                      <div className="text-xs text-[#8b949e] mb-1 truncate">
                        {cat}
                      </div>
                      <div className="flex items-baseline gap-2">
                        <span
                          className="text-lg font-bold"
                          style={{ color: getScoreColor(score) }}
                        >
                          {getScoreLabel(score)}
                        </span>
                        <span className="text-xs text-[#484f58]">
                          ({count} items)
                        </span>
                      </div>
                      <div className="mt-2 bg-[#161b22] rounded-full h-1.5 overflow-hidden">
                        <div
                          className="h-full rounded-full"
                          style={{
                            width: `${score * 100}%`,
                            backgroundColor: getScoreColor(score),
                          }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
