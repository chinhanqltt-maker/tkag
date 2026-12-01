import React, { createContext, useContext, useState, useRef, useCallback } from 'react';
import { verifyAdminPassword } from '../utils/cccdCrypto';
import { AdminPasswordModal } from '../components/AdminPasswordModal';

const ADMIN_SESSION_KEY = 'QLTT_AG_ADMIN_CCCD_SESSION_V1';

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

function loadInitialAdminPassword(): string | null {
  try {
    const saved = sessionStorage.getItem(ADMIN_SESSION_KEY);
    if (saved && verifyAdminPassword(saved)) {
      return saved;
    }
    sessionStorage.removeItem(ADMIN_SESSION_KEY);
  } catch {
    // ignore storage errors
  }
  return null;
}

export const AdminAuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [adminPassword, setAdminPassword] = useState<string | null>(() => loadInitialAdminPassword());
  const [isPromptOpen, setIsPromptOpen] = useState(false);
  const pendingCallbackRef = useRef<(() => void) | null>(null);

  const unlockAdmin = useCallback((password: string): boolean => {
    if (!verifyAdminPassword(password)) {
      return false;
    }
    setAdminPassword(password);
    try {
      sessionStorage.setItem(ADMIN_SESSION_KEY, password);
    } catch {
      // ignore
    }
    setIsPromptOpen(false);
    if (pendingCallbackRef.current) {
      const cb = pendingCallbackRef.current;
      pendingCallbackRef.current = null;
      cb();
    }
    return true;
  }, []);

  const lockAdmin = useCallback(() => {
    setAdminPassword(null);
    pendingCallbackRef.current = null;
    try {
      sessionStorage.removeItem(ADMIN_SESSION_KEY);
    } catch {
      // ignore
    }
  }, []);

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
