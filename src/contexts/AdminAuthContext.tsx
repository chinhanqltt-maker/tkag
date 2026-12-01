import React, { createContext, useContext, useState, useRef, useCallback, useEffect } from 'react';
import { verifyAdminPassword } from '../utils/cccdCrypto';
import { AdminPasswordModal } from '../components/AdminPasswordModal';

const ADMIN_SESSION_KEY = 'QLTT_AG_ADMIN_CCCD_SESSION_V2';
const LEGACY_ADMIN_KEY = 'QLTT_AG_ADMIN_CCCD_SESSION_V1';
const ADMIN_SESSION_TTL_MS = 15 * 60 * 1000; // 15 phút

interface AdminAuthContextValue {
  isAdminUnlocked: boolean;
  adminPassword: string | null;
  unlockAdmin: (password: string) => boolean;
  lockAdmin: () => void;
  openAdminPrompt: (onUnlocked?: () => void) => void;
}

const AdminAuthContext = createContext<AdminAuthContextValue>({
  isAdminUnlocked: false,
  adminPassword: null,
  unlockAdmin: () => false,
  lockAdmin: () => {},
  openAdminPrompt: () => {}
});

export function getValidSessionAdminPassword(): string | null {
  try {
    sessionStorage.removeItem(LEGACY_ADMIN_KEY);
    const raw = sessionStorage.getItem(ADMIN_SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (
      parsed &&
      typeof parsed.password === 'string' &&
      typeof parsed.expiresAt === 'number' &&
      parsed.expiresAt > Date.now() &&
      verifyAdminPassword(parsed.password)
    ) {
      return parsed.password;
    }
    sessionStorage.removeItem(ADMIN_SESSION_KEY);
  } catch {
    try {
      sessionStorage.removeItem(ADMIN_SESSION_KEY);
    } catch {}
  }
  return null;
}

export const AdminAuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [adminPassword, setAdminPassword] = useState<string | null>(() => getValidSessionAdminPassword());
  const [isPromptOpen, setIsPromptOpen] = useState(false);
  const pendingCallbackRef = useRef<(() => void) | null>(null);

  const lockAdmin = useCallback(() => {
    setAdminPassword(null);
    pendingCallbackRef.current = null;
    try {
      sessionStorage.removeItem(LEGACY_ADMIN_KEY);
      sessionStorage.removeItem(ADMIN_SESSION_KEY);
    } catch {}
  }, []);

  const unlockAdmin = useCallback((password: string): boolean => {
    if (!verifyAdminPassword(password)) {
      return false;
    }
    setAdminPassword(password);
    try {
      sessionStorage.setItem(
        ADMIN_SESSION_KEY,
        JSON.stringify({ password, expiresAt: Date.now() + ADMIN_SESSION_TTL_MS })
      );
    } catch {}
    setIsPromptOpen(false);
    if (pendingCallbackRef.current) {
      const cb = pendingCallbackRef.current;
      pendingCallbackRef.current = null;
      cb();
    }
    return true;
  }, []);

  // Automatically re-lock admin CCCD session when 15-minute TTL expires
  useEffect(() => {
    if (!adminPassword) return;
    const timer = setInterval(() => {
      if (!getValidSessionAdminPassword()) {
        lockAdmin();
      }
    }, 2000);
    return () => clearInterval(timer);
  }, [adminPassword, lockAdmin]);

  const openAdminPrompt = useCallback((onUnlocked?: () => void) => {
    pendingCallbackRef.current = onUnlocked || null;
    setIsPromptOpen(true);
  }, []);

  return (
    <AdminAuthContext.Provider
      value={{
        isAdminUnlocked: Boolean(adminPassword),
        adminPassword,
        unlockAdmin,
        lockAdmin,
        openAdminPrompt
      }}
    >
      {children}
      <AdminPasswordModal
        isOpen={isPromptOpen}
        onClose={() => {
          pendingCallbackRef.current = null;
          setIsPromptOpen(false);
        }}
        onVerify={unlockAdmin}
      />
    </AdminAuthContext.Provider>
  );
};

export function useAdminAuth() {
  return useContext(AdminAuthContext);
}
