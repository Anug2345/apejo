import {
  createContext,
  ReactNode,
  useCallback,
  useContext,
  useEffect,
  useState,
} from 'react';
import {
  onAuthStateChanged,
  reauthenticateWithPopup,
  signInWithPopup,
  signOut,
  User,
} from 'firebase/auth';
import { auth, googleProvider } from '../lib/firebase';
import { ensureUserAndSettings } from '../lib/billingService';
import { BusinessSettings, UserProfile } from '../types/billing';

interface AuthContextValue {
  authReady: boolean;
  user: User | null;
  userProfile: UserProfile | null;
  businessSettings: BusinessSettings | null;
  authError: string | null;
  isSigningIn: boolean;
  settingsUnlockedUntil: number;
  signInWithGoogle: () => Promise<void>;
  authorizeSettingsAccess: () => Promise<boolean>;
  lockSettingsAccess: () => void;
  signOutUser: () => Promise<void>;
  setBusinessSettings: (settings: BusinessSettings) => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [businessSettings, setBusinessSettings] = useState<BusinessSettings | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [settingsUnlockedUntil, setSettingsUnlockedUntil] = useState<number>(0);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);
      if (!firebaseUser) {
        setUserProfile(null);
        setBusinessSettings(null);
        setSettingsUnlockedUntil(0);
        setAuthReady(true);
        return;
      }

      try {
        const { profile, settings } = await ensureUserAndSettings(
          firebaseUser.uid,
          firebaseUser.email || '',
          firebaseUser.displayName || 'Apéjo Staff'
        );
        setUserProfile(profile);
        setBusinessSettings(settings);
        setAuthError(null);
      } catch (err) {
        console.error('Failed to initialize workspace profile:', err);
        setAuthError(err instanceof Error ? err.message : 'Unable to load workspace settings.');
      } finally {
        setAuthReady(true);
      }
    });

    return unsubscribe;
  }, []);

  const signInWithGoogle = useCallback(async () => {
    setIsSigningIn(true);
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Sign-in failed.';
      setAuthError(msg);
    } finally {
      setIsSigningIn(false);
    }
  }, []);

  const authorizeSettingsAccess = useCallback(async (): Promise<boolean> => {
    if (!auth.currentUser) return false;
    try {
      await reauthenticateWithPopup(auth.currentUser, googleProvider);
      setSettingsUnlockedUntil(Date.now() + 15 * 60 * 1000);
      return true;
    } catch (err) {
      // Surface error unless caller handles fallback
      throw err;
    }
  }, []);

  const lockSettingsAccess = useCallback(() => {
    setSettingsUnlockedUntil(0);
  }, []);

  const signOutUser = useCallback(async () => {
    await signOut(auth);
    setSettingsUnlockedUntil(0);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        authReady,
        user,
        userProfile,
        businessSettings,
        authError,
        isSigningIn,
        settingsUnlockedUntil,
        signInWithGoogle,
        authorizeSettingsAccess,
        lockSettingsAccess,
        signOutUser,
        setBusinessSettings,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
