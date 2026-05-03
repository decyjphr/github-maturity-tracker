import { useOKR } from '../context/OKRContext';
import {
  ResponsiveContainer,
  RadarChart,
  Radar,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import {
  getPhaseShortName,
  getAllCategories,
  getCategoryScore,
  computePhaseScore,
  getScoreColor,
  getScoreLabel,
  PHASE_COLORS,
} from '../types/okr';

export default function MaturityPage() {
  const { data, customerName } = useOKR();
  if (!data) return null;

  const allCategories = getAllCategories(data);

  // Data for area chart: category scores across phases
  const trendData = data.okrs.map((p) => {
    const entry: Record<string, string | number> = {
      phase: getPhaseShortName(p.phase),
    };
    allCategories.forEach((cat) => {
      entry[cat] = Math.round(getCategoryScore(p.key_results, cat) * 100);
    });
    entry['Overall'] = Math.round(computePhaseScore(p.key_results) * 100);
    return entry;
  });

  // Radar data per phase
  const radarDataPerPhase = data.okrs.map((phase) => {
    const categories = [
      ...new Set(phase.key_results.map((kr) => kr.category)),
    ];
    return {
      phase: phase.phase,
      data: categories.map((cat) => ({
        category: cat,
        score: Math.round(getCategoryScore(phase.key_results, cat) * 100),
      })),
    };
  });

  // Maturity heatmap data
  const heatmapData = allCategories.map((cat) => ({
    category: cat,
    phases: data.okrs.map((p) => ({
      phase: p.phase,
      score: getCategoryScore(p.key_results, cat),
    })),
  }));


  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-2xl font-bold text-white mb-1">
          {customerName ? `${customerName} — ` : ''}Maturity Model
        </h2>
        <p className="text-[#8b949e]">
          Visualize progression across the five-stage maturity model
        </p>
      </div>

      {/* Maturity journey */}
      <div className="bg-[#161b22] border border-[#30363d] rounded-lg p-6">
        <h3 className="text-lg font-semibold text-white mb-4">
          Maturity Journey
        </h3>
        <div className="flex items-stretch gap-3">
          {data.okrs.map((phase, i) => {
            const score = computePhaseScore(phase.key_results);
            const completed = phase.key_results.filter(
              (kr) => kr.score === 1.0
            ).length;
            const total = phase.key_results.length;
            const pct = Math.round(score * 100);

            return (
              <div key={phase.phase} className="flex-1 flex items-center">
                <div className="flex-1 text-center">
                  {/* Circular gauge */}
                  <div className="relative mx-auto w-28 h-28">
                    <svg viewBox="0 0 100 100" className="w-full h-full">
                      <circle
                        cx="50"
                        cy="50"
                        r="42"
                        fill="none"
                        stroke="#21262d"
                        strokeWidth="8"
                      />
                      <circle
                        cx="50"
                        cy="50"
                        r="42"
                        fill="none"
                        stroke={PHASE_COLORS[phase.phase]}
                        strokeWidth="8"
                        strokeLinecap="round"
                        strokeDasharray={`${pct * 2.64} ${264 - pct * 2.64}`}
                        strokeDashoffset="66"
                        className="transition-all duration-500"
                      />
                    </svg>
                    <div className="absolute inset-0 flex flex-col items-center justify-center">
                      <span
                        className="text-xl font-bold"
                        style={{ color: PHASE_COLORS[phase.phase] }}
                      >
                        {pct}%
                      </span>
                    </div>
                  </div>
                  <div
                    className="mt-2 text-sm font-semibold"
                    style={{ color: PHASE_COLORS[phase.phase] }}
                  >
                    {getPhaseShortName(phase.phase)}
                  </div>
                  <div className="text-xs text-[#8b949e]">
                    {completed}/{total} done
                  </div>
                </div>
                {i < data.okrs.length - 1 && (
                  <div className="text-[#30363d] text-2xl">→</div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Category trend area chart */}
      <div className="bg-[#161b22] border border-[#30363d] rounded-lg p-6">
        <h3 className="text-lg font-semibold text-white mb-4">
          Overall Score Trend Across Phases
        </h3>
        <ResponsiveContainer width="100%" height={300}>
          <AreaChart data={trendData}>
            <CartesianGrid stroke="#21262d" />
            <XAxis dataKey="phase" tick={{ fill: '#8b949e' }} />
            <YAxis domain={[0, 100]} tick={{ fill: '#8b949e' }} />
            <Tooltip
              contentStyle={{
                background: '#161b22',
                border: '1px solid #30363d',
                borderRadius: 6,
              }}
            />
            <Area
              type="monotone"
              dataKey="Overall"
              stroke="#58a6ff"
              fill="#58a6ff"
              fillOpacity={0.2}
              strokeWidth={2}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>

      {/* Phase radar charts */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {radarDataPerPhase.map(({ phase, data: radarData }) => (
          <div
            key={phase}
            className="bg-[#161b22] border border-[#30363d] rounded-lg p-4"
          >
            <h4
              className="text-sm font-semibold mb-2"
              style={{ color: PHASE_COLORS[phase] }}
            >
              {getPhaseShortName(phase)}
            </h4>
            <ResponsiveContainer width="100%" height={260}>
              <RadarChart data={radarData}>
                <PolarGrid stroke="#30363d" />
                <PolarAngleAxis
                  dataKey="category"
                  tick={{ fill: '#8b949e', fontSize: 9 }}
                />
                <PolarRadiusAxis domain={[0, 100]} tick={false} />
                <Radar
                  dataKey="score"
                  stroke={PHASE_COLORS[phase]}
                  fill={PHASE_COLORS[phase]}
                  fillOpacity={0.25}
                />
                <Tooltip />
              </RadarChart>
            </ResponsiveContainer>
          </div>
        ))}
      </div>

      {/* Category maturity heatmap */}
      <div className="bg-[#161b22] border border-[#30363d] rounded-lg p-6">
        <h3 className="text-lg font-semibold text-white mb-4">
          Category × Phase Heatmap
        </h3>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr>
                <th className="text-left text-[#8b949e] font-medium py-2 px-3 border-b border-[#21262d]">
                  Category
                </th>
                {data.okrs.map((p) => (
                  <th
                    key={p.phase}
                    className="text-center font-medium py-2 px-3 border-b border-[#21262d]"
                    style={{ color: PHASE_COLORS[p.phase] }}
                  >
                    {getPhaseShortName(p.phase)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {heatmapData.map(({ category, phases }) => (
                <tr key={category} className="hover:bg-[#0d1117]/50">
                  <td className="text-[#e6edf3] py-2 px-3 border-b border-[#21262d]">
                    {category}
                  </td>
                  {phases.map(({ phase, score }) => {
                    const hasItems = data.okrs
                      .find((p) => p.phase === phase)
                      ?.key_results.some((kr) => kr.category === category);
                    return (
                      <td
                        key={phase}
                        className="text-center py-2 px-3 border-b border-[#21262d]"
                      >
                        {hasItems ? (
                          <span
                            className="inline-block px-3 py-1 rounded-md text-xs font-bold"
                            style={{
                              backgroundColor: getScoreColor(score) + '20',
                              color: getScoreColor(score),
                            }}
                          >
                            {getScoreLabel(score)}
                          </span>
                        ) : (
                          <span className="text-[#484f58]">—</span>
                        )}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Legend */}
      <div className="bg-[#161b22] border border-[#30363d] rounded-lg p-4">
        <div className="flex items-center gap-6 justify-center text-xs">
          <div className="flex items-center gap-1.5">
            <div className="w-3 h-3 rounded-sm bg-[#f85149]" />
            <span className="text-[#8b949e]">0–19%</span>
          </div>
          <div className="flex items-center gap-1.5">
            <div className="w-3 h-3 rounded-sm bg-[#db6d28]" />
            <span className="text-[#8b949e]">20–39%</span>
          </div>
          <div className="flex items-center gap-1.5">
            <div className="w-3 h-3 rounded-sm bg-[#d29922]" />
            <span className="text-[#8b949e]">40–59%</span>
          </div>
          <div className="flex items-center gap-1.5">
            <div className="w-3 h-3 rounded-sm bg-[#58a6ff]" />
            <span className="text-[#8b949e]">60–79%</span>
          </div>
          <div className="flex items-center gap-1.5">
            <div className="w-3 h-3 rounded-sm bg-[#3fb950]" />
            <span className="text-[#8b949e]">80–100%</span>
          </div>
        </div>
      </div>
    </div>
  );
}
