import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ChevronDown, Download, FileSpreadsheet, FileText } from 'lucide-react';
import { exportRowsToExcel, exportRowsToPdf } from '../utils/calculations';

interface ExportMenuButtonProps {
  filenameBase: string;
  title: string;
  subtitle?: string;
  sheetName?: string;
  getRows: () => Record<string, unknown>[];
  buttonClassName?: string;
}

export function ExportMenuButton({
  filenameBase,
  title,
  subtitle = '',
  sheetName = 'Data',
  getRows,
  buttonClassName = 'inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-white transition-colors',
}: ExportMenuButtonProps) {
  const [open, setOpen] = useState(false);
  const [menuPos, setMenuPos] = useState<{ top: number; left: number }>({
    top: 0,
    left: 0,
  });
  const buttonRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  const updateMenuPosition = () => {
    if (!buttonRef.current) return;
    const rect = buttonRef.current.getBoundingClientRect();
    const menuWidth = 176;
    const left = Math.max(
      8,
      Math.min(rect.right - menuWidth, window.innerWidth - menuWidth - 8)
    );
    const spaceBelow = window.innerHeight - rect.bottom;
    const top = spaceBelow < 110 ? Math.max(8, rect.top - 96) : rect.bottom + 6;
    setMenuPos({ top, left });
  };

  useEffect(() => {
    if (!open) return;
    updateMenuPosition();

    const handleClickOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        buttonRef.current &&
        !buttonRef.current.contains(target) &&
        menuRef.current &&
        !menuRef.current.contains(target)
      ) {
        setOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    const handleReposition = () => updateMenuPosition();

    document.addEventListener('mousedown', handleClickOutside);
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('resize', handleReposition);
    window.addEventListener('scroll', handleReposition, true);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('resize', handleReposition);
      window.removeEventListener('scroll', handleReposition, true);
    };
  }, [open]);

  const handleExportPdf = () => {
    const rows = getRows();
    setOpen(false);
    if (!rows.length) return;
    exportRowsToPdf(filenameBase, title, subtitle, rows);
  };

  const handleExportExcel = () => {
    const rows = getRows();
    setOpen(false);
    if (!rows.length) return;
    exportRowsToExcel(filenameBase, sheetName, rows);
  };

  return (
    <div className="relative inline-block">
      <button
        ref={buttonRef}
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-haspopup="menu"
        aria-expanded={open}
        className={buttonClassName}
      >
        <Download className="w-3.5 h-3.5" />
        <span>Ekspor</span>
        <ChevronDown
          className={`w-3.5 h-3.5 text-slate-400 transition-transform ${
            open ? 'rotate-180' : ''
          }`}
        />
      </button>

      {open &&
        createPortal(
          <div
            ref={menuRef}
            role="menu"
            style={{ top: `${menuPos.top}px`, left: `${menuPos.left}px` }}
            className="fixed w-44 rounded-xl bg-white border border-slate-200 shadow-lg py-1.5 z-50"
          >
            <button
              type="button"
              role="menuitem"
              onClick={handleExportPdf}
              className="w-full px-3 py-2 text-left text-xs font-semibold text-slate-700 hover:bg-emerald-50/70 hover:text-[#15803D] flex items-center justify-between gap-2 transition-colors"
            >
              <span className="inline-flex items-center gap-2">
                <FileText className="w-3.5 h-3.5 text-rose-600" />
                <span>PDF</span>
              </span>
              <span className="text-[10px] font-mono text-slate-400">.pdf</span>
            </button>
            <button
              type="button"
              role="menuitem"
              onClick={handleExportExcel}
              className="w-full px-3 py-2 text-left text-xs font-semibold text-slate-700 hover:bg-emerald-50/70 hover:text-[#15803D] flex items-center justify-between gap-2 transition-colors"
            >
              <span className="inline-flex items-center gap-2">
                <FileSpreadsheet className="w-3.5 h-3.5 text-[#15803D]" />
                <span>Excel</span>
              </span>
              <span className="text-[10px] font-mono text-slate-400">.xlsx</span>
            </button>
          </div>,
          document.body
        )}
    </div>
  );
}
