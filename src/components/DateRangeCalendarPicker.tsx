import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Calendar, ChevronDown, ChevronLeft, ChevronRight } from 'lucide-react';

interface DateRangeCalendarPickerProps {
  from: string;
  to: string;
  onChange: (from: string, to: string) => void;
  onReset?: () => void;
  isCustom?: boolean;
  mode?: 'range' | 'single';
  ariaLabel?: string;
  buttonClassName?: string;
}

const BULAN_INDO = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
];

const HARI_INDO = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'];

function formatDateShort(isoDate: string): string {
  const [y, m, d] = isoDate.split('-').map(Number);
  if (!y || !m || !d) return isoDate;
  return new Date(y, m - 1, d).toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

function toIsoDate(year: number, monthIndex: number, day: number): string {
  return `${year}-${String(monthIndex + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

export function DateRangeCalendarPicker({
  from,
  to,
  onChange,
  onReset,
  isCustom = false,
  mode = 'range',
  ariaLabel = 'Pilih rentang tanggal',
  buttonClassName = 'w-full inline-flex items-center justify-between gap-2 px-3 py-2 rounded-xl liquid-glass-bar text-xs font-semibold text-slate-800 hover:border-[#15803D] transition-colors',
}: DateRangeCalendarPickerProps) {
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState<{ top: number; left: number }>({ top: 0, left: 0 });
  const triggerRef = useRef<HTMLButtonElement>(null);
  const popoverRef = useRef<HTMLDivElement>(null);

  const initialAnchor = useMemo(() => {
    const refIso = to || from || new Date().toISOString().slice(0, 10);
    const [y, m] = refIso.split('-').map(Number);
    return {
      year: y || new Date().getFullYear(),
      month: (m ? m - 1 : new Date().getMonth()),
    };
  }, [from, to]);

  const [viewYear, setViewYear] = useState(initialAnchor.year);
  const [viewMonth, setViewMonth] = useState(initialAnchor.month);
  const [draftStart, setDraftStart] = useState<string>(from);
  const [draftEnd, setDraftEnd] = useState<string | null>(to);
  const [hoverIso, setHoverIso] = useState<string | null>(null);

  useEffect(() => {
    if (!open) {
      setDraftStart(from);
      setDraftEnd(to);
      setHoverIso(null);
    }
  }, [from, to, open]);

  const updatePosition = () => {
    if (!triggerRef.current) return;
    const rect = triggerRef.current.getBoundingClientRect();
    const popW = 308;
    const popH = 380;
    const left = Math.max(8, Math.min(rect.left, window.innerWidth - popW - 8));
    const spaceBelow = window.innerHeight - rect.bottom;
    const top = spaceBelow < popH && rect.top > popH ? rect.top - popH - 6 : rect.bottom + 6;
    setPos({ top: Math.max(8, top), left });
  };

  useEffect(() => {
    if (!open) return;
    setViewYear(initialAnchor.year);
    setViewMonth(initialAnchor.month);
    setDraftStart(from);
    setDraftEnd(to);
    setHoverIso(null);
    updatePosition();

    const handleOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        triggerRef.current &&
        !triggerRef.current.contains(target) &&
        popoverRef.current &&
        !popoverRef.current.contains(target)
      ) {
        setOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    const handleReposition = () => updatePosition();

    document.addEventListener('mousedown', handleOutside);
    window.addEventListener('keydown', handleEsc);
    window.addEventListener('resize', handleReposition);
    window.addEventListener('scroll', handleReposition, true);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      window.removeEventListener('keydown', handleEsc);
      window.removeEventListener('resize', handleReposition);
      window.removeEventListener('scroll', handleReposition, true);
    };
  }, [open, initialAnchor.year, initialAnchor.month, from, to]);

  const yearOptions = useMemo(() => {
    const curY = new Date().getFullYear();
    const minY = Math.min(curY - 5, viewYear, Number(from.slice(0, 4)) || curY);
    const maxY = Math.max(curY + 5, viewYear, Number(to.slice(0, 4)) || curY);
    const years: number[] = [];
    for (let y = minY; y <= maxY; y++) years.push(y);
    return years;
  }, [viewYear, from, to]);

  const calendarCells = useMemo(() => {
    const firstDayJs = new Date(viewYear, viewMonth, 1).getDay(); // 0=Sun..6=Sat
    const mondayOffset = (firstDayJs + 6) % 7; // 0=Mon..6=Sun
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const cells: (string | null)[] = [];
    for (let i = 0; i < mondayOffset; i++) cells.push(null);
    for (let d = 1; d <= daysInMonth; d++) cells.push(toIsoDate(viewYear, viewMonth, d));
    while (cells.length % 7 !== 0) cells.push(null);
    return cells;
  }, [viewYear, viewMonth]);

  const handlePrevMonth = () => {
    if (viewMonth === 0) {
      setViewMonth(11);
      setViewYear((y) => y - 1);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (viewMonth === 11) {
      setViewMonth(0);
      setViewYear((y) => y + 1);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const handleDayClick = (iso: string) => {
    if (mode === 'single') {
      setDraftStart(iso);
      setDraftEnd(iso);
      onChange(iso, iso);
      setOpen(false);
      return;
    }
    if (draftEnd !== null || !draftStart) {
      setDraftStart(iso);
      setDraftEnd(null);
      return;
    }
    const [start, end] = iso < draftStart ? [iso, draftStart] : [draftStart, iso];
    setDraftStart(start);
    setDraftEnd(end);
    onChange(start, end);
  };

  const handleSelectToday = () => {
    const now = new Date();
    const todayIso = toIsoDate(now.getFullYear(), now.getMonth(), now.getDate());
    setViewYear(now.getFullYear());
    setViewMonth(now.getMonth());
    setDraftStart(todayIso);
    setDraftEnd(todayIso);
    onChange(todayIso, todayIso);
    if (mode === 'single') {
      setOpen(false);
    }
  };

  const handleSelectDisplayedMonth = () => {
    const lastDay = new Date(viewYear, viewMonth + 1, 0).getDate();
    const mFrom = toIsoDate(viewYear, viewMonth, 1);
    const mTo = toIsoDate(viewYear, viewMonth, lastDay);
    setDraftStart(mFrom);
    setDraftEnd(mTo);
    onChange(mFrom, mTo);
  };

  const handleCloseDone = () => {
    if (draftEnd === null && draftStart) {
      setDraftEnd(draftStart);
      onChange(draftStart, draftStart);
    }
    setOpen(false);
  };

  // Determine visual highlight range (either finalized range or live start..hover preview)
  const [visualFrom, visualTo] = useMemo(() => {
    if (mode === 'single') {
      return [draftStart, draftStart];
    }
    if (draftEnd !== null) {
      return draftStart <= draftEnd ? [draftStart, draftEnd] : [draftEnd, draftStart];
    }
    if (draftStart && hoverIso) {
      return draftStart <= hoverIso ? [draftStart, hoverIso] : [hoverIso, draftStart];
    }
    return [draftStart, draftStart];
  }, [mode, draftStart, draftEnd, hoverIso]);

  const displayLabel = useMemo(() => {
    if (!from && !to) return mode === 'single' ? 'Pilih Tanggal' : 'Pilih Periode';
    if (mode === 'single' || from === to) return formatDateShort(from || to);
    return `${formatDateShort(from)} – ${formatDateShort(to)}`;
  }, [mode, from, to]);

  return (
    <div className="relative">
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-label={ariaLabel}
        aria-expanded={open}
        className={buttonClassName}
      >
        <span className="inline-flex items-center gap-2 min-w-0">
          <Calendar className="w-3.5 h-3.5 text-[#15803D] shrink-0" />
          <span className="truncate font-mono tabular-nums">{displayLabel}</span>
        </span>
        <ChevronDown
          className={`w-3.5 h-3.5 text-slate-400 shrink-0 transition-transform ${
            open ? 'rotate-180' : ''
          }`}
        />
      </button>

      {open &&
        createPortal(
          <div
            ref={popoverRef}
            style={{ top: `${pos.top}px`, left: `${pos.left}px` }}
            className="fixed z-[60] w-[308px] rounded-2xl liquid-glass-popover bg-white/95 dark:bg-slate-900/95 backdrop-blur-xl border border-slate-200/80 dark:border-white/15 shadow-2xl p-3.5 space-y-3"
          >
            {/* Active Selection Readout */}
            {mode === 'single' ? (
              <div className="bg-slate-50 border border-slate-200/70 rounded-xl px-3 py-2 flex items-center justify-between text-[11px]">
                <span className="text-[10px] font-semibold text-slate-400 uppercase">
                  Tanggal Dipilih
                </span>
                <span className="font-mono font-bold text-[#15803D]">
                  {draftStart ? formatDateShort(draftStart) : '-'}
                </span>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2 bg-slate-50 border border-slate-200/70 rounded-xl p-2 text-[11px]">
                <div
                  className={`px-2 py-1 rounded-lg ${
                    draftEnd === null ? 'bg-[#ECFDF5] border border-emerald-200' : 'bg-white'
                  }`}
                >
                  <span className="block text-[9.5px] font-semibold text-slate-400 uppercase">
                    Dari Tanggal
                  </span>
                  <span className="font-mono font-bold text-slate-800">
                    {draftStart ? formatDateShort(draftStart) : '-'}
                  </span>
                </div>
                <div
                  className={`px-2 py-1 rounded-lg ${
                    draftEnd === null
                      ? 'bg-amber-50 border border-amber-200 text-amber-900'
                      : 'bg-white'
                  }`}
                >
                  <span className="block text-[9.5px] font-semibold text-slate-400 uppercase">
                    Sampai Tanggal
                  </span>
                  <span className="font-mono font-bold text-slate-800">
                    {draftEnd ? formatDateShort(draftEnd) : 'Klik tgl akhir...'}
                  </span>
                </div>
              </div>
            )}

            {/* Month & Year Navigation */}
            <div className="flex items-center justify-between gap-1.5">
              <button
                type="button"
                onClick={handlePrevMonth}
                aria-label="Bulan sebelumnya"
                className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-600 transition-colors"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>

              <div className="flex items-center gap-1.5 flex-1 justify-center">
                <select
                  value={viewMonth}
                  onChange={(e) => setViewMonth(Number(e.target.value))}
                  aria-label="Pilih bulan"
                  className="bg-slate-50 border border-slate-200 rounded-lg px-2 py-1 text-xs font-semibold text-slate-800 focus:outline-none focus:border-[#15803D]"
                >
                  {BULAN_INDO.map((nama, idx) => (
                    <option key={nama} value={idx}>
                      {nama}
                    </option>
                  ))}
                </select>

                <select
                  value={viewYear}
                  onChange={(e) => setViewYear(Number(e.target.value))}
                  aria-label="Pilih tahun"
                  className="bg-slate-50 border border-slate-200 rounded-lg px-2 py-1 text-xs font-mono font-semibold text-slate-800 focus:outline-none focus:border-[#15803D]"
                >
                  {yearOptions.map((y) => (
                    <option key={y} value={y}>
                      {y}
                    </option>
                  ))}
                </select>
              </div>

              <button
                type="button"
                onClick={handleNextMonth}
                aria-label="Bulan berikutnya"
                className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-600 transition-colors"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            {/* Weekday Header */}
            <div className="grid grid-cols-7 gap-0.5 text-center">
              {HARI_INDO.map((h) => (
                <div key={h} className="text-[10px] font-bold text-slate-400 py-1">
                  {h}
                </div>
              ))}
            </div>

            {/* Calendar Days Grid */}
            <div className="grid grid-cols-7 gap-y-1">
              {calendarCells.map((iso, idx) => {
                if (!iso) {
                  return <div key={`empty-${idx}`} className="h-8" />;
                }
                const dayNum = Number(iso.slice(8, 10));
                const isStart = iso === visualFrom;
                const isEnd = iso === visualTo;
                const isCap = isStart || isEnd;
                const isInRange = Boolean(
                  visualFrom && visualTo && iso > visualFrom && iso < visualTo
                );

                return (
                  <button
                    key={iso}
                    type="button"
                    onClick={() => handleDayClick(iso)}
                    onMouseEnter={() => {
                      if (mode === 'range' && draftEnd === null) setHoverIso(iso);
                    }}
                    className={`h-8 w-full text-xs font-mono tabular-nums transition-colors flex items-center justify-center ${
                      isCap
                        ? 'bg-[#15803D] text-white font-bold rounded-lg shadow-xs'
                        : mode === 'range' && isInRange
                          ? 'bg-[#ECFDF5] text-[#15803D] font-semibold'
                          : 'text-slate-700 hover:bg-slate-100 rounded-lg'
                    }`}
                  >
                    {dayNum}
                  </button>
                );
              })}
            </div>

            {/* Footer Shortcuts */}
            <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={handleSelectToday}
                  className="text-[11px] font-semibold text-slate-600 hover:text-[#15803D] hover:underline"
                >
                  Hari Ini
                </button>
                {mode === 'range' && (
                  <button
                    type="button"
                    onClick={handleSelectDisplayedMonth}
                    className="text-[11px] font-semibold text-[#15803D] hover:underline"
                  >
                    1 Bulan Penuh
                  </button>
                )}
                {onReset && isCustom && (
                  <button
                    type="button"
                    onClick={() => {
                      onReset();
                      setOpen(false);
                    }}
                    className="text-[11px] font-semibold text-slate-500 hover:text-slate-800 hover:underline"
                  >
                    Semua
                  </button>
                )}
              </div>

              <button
                type="button"
                onClick={handleCloseDone}
                className="px-3 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-[11px] font-semibold transition-colors"
              >
                Selesai
              </button>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}
