import { Invention, InventionStage, STAGE_ORDER } from '../types/invention';

export function getInventionProgress(invention: Invention): {
  completed: number;
  total: number;
  percent: number;
} {
  const total = invention.milestones.length;
  if (total === 0) {
    const stageIdx = STAGE_ORDER.indexOf(invention.stage);
    const fallbackPercent = Math.round(((stageIdx + 1) / STAGE_ORDER.length) * 100);
    return { completed: 0, total: 0, percent: fallbackPercent };
  }
  const completed = invention.milestones.filter((m) => m.completed).length;
  const percent = Math.round((completed / total) * 100);
  return { completed, total, percent };
}

export function getNextStage(current: InventionStage): InventionStage | null {
  const index = STAGE_ORDER.indexOf(current);
  if (index === -1 || index >= STAGE_ORDER.length - 1) return null;
  return STAGE_ORDER[index + 1];
}

export function getStageIndex(stage: InventionStage): number {
  return Math.max(0, STAGE_ORDER.indexOf(stage));
}

export function formatShortDate(isoDate: string): string {
  const parsed = new Date(`${isoDate}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return isoDate;
  return parsed.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function getTodayIsoDate(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}
