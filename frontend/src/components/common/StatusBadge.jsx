import React from 'react';

export default function StatusBadge({ status }) {
  const normalized = String(status || '').toLowerCase();

  let styles = 'bg-slate-100 text-slate-800 border-slate-900';

  if (['completed', 'approved', 'success', 'active'].includes(normalized)) {
    styles = 'bg-emerald-200 text-emerald-950 border-slate-900';
  } else if (['in progress', 'processing'].includes(normalized)) {
    styles = 'bg-cyan-200 text-cyan-950 border-slate-900';
  } else if (['pending'].includes(normalized)) {
    styles = 'bg-amber-300 text-slate-950 border-slate-900';
  } else if (['canceled', 'rejected', 'error', 'suspended'].includes(normalized)) {
    styles = 'bg-rose-200 text-rose-950 border-slate-900';
  } else if (['partial'].includes(normalized)) {
    styles = 'bg-violet-200 text-violet-950 border-slate-900';
  }

  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-extrabold border-2 ${styles} whitespace-nowrap`}
    >
      <span className="w-1.5 h-1.5 rounded-full bg-current mr-1.5"></span>
      {status}
    </span>
  );
}
