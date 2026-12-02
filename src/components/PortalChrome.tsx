import React, { useEffect, useState } from 'react';
import { AppView } from '../types';

interface PortalChromeProps {
  currentView: AppView;
  onNavigate: (view: AppView) => void;
  darkMode: boolean;
  onToggleDarkMode: () => void;
  headerTitle: string;
  showBackButton?: boolean;
  onBack?: () => void;
  rightBadgeText?: string;
  showOfflineIndicator?: boolean;
  children: React.ReactNode;
}

const DESKTOP_NAV_ITEMS: { view: AppView; label: string; icon: string }[] = [
  { view: 'home', label: 'Ana Sayfa', icon: 'home' },
  { view: 'notes', label: 'Ders Notları', icon: 'menu_book' },
  { view: 'quizzes', label: 'İnteraktif Quizler', icon: 'quiz' },
  { view: 'flashcards', label: 'Flashcard Desteleri', icon: 'style' },
  { view: 'simulation', label: 'Simülasyon & 3D', icon: 'view_in_ar' },
  { view: 'progress', label: 'İlerleme & Yedek', icon: 'analytics' },
  { view: 'add', label: 'HTML Modül Ekle', icon: 'add_circle' },
];

const MOBILE_NAV_ITEMS: { view: AppView; label: string; icon: string }[] = [
  { view: 'home', label: 'Ana Sayfa', icon: 'home' },
  { view: 'notes', label: 'Notlar', icon: 'menu_book' },
  { view: 'quizzes', label: 'Quiz', icon: 'quiz' },
  { view: 'progress', label: 'İlerleme', icon: 'analytics' },
  { view: 'add', label: 'Ekle', icon: 'add_circle' },
];

export const PortalChrome: React.FC<PortalChromeProps> = ({
  currentView,
  onNavigate,
  darkMode,
  onToggleDarkMode,
  headerTitle,
  showBackButton = false,
  onBack,
  rightBadgeText,
  showOfflineIndicator = false,
  children,
}) => {
  const [isOnline, setIsOnline] = useState<boolean>(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  const isMobileNavActive = (itemView: AppView) => {
    if (currentView === itemView) return true;
    if (itemView === 'notes' && currentView === 'flashcards') return false;
    if (itemView === 'home' && currentView === 'simulation') return false;
    return false;
  };

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:shrink-0 lg:flex-col lg:sticky lg:top-0 lg:h-screen bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border-r border-light-surface-container dark:border-dark-surface-container-high p-4 justify-between">
        <div className="flex flex-col gap-6">
          <button
            type="button"
            onClick={() => onNavigate('home')}
            className="flex items-center gap-2.5 px-2 py-1.5 text-left rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary dark:focus-visible:ring-dark-primary"
          >
            <span className="w-9 h-9 rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary flex items-center justify-center shrink-0">
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                auto_stories
              </span>
            </span>
            <span className="font-headline text-[17px] font-bold tracking-tight text-light-on-surface dark:text-dark-on-surface whitespace-nowrap">
              Çalışma Portalı
            </span>
          </button>

          <nav aria-label="Masaüstü gezinme" className="flex flex-col gap-1">
            {DESKTOP_NAV_ITEMS.map((item) => {
              const active = currentView === item.view;
              return (
                <button
                  key={item.view}
                  type="button"
                  onClick={() => onNavigate(item.view)}
                  aria-current={active ? 'page' : undefined}
                  className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-[14px] font-medium transition-colors duration-150 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary dark:focus-visible:ring-dark-primary ${
                    active
                      ? 'bg-light-primary-container dark:bg-dark-primary-container text-light-on-primary-container dark:text-dark-on-primary-container font-semibold'
                      : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-low'
                  }`}
                >
                  <span
                    className={`material-symbols-outlined text-[20px] ${
                      active ? 'material-symbols-filled' : ''
                    }`}
                    aria-hidden="true"
                  >
                    {item.icon}
                  </span>
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="flex flex-col gap-3 pt-4 border-t border-light-surface-container dark:border-dark-surface-container-high">
          <div className="flex items-center justify-between px-2">
            <span className="text-[12px] font-medium text-success dark:text-emerald-300">
              {isOnline ? 'Çevrimdışı Hazır' : 'Çevrimdışı'}
            </span>
            <button
              type="button"
              onClick={onToggleDarkMode}
              aria-label="Tema değiştir"
              className="inline-flex items-center justify-center w-9 h-9 rounded-full bg-light-surface-container-low dark:bg-dark-surface-container-high text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container dark:hover:bg-dark-surface-container-highest transition-colors cursor-pointer"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                {darkMode ? 'light_mode' : 'dark_mode'}
              </span>
            </button>
          </div>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Mobile & Tablet Topbar */}
        <header className="lg:hidden h-14 px-4 bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border-b border-light-surface-container dark:border-dark-surface-container-high flex items-center justify-between sticky top-0 z-30">
          {showBackButton && onBack ? (
            <button
              type="button"
              onClick={onBack}
              className="flex items-center gap-1.5 text-light-on-surface dark:text-dark-on-surface font-semibold text-[14px] min-h-[44px] pr-2 whitespace-nowrap cursor-pointer"
            >
              <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                arrow_back
              </span>
              <span>Ana Sayfa</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onNavigate('home')}
              className="flex items-center gap-2 min-h-[44px] text-left cursor-pointer"
            >
              <span className="w-8 h-8 rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary flex items-center justify-center shrink-0">
                <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                  auto_stories
                </span>
              </span>
              <span className="font-headline text-[16px] font-semibold text-light-on-surface dark:text-dark-on-surface truncate">
                {headerTitle}
              </span>
            </button>
          )}

          <div className="flex items-center gap-2 shrink-0">
            {rightBadgeText ? (
              <span className="font-mono text-[12px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                {rightBadgeText}
              </span>
            ) : (
              showOfflineIndicator && (
                <span className="px-2.5 py-1 rounded-md bg-success-container text-on-success-container text-[11px] font-semibold whitespace-nowrap">
                  {isOnline ? 'Çevrimdışı' : 'Çevrimdışı'}
                </span>
              )
            )}
            <button
              type="button"
              onClick={onToggleDarkMode}
              aria-label="Tema değiştir"
              className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-light-surface-container-low dark:bg-dark-surface-container-high text-light-on-surface-variant dark:text-dark-on-surface-variant cursor-pointer"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                {darkMode ? 'light_mode' : 'dark_mode'}
              </span>
            </button>
          </div>
        </header>

        {/* Desktop Contextual Top Strip when in Module Player */}
        {showBackButton && onBack && (
          <div className="hidden lg:flex items-center justify-between px-8 py-4 border-b border-light-surface-container dark:border-dark-surface-container-high bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest">
            <button
              type="button"
              onClick={onBack}
              className="inline-flex items-center gap-2 text-[14px] font-semibold text-light-on-surface dark:text-dark-on-surface hover:text-light-primary dark:hover:text-dark-primary transition-colors cursor-pointer"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                arrow_back
              </span>
              <span>Ana Sayfaya Dön</span>
            </button>
            {rightBadgeText && (
              <span className="font-mono text-[13px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                {rightBadgeText}
              </span>
            )}
          </div>
        )}

        {/* Main Content */}
        <main className="flex-1 w-full max-w-6xl mx-auto px-4 lg:px-8 py-4 lg:py-8 pb-24 lg:pb-10">
          {children}
        </main>
      </div>

      {/* Fixed 5-Tab Bottom Navigation Bar (Mobile & Tablet) */}
      <nav
        aria-label="Mobil alt gezinme"
        className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border-t border-light-surface-container dark:border-dark-surface-container-high px-1 py-1 grid grid-cols-5"
      >
        {MOBILE_NAV_ITEMS.map((item) => {
          const active = isMobileNavActive(item.view);
          return (
            <button
              key={item.view}
              type="button"
              onClick={() => onNavigate(item.view)}
              aria-current={active ? 'page' : undefined}
              className={`flex flex-col items-center justify-center gap-0.5 py-1.5 min-h-[44px] cursor-pointer transition-colors ${
                active
                  ? 'text-light-primary dark:text-dark-primary'
                  : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
              }`}
            >
              <span
                className={`material-symbols-outlined text-[20px] ${
                  active ? 'material-symbols-filled' : ''
                }`}
                aria-hidden="true"
              >
                {item.icon}
              </span>
              <span className="text-[11px] font-semibold tracking-tight whitespace-nowrap">
                {item.label}
              </span>
            </button>
          );
        })}
      </nav>
    </div>
  );
};
