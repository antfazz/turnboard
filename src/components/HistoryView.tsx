import React, { useMemo, useState } from 'react';
import { CheckCircle2, Download, Search } from 'lucide-react';
import { AppData } from '../types';
import { exportHistoryCsv, formatExactDateTime } from '../utils/storage';
import { MemberAvatar } from './ChoreIcon';

interface HistoryViewProps {
  data: AppData;
}

export const HistoryView: React.FC<HistoryViewProps> = ({ data }) => {
  const children = data.members.filter((m) => m.role === 'child');
  const [childFilter, setChildFilter] = useState<string>('all');
  const [choreFilter, setChoreFilter] = useState<string>('all');
  const [query, setQuery] = useState('');

  const uniqueChoreTitles = useMemo(() => {
    const set = new Set<string>(data.chores.map((c) => c.title));
    data.logs.forEach((l) => set.add(l.choreTitle));
    return Array.from(set);
  }, [data.chores, data.logs]);

  const filteredLogs = useMemo(() => {
    const q = query.trim().toLowerCase();
    return [...data.logs]
      .sort((a, b) => new Date(b.completedAt).getTime() - new Date(a.completedAt).getTime())
      .filter((log) => {
        if (childFilter !== 'all' && log.childId !== childFilter) return false;
        if (choreFilter !== 'all' && log.choreTitle !== choreFilter) return false;
        if (
          q &&
          !log.choreTitle.toLowerCase().includes(q) &&
          !log.childName.toLowerCase().includes(q) &&
          !log.verifiedByName.toLowerCase().includes(q) &&
          !(log.note ?? '').toLowerCase().includes(q)
        ) {
          return false;
        }
        return true;
      });
  }, [data.logs, childFilter, choreFilter, query]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
            Verified Chore History
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Every entry shows who did the chore, which parent signed off, and exact day &amp; time.
          </p>
        </div>

        <button
          type="button"
          onClick={() => exportHistoryCsv(filteredLogs)}
          disabled={filteredLogs.length === 0}
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition-colors disabled:opacity-50 min-h-[44px] whitespace-nowrap shrink-0"
        >
          <Download className="w-4 h-4" />
          Export CSV
        </button>
      </div>

      {/* Filters */}
      <div className="rounded-2xl bg-white border border-slate-200 p-4 flex flex-col lg:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search chore, child, parent, or note..."
            className="w-full rounded-xl border border-slate-200 bg-slate-50 pl-10 pr-4 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-blue-600 focus:outline-none min-h-[44px]"
          />
        </div>

        <div className="flex flex-wrap gap-2">
          <select
            aria-label="Filter by child"
            value={childFilter}
            onChange={(e) => setChildFilter(e.target.value)}
            className="rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-medium text-slate-700 min-h-[44px]"
          >
            <option value="all">All Children</option>
            {children.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by chore"
            value={choreFilter}
            onChange={(e) => setChoreFilter(e.target.value)}
            className="rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-medium text-slate-700 min-h-[44px]"
          >
            <option value="all">All Chores</option>
            {uniqueChoreTitles.map((title) => (
              <option key={title} value={title}>
                {title}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Log Table / Cards */}
      {filteredLogs.length === 0 ? (
        <div className="rounded-3xl bg-white border border-slate-200 p-10 text-center">
          <p className="text-base font-semibold text-slate-900">No matching chore logs</p>
          <p className="mt-1 text-sm text-slate-600">
            Completed chores will appear here as soon as a parent signs off on them.
          </p>
        </div>
      ) : (
        <div className="rounded-3xl bg-white border border-slate-200 overflow-hidden">
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/80 text-xs font-semibold text-slate-500">
                  <th className="py-3.5 px-5">Completed By</th>
                  <th className="py-3.5 px-4">Chore</th>
                  <th className="py-3.5 px-4">Parent Sign-Off</th>
                  <th className="py-3.5 px-5 text-right">Day &amp; Time</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filteredLogs.map((log) => {
                  const child = data.members.find((m) => m.id === log.childId);
                  return (
                    <tr key={log.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-3.5 px-5">
                        <div className="flex items-center gap-3">
                          <MemberAvatar
                            member={child}
                            name={log.childName}
                            sizeClass="w-9 h-9"
                            textSizeClass="text-xs"
                            ring
                          />
                          <span className="font-semibold text-slate-900">{log.childName}</span>
                        </div>
                      </td>
                      <td className="py-3.5 px-4">
                        <p className="font-medium text-slate-900">{log.choreTitle}</p>
                        {log.note && (
                          <p className="text-xs text-slate-500 mt-0.5">&ldquo;{log.note}&rdquo;</p>
                        )}
                      </td>
                      <td className="py-3.5 px-4">
                        <span className="inline-flex items-center gap-1.5 text-emerald-700 font-medium">
                          <CheckCircle2 className="w-4 h-4 shrink-0" />
                          {log.verifiedByName}
                        </span>
                      </td>
                      <td className="py-3.5 px-5 text-right text-slate-600 tabular-nums whitespace-nowrap">
                        {formatExactDateTime(log.completedAt)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <ul className="md:hidden divide-y divide-slate-100">
            {filteredLogs.map((log) => {
              const child = data.members.find((m) => m.id === log.childId);
              return (
                <li key={log.id} className="p-4 flex items-start gap-3">
                  <MemberAvatar
                    member={child}
                    name={log.childName}
                    sizeClass="w-10 h-10"
                    textSizeClass="text-xs"
                    ring
                  />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-bold text-slate-900">
                      {log.childName} · {log.choreTitle}
                    </p>
                    <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
                      {formatExactDateTime(log.completedAt)} · Signed off by {log.verifiedByName}
                    </p>
                    {log.note && (
                      <p className="text-xs text-slate-600 mt-1">&ldquo;{log.note}&rdquo;</p>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </div>
  );
};
