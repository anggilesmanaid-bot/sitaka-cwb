import React, { useEffect } from 'react';
import { Pencil, X } from 'lucide-react';

export interface DetailFieldItem {
  label: string;
  value: React.ReactNode;
  fullWidth?: boolean;
  highlight?: 'green' | 'amber' | 'rose' | 'neutral';
  mono?: boolean;
}

interface DataDetailModalProps {
  isOpen: boolean;
  title: string;
  subtitle?: string;
  badge?: {
    label: string;
    className?: string;
  };
  fields: DetailFieldItem[];
  footerExtra?: React.ReactNode;
  onClose: () => void;
  onEdit?: () => void;
}

export function DataDetailModal({
  isOpen,
  title,
  subtitle,
  badge,
  fields,
  footerExtra,
  onClose,
  onEdit,
}: DataDetailModalProps) {
  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 backdrop-blur-xs p-4"
      role="dialog"
      aria-modal="true"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-white/95 backdrop-blur-xl rounded-2xl max-w-xl w-full border border-white shadow-2xl max-h-[90vh] flex flex-col overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="font-display text-base font-bold text-slate-900 truncate">
                {title}
              </h3>
              {badge && (
                <span
                  className={`inline-flex items-center px-2 py-0.5 rounded-lg text-[10.5px] font-semibold border ${
                    badge.className || 'bg-emerald-50 text-[#15803D] border-emerald-200'
                  }`}
                >
                  {badge.label}
                </span>
              )}
            </div>
            {subtitle && (
              <p className="text-xs text-slate-500 mt-0.5 truncate">{subtitle}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup detail"
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          {fields.map((field, idx) => {
            const boxStyle =
              field.highlight === 'green'
                ? 'bg-emerald-50/70 border-emerald-200/70'
                : field.highlight === 'amber'
                  ? 'bg-amber-50/70 border-amber-200/70'
                  : field.highlight === 'rose'
                    ? 'bg-rose-50/70 border-rose-200/70'
                    : 'bg-slate-50/90 border-slate-200/70';

            const valueStyle =
              field.highlight === 'green'
                ? 'text-[#15803D]'
                : field.highlight === 'amber'
                  ? 'text-amber-800'
                  : field.highlight === 'rose'
                    ? 'text-rose-700'
                    : 'text-slate-900';

            return (
              <div
                key={`${field.label}-${idx}`}
                className={`${field.fullWidth ? 'sm:col-span-2' : ''} rounded-xl border p-3 ${boxStyle}`}
              >
                <span className="block text-[11px] font-semibold text-slate-500 mb-1">
                  {field.label}
                </span>
                <div
                  className={`font-semibold leading-relaxed break-words ${valueStyle} ${
                    field.mono ? 'font-mono tabular-nums' : ''
                  }`}
                >
                  {field.value === undefined || field.value === null || field.value === ''
                    ? '-'
                    : field.value}
                </div>
              </div>
            );
          })}
        </div>

        <div className="px-6 py-3.5 border-t border-slate-100 bg-slate-50/60 flex flex-wrap items-center justify-between gap-2">
          <div>{footerExtra}</div>
          <div className="flex items-center gap-2 ml-auto">
            {onEdit && (
              <button
                type="button"
                onClick={onEdit}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 text-xs font-semibold transition-colors"
              >
                <Pencil className="w-3.5 h-3.5" />
                <span>Edit Data</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-semibold text-slate-700 transition-colors"
            >
              Tutup
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
