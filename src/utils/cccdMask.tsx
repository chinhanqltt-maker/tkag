import React, { useState, useEffect } from 'react';
import { Eye, EyeOff, Lock, ShieldCheck } from 'lucide-react';
import { useAdminAuth } from '../contexts/AdminAuthContext';
import { decryptCccd } from './cccdCrypto';

/**
 * Trả về chuỗi che hoàn toàn số CCCD/CMND khi chưa mở khóa quyền quản trị.
 * Không để lộ bất kỳ chữ số nào của CCCD/CMND.
 */
export function maskCccd(cccd: string | undefined | null): string {
  if (!cccd) return '';
  const clean = String(cccd).trim();
  if (!clean) return '';
  return '••••••••••••';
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
  const { isAdminUnlocked, adminPassword, openAdminPrompt } = useAdminAuth();
  const [revealed, setRevealed] = useState(false);

  useEffect(() => {
    if (!isAdminUnlocked) {
      setRevealed(false);
    }
  }, [isAdminUnlocked]);

  if (!cccd) {
    return <span className="text-slate-300 dark:text-slate-600">---</span>;
  }

  const decryptedValue = isAdminUnlocked && revealed ? decryptCccd(cccd, adminPassword) : '';
  const isShowingPlaintext = Boolean(isAdminUnlocked && revealed && decryptedValue);
  const displayText = isShowingPlaintext ? decryptedValue : maskCccd(cccd);

  const handleToggleReveal = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!isAdminUnlocked) {
      openAdminPrompt(() => setRevealed(true));
      return;
    }
    setRevealed(prev => !prev);
  };

  return (
    <span className={`inline-flex flex-wrap items-center gap-1.5 font-mono ${className}`}>
      <span className={isShowingPlaintext ? 'text-slate-900 dark:text-white font-bold' : 'tracking-wider text-slate-500 dark:text-slate-400'}>
        {displayText}
      </span>

      {badge && !isShowingPlaintext && (
        <span
          title="Dữ liệu CCCD đã được mã hóa. Yêu cầu mật khẩu quản trị để xem."
          className="inline-flex items-center text-[10px] font-sans font-semibold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800/60 px-1.5 py-0.5 rounded"
        >
          <ShieldCheck className="h-3 w-3 mr-0.5 shrink-0" />
          Đã mã hóa
        </span>
      )}

      {allowReveal && (
        <button
          type="button"
          onClick={handleToggleReveal}
          title={
            !isAdminUnlocked
              ? 'Nhập mật khẩu quản trị để giải mã và xem số CCCD/CMND'
              : isShowingPlaintext
              ? 'Ẩn số CCCD/CMND'
              : 'Nhấp để hiển thị số CCCD/CMND'
          }
          className={`inline-flex items-center gap-1 rounded transition-colors cursor-pointer ${
            badge && !isShowingPlaintext
              ? 'px-2 py-0.5 text-[11px] font-sans font-bold bg-amber-100 hover:bg-amber-200 dark:bg-amber-900/40 dark:hover:bg-amber-900/70 text-amber-800 dark:text-amber-300 border border-amber-300/70 dark:border-amber-700/60'
              : 'p-0.5 text-slate-400 hover:text-amber-600 dark:hover:text-amber-400'
          }`}
        >
          {!isAdminUnlocked ? (
            <>
              <Lock className="h-3 w-3" />
              {badge && <span>Mở khóa xem</span>}
            </>
          ) : isShowingPlaintext ? (
            <EyeOff className="h-3.5 w-3.5 text-blue-500" />
          ) : (
            <Eye className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
          )}
        </button>
      )}
    </span>
  );
};
