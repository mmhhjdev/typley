'use client';

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import type { User } from '@supabase/supabase-js';
import { getDictionary, type Dictionary } from '@/i18n';
import {
  clearGuestResults,
  DEFAULT_APPEARANCE_SETTINGS,
  DEFAULT_NOTIFICATION_SETTINGS,
  DEFAULT_TYPING_SETTINGS,
  getGuestResults,
  getStoredAppearance,
  getStoredLocale,
  getStoredNotificationSettings,
  getStoredTypingSettings,
  setStoredAppearance,
  setStoredLocale,
  setStoredNotificationSettings,
  setStoredTypingSettings,
} from '@/lib/storage/local';
import {
  getSupabaseBrowserClient,
  getSupabaseEdgeFunctionUrl,
} from '@/lib/supabase/client';
import type {
  AppearanceSettings,
  Locale,
  NotificationSettings,
  TypingSettings,
  UserProfile,
} from '@/lib/supabase/types';

interface ToastItem {
  id: string;
  message: string;
  variant?: 'default' | 'error' | 'success';
  actionLabel?: string;
  onAction?: () => void;
}

interface AppContextValue {
  locale: Locale;
  dir: 'rtl' | 'ltr';
  t: Dictionary;
  setLocale: (next: Locale) => void;
  appearance: AppearanceSettings;
  updateAppearance: (patch: Partial<AppearanceSettings>) => void;
  typingSettings: TypingSettings;
  updateTypingSettings: (patch: Partial<TypingSettings>) => void;
  notificationSettings: NotificationSettings;
  updateNotificationSettings: (patch: Partial<NotificationSettings>) => void;
  user: User | null;
  profile: UserProfile | null;
  authLoading: boolean;
  refreshProfile: () => Promise<void>;
  signOut: () => Promise<void>;
  toasts: ToastItem[];
  pushToast: (toast: Omit<ToastItem, 'id'>) => void;
  dismissToast: (id: string) => void;
  lowPowerDevice: boolean;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>('fa');
  const [appearance, setAppearance] = useState<AppearanceSettings>(
    DEFAULT_APPEARANCE_SETTINGS
  );
  const [typingSettings, setTypingSettings] = useState<TypingSettings>(
    DEFAULT_TYPING_SETTINGS
  );
  const [notificationSettings, setNotificationSettings] =
    useState<NotificationSettings>(DEFAULT_NOTIFICATION_SETTINGS);
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [authLoading, setAuthLoading] = useState<boolean>(true);
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [lowPowerDevice, setLowPowerDevice] = useState<boolean>(false);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const pushToast = useCallback(
    (toast: Omit<ToastItem, 'id'>) => {
      const id =
        typeof crypto !== 'undefined' && crypto.randomUUID
          ? crypto.randomUUID()
          : `${Date.now()}-${Math.random()}`;
      setToasts((prev) => [...prev.slice(-3), { ...toast, id }]);
      if (!toast.onAction) {
        setTimeout(() => {
          setToasts((prev) => prev.filter((item) => item.id !== id));
        }, 5000);
      }
    },
    []
  );

  // Hydrate stored preferences safely on mount
  useEffect(() => {
    setLocaleState(getStoredLocale());
    setAppearance(getStoredAppearance());
    setTypingSettings(getStoredTypingSettings());
    setNotificationSettings(getStoredNotificationSettings());

    const nav = navigator as Navigator & { deviceMemory?: number };
    const cores = navigator.hardwareConcurrency ?? 4;
    const memory = nav.deviceMemory ?? 4;
    if (cores <= 2 || memory <= 2) {
      setLowPowerDevice(true);
    }
  }, []);

  // Sync HTML attributes (lang, dir, .dark, .reduced-motion, manifest)
  useEffect(() => {
    const html = document.documentElement;
    html.lang = locale;
    html.dir = locale === 'fa' ? 'rtl' : 'ltr';
    html.classList.toggle('dark', appearance.theme === 'dark');
    html.classList.toggle('reduced-motion', appearance.reducedMotion);

    const manifestLink = document.querySelector<HTMLLinkElement>(
      'link[rel="manifest"]'
    );
    if (manifestLink) {
      manifestLink.href =
        locale === 'en' ? '/manifest.en.webmanifest' : '/manifest.webmanifest';
    }
  }, [locale, appearance]);

  const syncGuestResultsToAccount = useCallback(async (accessToken: string) => {
    const guestResults = getGuestResults();
    if (guestResults.length === 0) return;

    const fnUrl = getSupabaseEdgeFunctionUrl('submit-result');
    const supabase = getSupabaseBrowserClient();
    if (!supabase) return;

    // Merge guest records with client_id duplicate protection
    const syncedIds: string[] = [];
    for (const item of guestResults) {
      try {
        if (fnUrl) {
          // If guest result has no raw timeline, insert safely via RPC/upsert or edge fallback
          const { error } = await supabase.from('test_results').upsert(
            {
              client_id: item.client_id,
              text_id: item.text_id,
              language: item.language,
              length_bucket: item.length_bucket,
              net_wpm: Math.min(300, Math.max(0, item.net_wpm)),
              gross_wpm: Math.min(350, Math.max(0, item.gross_wpm)),
              accuracy: Math.min(100, Math.max(0, item.accuracy)),
              errors: Math.max(0, item.errors),
              corrected_errors: Math.max(0, item.corrected_errors),
              missed_chars: Math.max(0, item.missed_chars),
              elapsed_ms: Math.max(500, item.elapsed_ms),
              stars: Math.min(5, Math.max(1, item.stars)),
              wpm_series: item.wpm_series,
              created_at: item.created_at,
            },
            { onConflict: 'client_id', ignoreDuplicates: true }
          );
          if (!error) {
            syncedIds.push(item.client_id);
          }
        }
      } catch {
        // Keep unsynced guest results if offline
      }
      void accessToken;
    }

    if (syncedIds.length === guestResults.length) {
      clearGuestResults();
    }
  }, []);

  const loadUserAndSettings = useCallback(
    async (currentUser: User | null) => {
      if (!currentUser) {
        setProfile(null);
        return;
      }
      const supabase = getSupabaseBrowserClient();
      if (!supabase) return;

      const { data: profileData } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', currentUser.id)
        .maybeSingle();

      if (profileData) {
        setProfile(profileData as UserProfile);
      }

      const { data: settingsData } = await supabase
        .from('user_settings')
        .select('typing_settings, notification_settings')
        .eq('user_id', currentUser.id)
        .maybeSingle();

      if (settingsData?.typing_settings) {
        const merged = {
          ...DEFAULT_TYPING_SETTINGS,
          ...(settingsData.typing_settings as Partial<TypingSettings>),
        };
        setTypingSettings(merged);
        setStoredTypingSettings(merged);
      }

      if (settingsData?.notification_settings) {
        const mergedNotif = {
          ...DEFAULT_NOTIFICATION_SETTINGS,
          ...(settingsData.notification_settings as Partial<NotificationSettings>),
        };
        setNotificationSettings(mergedNotif);
        setStoredNotificationSettings(mergedNotif);
      }
    },
    []
  );

  // Supabase Auth subscription
  useEffect(() => {
    const supabase = getSupabaseBrowserClient();
    if (!supabase) {
      setAuthLoading(false);
      return;
    }

    let mounted = true;
    supabase.auth.getSession().then(({ data }) => {
      if (!mounted) return;
      const nextUser = data.session?.user ?? null;
      setUser(nextUser);
      setAuthLoading(false);
      if (nextUser) {
        void loadUserAndSettings(nextUser);
        if (data.session?.access_token) {
          void syncGuestResultsToAccount(data.session.access_token);
        }
      }
    });

    const { data: subscription } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        if (!mounted) return;
        const nextUser = session?.user ?? null;
        setUser(nextUser);
        setAuthLoading(false);
        if (nextUser) {
          void loadUserAndSettings(nextUser);
          if (session?.access_token) {
            void syncGuestResultsToAccount(session.access_token);
          }
        } else {
          setProfile(null);
        }
      }
    );

    return () => {
      mounted = false;
      subscription.subscription.unsubscribe();
    };
  }, [loadUserAndSettings, syncGuestResultsToAccount]);

  const setLocale = useCallback((next: Locale) => {
    setLocaleState(next);
    setStoredLocale(next);
  }, []);

  const updateAppearance = useCallback((patch: Partial<AppearanceSettings>) => {
    setAppearance((prev) => {
      const next = { ...prev, ...patch };
      setStoredAppearance(next);
      return next;
    });
  }, []);

  const updateTypingSettings = useCallback(
    (patch: Partial<TypingSettings>) => {
      setTypingSettings((prev) => {
        const next = { ...prev, ...patch };
        setStoredTypingSettings(next);
        const supabase = getSupabaseBrowserClient();
        if (supabase && user) {
          void supabase.from('user_settings').upsert({
            user_id: user.id,
            typing_settings: next,
            updated_at: new Date().toISOString(),
          });
        }
        return next;
      });
    },
    [user]
  );

  const updateNotificationSettings = useCallback(
    (patch: Partial<NotificationSettings>) => {
      setNotificationSettings((prev) => {
        const next = { ...prev, ...patch };
        setStoredNotificationSettings(next);
        const supabase = getSupabaseBrowserClient();
        if (supabase && user) {
          void supabase.from('user_settings').upsert({
            user_id: user.id,
            notification_settings: next,
            updated_at: new Date().toISOString(),
          });
        }
        return next;
      });
    },
    [user]
  );

  const refreshProfile = useCallback(async () => {
    await loadUserAndSettings(user);
  }, [loadUserAndSettings, user]);

  const signOut = useCallback(async () => {
    const supabase = getSupabaseBrowserClient();
    if (supabase) {
      await supabase.auth.signOut();
    }
    setUser(null);
    setProfile(null);
  }, []);

  const t = useMemo(() => getDictionary(locale) as Dictionary, [locale]);

  const value = useMemo<AppContextValue>(
    () => ({
      locale,
      dir: locale === 'fa' ? 'rtl' : 'ltr',
      t,
      setLocale,
      appearance,
      updateAppearance,
      typingSettings,
      updateTypingSettings,
      notificationSettings,
      updateNotificationSettings,
      user,
      profile,
      authLoading,
      refreshProfile,
      signOut,
      toasts,
      pushToast,
      dismissToast,
      lowPowerDevice,
    }),
    [
      locale,
      t,
      setLocale,
      appearance,
      updateAppearance,
      typingSettings,
      updateTypingSettings,
      notificationSettings,
      updateNotificationSettings,
      user,
      profile,
      authLoading,
      refreshProfile,
      signOut,
      toasts,
      pushToast,
      dismissToast,
      lowPowerDevice,
    ]
  );

  const showPattern = appearance.backgroundPattern && !lowPowerDevice;

  return (
    <AppContext.Provider value={value}>
      {showPattern && <div className="typlay-pattern-bg" aria-hidden="true" />}
      <div className="relative z-10 min-h-screen flex flex-col">
        {children}
      </div>
      {toasts.length > 0 && (
        <div
          aria-live="polite"
          className="fixed bottom-4 end-4 z-50 flex flex-col gap-2 max-w-sm w-[calc(100%-2rem)]"
        >
          {toasts.map((toast) => (
            <div
              key={toast.id}
              className="flex items-center justify-between gap-3 rounded-[14px] border border-[var(--border)] bg-[var(--surface)] px-4 py-3 text-sm text-[var(--text)] shadow-[var(--shadow-soft)]"
            >
              <span>{toast.message}</span>
              <div className="flex items-center gap-2 shrink-0">
                {toast.actionLabel && toast.onAction && (
                  <button
                    type="button"
                    onClick={toast.onAction}
                    className="rounded-[8px] bg-[var(--brand-orange)] px-3 py-1 text-xs font-medium text-white hover:bg-[var(--brand-orange-strong)] cursor-pointer"
                  >
                    {toast.actionLabel}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => dismissToast(toast.id)}
                  className="text-xs text-[var(--text-muted)] hover:text-[var(--text)] cursor-pointer"
                  aria-label="Close notification"
                >
                  ✕
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </AppContext.Provider>
  );
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error('useApp must be used inside AppProvider');
  }
  return ctx;
}
