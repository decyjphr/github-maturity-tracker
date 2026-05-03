import { useOKR } from '../context/OKRContext';
import {
  computePhaseScore,
  getScoreLabel,
  getCategoriesForPhase,
  getAllCategories,
  type OKRData,
  type KeyResult,
} from '../types/okr';
import { Download, FileJson, FileText, Copy, CheckCircle } from 'lucide-react';
import { useState } from 'react';

/* ── Markdown generation helpers ────────────────────────────── */

const PHASE_EMOJIS: Record<string, string> = {
  'Onboard (0-30 Days)': '🚀',
  'Adopt (30-60 Days)': '📈',
  'Optimize (60-120 Days)': '⚙️',
  'Sustain (120-240 Days)': '🔒',
  'Elevate (240+ Days)': '⭐',
};

function scoreToStatus(score: number | null): string {
  if (score === null) return '—';
  if (score === 0) return '⬜ Not Started';
  if (score < 0.5) return '🔶 Started';
  if (score < 1) return '🔸 Nearly Done';
  return '✅ Complete';
}

function progressBar(pct: number, width = 15): string {
  const filled = Math.round((pct / 100) * width);
  return '█'.repeat(filled) + '░'.repeat(width - filled);
}

function padCell(text: string, width: number): string {
  return text + ' '.repeat(Math.max(0, width - text.length));
}

function buildMarkdown(data: OKRData, customerName: string): string {
  const lines: string[] = [];
  const title = customerName || 'Customer Assessment';
  const now = new Date();
  const dateStr = now.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  const allKRs = data.okrs.flatMap((p) => p.key_results);
  const totalKRs = allKRs.length;
  const scoredKRs = allKRs.filter((kr) => kr.score !== null).length;
  const completedKRs = allKRs.filter((kr) => kr.score === 1.0).length;
  const completePct = totalKRs > 0 ? Math.round((completedKRs / totalKRs) * 100) : 0;

  // Header
  lines.push(`# GitHub Maturity Assessment: ${title}`);
  lines.push('');
  lines.push(`**Assessment Date:** ${dateStr}  `);
  lines.push(`**Key Results Scored:** ${scoredKRs} / ${totalKRs}  `);
  lines.push(`**Completed:** ${completedKRs} / ${totalKRs} (${completePct}%)`);
  lines.push('');
  lines.push('---');
  lines.push('');

  // Phase summary table
  lines.push('## Phase Summary');
  lines.push('');
  lines.push(
    '| Phase                     | Total KRs | Complete | In Progress | Completion          |'
  );
  lines.push(
    '|---------------------------|-----------|----------|-------------|---------------------|'
  );

  for (const phase of data.okrs) {
    const emoji = PHASE_EMOJIS[phase.phase] ?? '';
    const total = phase.key_results.length;
    const complete = phase.key_results.filter((kr) => kr.score === 1.0).length;
    const inProgress = phase.key_results.filter(
      (kr) => kr.score !== null && kr.score > 0 && kr.score < 1
    ).length;
    const pct = total > 0 ? Math.round((complete / total) * 100) : 0;
    const bar = `${progressBar(pct)} ${pct}%`;
    lines.push(
      `| ${padCell(`${emoji} ${phase.phase}`, 25)} | ${padCell(String(total), 9)} | ${padCell(String(complete), 8)} | ${padCell(String(inProgress), 11)} | ${padCell(bar, 19)} |`
    );
  }

  lines.push('');
  lines.push('---');
  lines.push('');

  // Category summary table
  lines.push('## Category Summary');
  lines.push('');
  lines.push('| Category                            | Avg Completion    |');
  lines.push('|-------------------------------------|-------------------|');

  const cats = getAllCategories(data);
  const catStats = cats
    .map((cat) => {
      const krs = allKRs.filter((kr) => kr.category === cat);
      const total = krs.length;
      const complete = krs.filter((kr) => kr.score === 1.0).length;
      const pct = total > 0 ? Math.round((complete / total) * 100) : 0;
      return { cat, pct };
    })
    .sort((a, b) => b.pct - a.pct);

  for (const { cat, pct } of catStats) {
    const bar = `${progressBar(pct, 12)} ${pct}%`;
    lines.push(`| ${padCell(cat, 35)} | ${padCell(bar, 17)} |`);
  }

  lines.push('');
  lines.push('---');
  lines.push('');

  // Detailed results per phase
  lines.push('## Detailed Results');
  lines.push('');

  for (const phase of data.okrs) {
    const emoji = PHASE_EMOJIS[phase.phase] ?? '';
    const total = phase.key_results.length;
    const complete = phase.key_results.filter((kr) => kr.score === 1.0).length;
    const pct = total > 0 ? Math.round((complete / total) * 100) : 0;

    lines.push(`### ${emoji} ${phase.phase}`);
    lines.push('');
    lines.push(
      `**Completion:** ${progressBar(pct, 20)} **${pct}%** (${complete}/${total} complete)`
    );
    lines.push('');

    const categories = getCategoriesForPhase(phase.key_results);
    for (const cat of categories) {
      const krs = phase.key_results.filter((kr) => kr.category === cat);
      const catComplete = krs.filter((kr) => kr.score === 1.0).length;

      lines.push(`#### ${cat} (${catComplete}/${krs.length})`);
      lines.push('');
      lines.push('| Status | Key Result | Notes | Link |');
      lines.push('|--------|------------|-------|------|');

      for (const kr of krs) {
        const status = scoreToStatus(kr.score);
        const krText = kr.key_result.replace(/\|/g, '\\|');
        const notes = (kr.notes ?? '').replace(/\|/g, '\\|');
        const link = kr.link ? `[Link](${kr.link})` : '';
        lines.push(`| ${status} | ${krText} | ${notes} | ${link} |`);
      }

      lines.push('');
    }
  }

  return lines.join('\n');
}

/* ── Component ──────────────────────────────────────────────── */

type ExportFormat = 'json' | 'markdown';

export default function ExportPage() {
  const { data, customerName } = useOKR();
  const [copied, setCopied] = useState(false);
  const [format, setFormat] = useState<ExportFormat>('json');

  if (!data) return null;

  const exportData = {
    ...data,
    exported_at: new Date().toISOString(),
    customer_name: customerName || undefined,
    okrs: data.okrs.map((phase) => ({
      ...phase,
      overall_score: computePhaseScore(phase.key_results),
    })),
  };

  const jsonStr = JSON.stringify(exportData, null, 2);
  const mdStr = buildMarkdown(data, customerName);

  const previewStr = format === 'json' ? jsonStr : mdStr;

  const fileSlug = customerName
    ? customerName.toLowerCase().replace(/\s+/g, '-')
    : 'okr-scores';
  const dateSuffix = new Date().toISOString().slice(0, 10);

  const handleDownload = () => {
    const isJson = format === 'json';
    const blob = new Blob([isJson ? jsonStr : mdStr], {
      type: isJson ? 'application/json' : 'text/markdown',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${fileSlug}-${dateSuffix}.${isJson ? 'json' : 'md'}`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleCopy = async () => {
    await navigator.clipboard.writeText(previewStr);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const summary = data.okrs.map((phase) => ({
    phase: phase.phase,
    score: computePhaseScore(phase.key_results),
    total: phase.key_results.length,
    scored: phase.key_results.filter((kr) => kr.score !== null).length,
    completed: phase.key_results.filter((kr) => kr.score === 1.0).length,
  }));

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-white mb-1">Export Scores</h2>
        <p className="text-[#8b949e]">
          Download the scored OKR data as JSON or Markdown
        </p>
      </div>

      {/* Summary */}
      <div className="bg-[#161b22] border border-[#30363d] rounded-lg p-5">
        <h3 className="text-sm font-semibold text-white mb-3">
          Export Summary
        </h3>
        <table className="w-full text-sm">
          <thead>
            <tr className="text-[#8b949e]">
              <th className="text-left py-2">Phase</th>
              <th className="text-center py-2">Score</th>
              <th className="text-center py-2">Scored</th>
              <th className="text-center py-2">Completed</th>
              <th className="text-center py-2">Total</th>
            </tr>
          </thead>
          <tbody>
            {summary.map((s) => (
              <tr key={s.phase} className="border-t border-[#21262d]">
                <td className="text-[#e6edf3] py-2">{s.phase}</td>
                <td className="text-center py-2 font-mono text-[#58a6ff]">
                  {getScoreLabel(s.score)}
                </td>
                <td className="text-center py-2 text-[#8b949e]">
                  {s.scored}
                </td>
                <td className="text-center py-2 text-[#3fb950]">
                  {s.completed}
                </td>
                <td className="text-center py-2 text-[#8b949e]">{s.total}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Format Toggle */}
      <div className="flex items-center gap-2">
        <span className="text-sm text-[#8b949e]">Format:</span>
        <div className="flex rounded-md border border-[#30363d] overflow-hidden">
          <button
            onClick={() => setFormat('json')}
            className={`flex items-center gap-1.5 px-4 py-2 text-sm font-medium transition-colors cursor-pointer ${
              format === 'json'
                ? 'bg-[#238636] text-white'
                : 'bg-[#21262d] text-[#8b949e] hover:text-white'
            }`}
          >
            <FileJson size={14} />
            JSON
          </button>
          <button
            onClick={() => setFormat('markdown')}
            className={`flex items-center gap-1.5 px-4 py-2 text-sm font-medium transition-colors cursor-pointer ${
              format === 'markdown'
                ? 'bg-[#238636] text-white'
                : 'bg-[#21262d] text-[#8b949e] hover:text-white'
            }`}
          >
            <FileText size={14} />
            Markdown
          </button>
        </div>
      </div>

      {/* Actions */}
      <div className="flex gap-3">
        <button
          onClick={handleDownload}
          className="flex items-center gap-2 px-5 py-2.5 bg-[#238636] hover:bg-[#2ea043] text-white rounded-md font-medium transition-colors cursor-pointer"
        >
          <Download size={16} />
          Download {format === 'json' ? 'JSON' : 'Markdown'}
        </button>
        <button
          onClick={handleCopy}
          className="flex items-center gap-2 px-5 py-2.5 bg-[#21262d] hover:bg-[#30363d] text-[#e6edf3] rounded-md font-medium transition-colors border border-[#30363d] cursor-pointer"
        >
          {copied ? <CheckCircle size={16} /> : <Copy size={16} />}
          {copied ? 'Copied!' : 'Copy to Clipboard'}
        </button>
      </div>

      {/* Preview */}
      <div className="bg-[#161b22] border border-[#30363d] rounded-lg overflow-hidden">
        <div className="flex items-center gap-2 px-5 py-3 border-b border-[#30363d]">
          {format === 'json' ? (
            <FileJson size={16} className="text-[#58a6ff]" />
          ) : (
            <FileText size={16} className="text-[#3fb950]" />
          )}
          <span className="text-sm font-medium text-white">
            {format === 'json' ? 'JSON' : 'Markdown'} Preview
          </span>
        </div>
        <pre className="p-5 text-xs text-[#8b949e] overflow-auto max-h-[500px] leading-relaxed">
          {previewStr}
        </pre>
      </div>
    </div>
  );
}
