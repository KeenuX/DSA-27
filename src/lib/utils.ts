import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatDuration(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  if (mins === 0) return `${secs}s`;
  if (mins < 60) return `${mins}m ${String(secs).padStart(2, '0')}s`;
  const hrs = Math.floor(mins / 60);
  const remMins = mins % 60;
  return `${hrs}h ${remMins}m`;
}

export function formatDisplayDate(
  isoOrDate: string | undefined,
  format: 'YYYY-MM-DD' | 'MMM D, YYYY' | 'DD/MM/YYYY' = 'YYYY-MM-DD'
): string {
  if (!isoOrDate) return '—';
  const dateOnly = isoOrDate.slice(0, 10);
  const [y, m, d] = dateOnly.split('-').map(Number);
  if (!y || !m || !d) return dateOnly;
  if (format === 'DD/MM/YYYY') {
    return `${String(d).padStart(2, '0')}/${String(m).padStart(2, '0')}/${y}`;
  }
  if (format === 'MMM D, YYYY') {
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    return `${months[m - 1] ?? m} ${d}, ${y}`;
  }
  return dateOnly;
}

export function getCfRatingStyle(rating?: number): { label: string; className: string } {
  if (rating === undefined) {
    return { label: '—', className: 'bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300' };
  }
  if (rating < 1200) {
    return {
      label: String(rating),
      className: 'bg-zinc-100 text-zinc-700 border-zinc-300 dark:bg-zinc-800 dark:text-zinc-300 dark:border-zinc-700',
    };
  }
  if (rating < 1400) {
    return {
      label: String(rating),
      className: 'bg-emerald-50 text-emerald-700 border-emerald-300 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800',
    };
  }
  if (rating < 1600) {
    return {
      label: String(rating),
      className: 'bg-cyan-50 text-cyan-700 border-cyan-300 dark:bg-cyan-950/60 dark:text-cyan-300 dark:border-cyan-800',
    };
  }
  if (rating < 1900) {
    return {
      label: String(rating),
      className: 'bg-blue-50 text-blue-700 border-blue-300 dark:bg-blue-950/60 dark:text-blue-300 dark:border-blue-800',
    };
  }
  return {
    label: String(rating),
    className: 'bg-violet-50 text-violet-700 border-violet-300 dark:bg-violet-950/60 dark:text-violet-300 dark:border-violet-800',
  };
}

export function getCfRankTitle(rating: number): { title: string; colorClass: string } {
  if (rating < 1200) return { title: 'Newbie', colorClass: 'text-zinc-600 dark:text-zinc-400' };
  if (rating < 1400) return { title: 'Pupil', colorClass: 'text-emerald-600 dark:text-emerald-400' };
  if (rating < 1600) return { title: 'Specialist', colorClass: 'text-cyan-600 dark:text-cyan-400' };
  if (rating < 1900) return { title: 'Expert', colorClass: 'text-blue-600 dark:text-blue-400' };
  if (rating < 2100) return { title: 'Candidate Master', colorClass: 'text-violet-600 dark:text-violet-400' };
  return { title: 'Master+', colorClass: 'text-amber-600 dark:text-amber-400' };
}

export function downloadTextFile(filename: string, content: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
