import React from 'react';
import { formatRupiah } from '@/utils/formatters';
import { getPlatformTheme } from '@/utils/platformTheme';
import { RotateCcw, Zap } from 'lucide-react';

export default function ServiceShowcaseCard({ service, onSelect }) {
  const theme = getPlatformTheme(service.category, service.name);
  const IconComponent = theme.icon;
  const isPopular = Boolean(service.refill);

  return (
    <button
      type="button"
      onClick={() => onSelect(service)}
      className="relative neo-card p-3 flex flex-col text-left cursor-pointer group w-full h-full"
    >
      {isPopular && (
        <span className="absolute -top-2.5 right-3 z-10 px-2.5 py-0.5 rounded-full bg-rose-500 text-white text-[10px] font-black uppercase tracking-wide border-2 border-slate-900 shadow-[2px_2px_0px_0px_#0f172a] rotate-3">
          Populer
        </span>
      )}

      {/* Visual Artwork Box */}
      <div
        className={`w-full aspect-[4/3] rounded-xl border-2 border-slate-900 overflow-hidden relative flex flex-col items-center justify-center p-3 ${theme.artworkBg}`}
      >
        <div
          className="absolute inset-0 opacity-20 pointer-events-none"
          style={{
            backgroundImage: theme.imageSrc
              ? 'radial-gradient(#94a3b8 1.2px, transparent 1.2px)'
              : 'radial-gradient(#ffffff 1.5px, transparent 1.5px)',
            backgroundSize: '12px 12px',
          }}
        />

        {theme.imageSrc ? (
          <div className="relative z-10 w-16 h-16 rounded-2xl bg-white border-2 border-slate-900 shadow-[3px_3px_0px_0px_#0f172a] flex items-center justify-center p-2.5 group-hover:scale-110 transition-transform duration-200">
            <img
              src={theme.imageSrc}
              alt={theme.label}
              className="w-full h-full object-contain"
            />
          </div>
        ) : (
          <div className="relative z-10 w-14 h-14 rounded-2xl bg-white/20 backdrop-blur-xs border-2 border-white/40 flex items-center justify-center text-white group-hover:scale-110 transition-transform duration-200">
            {IconComponent && <IconComponent className="w-8 h-8" />}
          </div>
        )}

        <span
          className={`relative z-10 mt-2.5 inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold border border-slate-900 ${theme.badgeBg}`}
        >
          {service.refill ? (
            <>
              <RotateCcw className="w-2.5 h-2.5" />
              Garansi Refill
            </>
          ) : (
            <>
              <Zap className="w-2.5 h-2.5" />
              Proses Kilat
            </>
          )}
        </span>
      </div>

      {/* Text Info */}
      <div className="mt-3 flex-1 flex flex-col">
        <h3 className="text-sm font-extrabold text-slate-900 leading-snug line-clamp-2 group-hover:text-violet-700 transition-colors">
          {service.name}
        </h3>
        <p className="text-xs text-slate-500 font-medium mt-1 truncate">
          {service.category}
        </p>

        <div className="mt-auto pt-3 flex items-baseline gap-1">
          <span className="text-xs text-slate-500">mulai</span>
          <span className="text-sm font-black text-violet-600">
            {formatRupiah(service.price_per_1000)}
          </span>
          <span className="text-[11px] text-slate-400 font-medium">/1K</span>
        </div>
      </div>
    </button>
  );
}
