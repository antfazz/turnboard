import { AppData, ChoreLogEntry } from '../types';
import { createInitialAppData } from '../data/seedData';

const STORAGE_KEY = 'turnboard_family_data_v2';

export function loadAppData(): AppData {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const seed = createInitialAppData();
      saveAppData(seed);
      return seed;
    }
    const parsed = JSON.parse(raw) as AppData;
    if (!parsed || !Array.isArray(parsed.members) || !Array.isArray(parsed.chores)) {
      const seed = createInitialAppData();
      saveAppData(seed);
      return seed;
    }
    return {
      ...createInitialAppData(),
      ...parsed,
    };
  } catch {
    return createInitialAppData();
  }
}

export function saveAppData(data: AppData): AppData {
  const updated: AppData = {
    ...data,
    lastSavedAt: new Date().toISOString(),
  };
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  } catch (err) {
    console.error('Failed to persist TurnBoard data to localStorage:', err);
  }
  return updated;
}

export function exportBackupJson(data: AppData): void {
  const payload = JSON.stringify(data, null, 2);
  const blob = new Blob([payload], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const dateStr = new Date().toISOString().slice(0, 10);
  const a = document.createElement('a');
  a.href = url;
  a.download = `turnboard-backup-${dateStr}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function parseBackupJson(rawText: string): AppData {
  const parsed = JSON.parse(rawText) as AppData;
  if (
    !parsed ||
    typeof parsed !== 'object' ||
    !Array.isArray(parsed.members) ||
    !Array.isArray(parsed.chores) ||
    !Array.isArray(parsed.logs)
  ) {
    throw new Error('This file does not appear to be a valid TurnBoard backup.');
  }
  return {
    ...createInitialAppData(),
    ...parsed,
    lastSavedAt: new Date().toISOString(),
  };
}

export function exportHistoryCsv(logs: ChoreLogEntry[]): void {
  const escape = (val: string | number) => {
    const str = String(val ?? '');
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };
  const header = ['Date', 'Time', 'Chore', 'Completed By', 'Signed Off By (Parent)', 'Note'];
  const rows = logs.map((l) => {
    const d = new Date(l.completedAt);
    return [
      d.toLocaleDateString(),
      d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      l.choreTitle,
      l.childName,
      l.verifiedByName,
      l.note ?? '',
    ].map(escape);
  });
  const csv = [header.join(','), ...rows.map((r) => r.join(','))].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const dateStr = new Date().toISOString().slice(0, 10);
  const a = document.createElement('a');
  a.href = url;
  a.download = `turnboard-history-${dateStr}.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function formatExactDateTime(iso: string | null | undefined): string {
  if (!iso) return 'Not yet logged';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return 'Unknown time';

  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const startOfDate = new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const diffDays = Math.round((startOfToday - startOfDate) / (24 * 60 * 60 * 1000));

  const timeStr = d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
  if (diffDays === 0) return `Today · ${timeStr}`;
  if (diffDays === 1) return `Yesterday · ${timeStr}`;

  const dateStr = d.toLocaleDateString([], {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });
  return `${dateStr} · ${timeStr}`;
}

export function formatDobAndAge(dob?: string): string | null {
  if (!dob) return null;
  const parts = dob.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return null;
  const [year, month, day] = parts;
  const birth = new Date(year, month - 1, day);
  const today = new Date();
  let age = today.getFullYear() - birth.getFullYear();
  const mDiff = today.getMonth() - birth.getMonth();
  if (mDiff < 0 || (mDiff === 0 && today.getDate() < birth.getDate())) {
    age -= 1;
  }
  const formatted = `${String(day).padStart(2, '0')}/${String(month).padStart(2, '0')}/${year}`;
  return `DOB ${formatted} (${age} yrs)`;
}
