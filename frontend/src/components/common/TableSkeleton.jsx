import React from 'react';

export default function TableSkeleton({ rows = 5, cols = 5 }) {
  return (
    <div className="w-full animate-pulse">
      <div className="space-y-3 p-4">
        {/* Header row placeholder */}
        <div className="grid gap-4 py-2 border-b border-slate-100" style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}>
          {Array.from({ length: cols }).map((_, i) => (
            <div key={`th-${i}`} className="h-4 bg-slate-100 rounded"></div>
          ))}
        </div>
        {/* Data rows placeholder */}
        {Array.from({ length: rows }).map((_, r) => (
          <div
            key={`row-${r}`}
            className="grid gap-4 py-3.5 border-b border-slate-50 items-center"
            style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}
          >
            {Array.from({ length: cols }).map((_, c) => (
              <div
                key={`cell-${r}-${c}`}
                className="h-3.5 bg-slate-100 rounded"
                style={{ width: `${Math.floor(60 + Math.random() * 35)}%` }}
              ></div>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
