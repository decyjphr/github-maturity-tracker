export interface KeyResult {
  score: number | null;
  key_result: string;
  category: string;
  notes?: string;
  link?: string;
}

export interface Phase {
  phase: string;
  overall_score: number;
  key_results: KeyResult[];
}

export interface OKRData {
  okrs: Phase[];
}

export const PHASES = [
  'Onboard (0-30 Days)',
  'Adopt (30-60 Days)',
  'Optimize (60-120 Days)',
  'Sustain (120-240 Days)',
  'Elevate (240+ Days)',
] as const;

export const PHASE_SHORT_NAMES: Record<string, string> = {
  'Onboard (0-30 Days)': 'Onboard',
  'Adopt (30-60 Days)': 'Adopt',
  'Optimize (60-120 Days)': 'Optimize',
  'Sustain (120-240 Days)': 'Sustain',
  'Elevate (240+ Days)': 'Elevate',
};

export const PHASE_COLORS: Record<string, string> = {
  'Onboard (0-30 Days)': '#58a6ff',
  'Adopt (30-60 Days)': '#3fb950',
  'Optimize (60-120 Days)': '#d29922',
  'Sustain (120-240 Days)': '#db6d28',
  'Elevate (240+ Days)': '#bc8cff',
};

export const CATEGORY_COLORS: Record<string, string> = {
  'Enterprise Onboarding': '#58a6ff',
  'Onboarding': '#58a6ff',
  'Automation CI/CD': '#3fb950',
  'Incident Management': '#d29922',
  'Identity Access Control': '#db6d28',
  'Enablement': '#bc8cff',
  'Copilot': '#f778ba',
  'Governance': '#79c0ff',
  'Observability': '#56d364',
  'Code Security and Compliance': '#f85149',
  'Migrations': '#d2a8ff',
  'Collaborative Coding': '#a5d6ff',
  'Infrastructure Platform Engineering': '#7ee787',
  'Project Management': '#ffa657',
  'Development Enviroment': '#ff7b72',
  'Artifact and Release Management': '#ffd700',
};

export function getPhaseShortName(phase: string): string {
  return PHASE_SHORT_NAMES[phase] || phase;
}

export function computePhaseScore(keyResults: KeyResult[]): number {
  const scored = keyResults.filter((kr) => kr.score !== null);
  if (scored.length === 0) return 0;
  const sum = scored.reduce((acc, kr) => acc + (kr.score ?? 0), 0);
  return sum / scored.length;
}

export function getCategoriesForPhase(keyResults: KeyResult[]): string[] {
  return [...new Set(keyResults.map((kr) => kr.category))];
}

export function getCategoryScore(
  keyResults: KeyResult[],
  category: string
): number {
  const items = keyResults.filter(
    (kr) => kr.category === category && kr.score !== null
  );
  if (items.length === 0) return 0;
  return items.reduce((acc, kr) => acc + (kr.score ?? 0), 0) / items.length;
}

export function getAllCategories(data: OKRData): string[] {
  const cats = new Set<string>();
  data.okrs.forEach((phase) =>
    phase.key_results.forEach((kr) => cats.add(kr.category))
  );
  return [...cats].sort();
}

export function getScoreColor(score: number): string {
  if (score >= 0.8) return '#3fb950';
  if (score >= 0.6) return '#58a6ff';
  if (score >= 0.4) return '#d29922';
  if (score >= 0.2) return '#db6d28';
  return '#f85149';
}

export function getScoreLabel(score: number | null): string {
  if (score === null) return 'N/A';
  return `${Math.round(score * 100)}%`;
}
