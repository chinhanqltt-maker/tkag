import React, { useState } from 'react';
import { Eye, EyeOff, ShieldCheck } from 'lucide-react';

/**
 * Mã hóa / che số CCCD (12 số) hoặc CMND (9 số) để bảo vệ dữ liệu cá nhân theo Nghị định 13/2023/NĐ-CP
 * - CCCD 12 số: 089185027782 -> 0891****7782
 * - CMND 9 số:  371877535    -> 371***535
 */
export function maskCccd(cccd: string | undefined | null): string {
  if (!cccd) return '';
  const clean = String(cccd).trim();
  if (clean.length < 5) return clean;

  if (clean.length >= 12) {
    return `${clean.slice(0, 4)}****${clean.slice(-4)}`;
  } else if (clean.length >= 9) {
    return `${clean.slice(0, 3)}***${clean.slice(-3)}`;
  } else {
    const prefix = clean.slice(0, 2);
    const suffix = clean.slice(-2);
    const maskLen = Math.max(2, clean.length - 4);
    return `${prefix}${'*'.repeat(maskLen)}${suffix}`;
  }
}

interface MaskedCccdProps {
  cccd: string | undefined | null;
  allowReveal?: boolean;
  className?: string;
  badge?: boolean;
}

export const MaskedCccd: React.FC<MaskedCccdProps> = ({
  cccd,
  allowReveal = true,
  className = '',
  badge = false
}) => {
  const [revealed, setRevealed] = useState(false);

  if (!cccd) {
    return <span className="text-slate-300 dark:text-slate-600">---</span>;
  }

  const masked = maskCccd(cccd);
  const displayText = revealed ? cccd : masked;

  return (
    <span className={`inline-flex items-center gap-1.5 font-mono ${className}`}>
      <span>{displayText}</span>
      {badge && !revealed && (
        <span
          title="Đã mã hóa bảo vệ thông tin CCCD theo NĐ 13/2023/NĐ-CP"
          className="inline-flex items-center text-[10px] text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40 px-1 py-0.2 rounded"
        >
          <ShieldCheck className="h-3 w-3 mr-0.5" />
          Đã mã hóa
        </span>
      )}
      {allowReveal && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            setRevealed(!revealed);
          }}
          title={revealed ? "Ẩn số CCCD" : "Nhấp để hiển thị số CCCD đầy đủ"}
          className="text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 p-0.5 rounded transition-colors"
        >
          {revealed ? <EyeOff className="h-3.5 w-3.5 text-blue-500" /> : <Eye className="h-3.5 w-3.5" />}
        </button>
      )}
    </span>
  );
};
