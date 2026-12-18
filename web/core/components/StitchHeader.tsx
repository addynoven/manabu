'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Bell, ChevronDown, LogIn, LogOut, Menu, Search, Settings, Volume2, X } from 'lucide-react';
import { useAuth } from '@/features/auth/hooks/useAuth';
import { AuthModal } from '@/features/auth/components/AuthModal';

interface StitchHeaderProps {
  onSearchClick?: () => void;
}

interface NavLink {
  href: string;
  label: string;
  kana: string;
  badge?: string;
}

const NAV_LINKS: NavLink[] = [
  { href: '/', label: 'Dojo', kana: '道場' },
  { href: '/kana', label: 'Kana', kana: '仮名' },
  { href: '/kanji', label: 'Kanji', kana: '漢字' },
  { href: '/vocab', label: 'Vocab', kana: '語彙' },
  { href: '/academy', label: 'Academy', kana: '文法' },
  { href: '/review', label: 'Review', kana: '復習', badge: '38' },
  { href: '/conjugator', label: 'Conjugator', kana: '活用' },
  { href: '/arcade', label: 'Arcade', kana: '遊び' },
  { href: '/friends', label: 'Community', kana: '仲間' },
];

const iconButton =
  'press inline-flex h-9 w-9 items-center justify-center rounded-md text-text-secondary hover:bg-surface-muted hover:text-text-primary';

export function StitchHeader({ onSearchClick }: StitchHeaderProps) {
  const pathname = usePathname();
  const { user, profile, signOut } = useAuth();
  const [isAuthOpen, setIsAuthOpen] = React.useState(false);
  const [isMenuOpen, setIsMenuOpen] = React.useState(false);
  const [isUserMenuOpen, setIsUserMenuOpen] = React.useState(false);
  const userMenuRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    setIsMenuOpen(false);
  }, [pathname]);

  React.useEffect(() => {
    if (!isUserMenuOpen) return;
    const closeOnOutsideClick = (event: MouseEvent) => {
      if (!userMenuRef.current?.contains(event.target as Node)) setIsUserMenuOpen(false);
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setIsUserMenuOpen(false);
    };
    document.addEventListener('mousedown', closeOnOutsideClick);
    document.addEventListener('keydown', closeOnEscape);
    return () => {
      document.removeEventListener('mousedown', closeOnOutsideClick);
      document.removeEventListener('keydown', closeOnEscape);
    };
  }, [isUserMenuOpen]);

  const learnerName = profile?.displayName || user?.displayName || user?.email?.split('@')[0] || 'Learner';
  const learnerInitial = learnerName.charAt(0).toUpperCase();

  return (
    <>
      <header className="sticky top-0 z-50 w-full border-b border-border-hairline bg-background-deep/85 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-[1400px] items-center justify-between gap-4 px-4 sm:px-6">
          <div className="flex min-w-0 items-center gap-8">
            <Link href="/" className="group flex items-center gap-3 text-inherit no-underline" aria-label="Manabu home">
              <span className="font-display flex h-9 w-9 items-center justify-center rounded-md bg-primary-container text-lg font-bold text-on-primary-container shadow-soft">
                学
              </span>
              <span className="font-display text-xl font-semibold tracking-tight text-text-primary">Manabu</span>
            </Link>

            <nav aria-label="Primary" className="hidden items-center gap-0.5 xl:flex">
              {NAV_LINKS.map((item) => {
                const isActive = pathname === item.href;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    aria-current={isActive ? 'page' : undefined}
                    className={`press relative flex items-center gap-1.5 rounded-md px-3 py-2 text-sm font-medium ${
                      isActive ? 'text-text-primary' : 'text-text-secondary hover:text-text-primary'
                    }`}
                  >
                    <span>{item.label}</span>
                    {item.badge && (
                      <span className="rounded-full bg-primary-container px-1.5 text-[10px] font-semibold leading-4 text-on-primary-container">
                        {item.badge}
                      </span>
                    )}
                    {isActive && (
                      <span className="absolute inset-x-3 -bottom-[13px] h-0.5 rounded-full bg-primary-container" />
                    )}
                  </Link>
                );
              })}
            </nav>
          </div>

          <div className="flex items-center gap-1">
            <button
              onClick={onSearchClick}
              type="button"
              aria-label="Quick search"
              className="press hidden h-9 items-center gap-2 rounded-md border border-border-hairline bg-surface-base px-3 text-sm text-text-muted hover:border-border-strong hover:text-text-secondary md:flex"
            >
              <Search size={15} aria-hidden="true" />
              <span>Search</span>
              <kbd className="ml-3 rounded border border-border-hairline px-1.5 font-mono text-[10px] text-text-muted">Ctrl K</kbd>
            </button>
            <button type="button" aria-label="Quick search" onClick={onSearchClick} className={`${iconButton} md:max-lg:hidden lg:hidden`}>
              <Search size={18} aria-hidden="true" />
            </button>
            <button type="button" aria-label="Audio enabled" className={`${iconButton} max-sm:hidden`}>
              <Volume2 size={18} aria-hidden="true" />
            </button>
            <button type="button" aria-label="Notifications" className={`${iconButton} relative max-sm:hidden`}>
              <Bell size={18} aria-hidden="true" />
              <span className="absolute right-2 top-2 h-1.5 w-1.5 rounded-full bg-primary-container" />
            </button>
            <Link href="/settings" aria-label="Settings" className={`${iconButton} max-sm:hidden`}>
              <Settings size={18} aria-hidden="true" />
            </Link>

            <span className="mx-2 hidden h-5 w-px bg-border-hairline sm:block" />

            {user ? (
              <div ref={userMenuRef} className="relative">
                <button
                  type="button"
                  aria-haspopup="menu"
                  aria-expanded={isUserMenuOpen}
                  onClick={() => setIsUserMenuOpen((open) => !open)}
                  className="press flex items-center gap-2 rounded-full border border-border-hairline bg-surface-base py-1 pl-1 pr-2.5 hover:border-border-strong"
                >
                  <span className="font-display flex h-7 w-7 items-center justify-center rounded-full bg-surface-elevated text-sm font-semibold text-accent-gold">
                    {learnerInitial}
                  </span>
                  <span className="hidden max-w-[120px] truncate text-sm font-medium text-text-primary sm:block">{learnerName}</span>
                  <ChevronDown size={14} aria-hidden="true" className="text-text-muted" />
                </button>
                {isUserMenuOpen && (
                  <div
                    role="menu"
                    className="absolute right-0 top-full mt-2 w-56 animate-fade rounded-lg border border-border-hairline bg-surface-base p-1.5 shadow-lift"
                  >
                    <div className="px-3 py-2">
                      <p className="truncate text-sm font-medium text-text-primary">{learnerName}</p>
                      <p className="text-xs text-text-muted">Level {profile?.level ?? 1}</p>
                    </div>
                    <div className="my-1 h-px bg-border-hairline" />
                    <Link
                      role="menuitem"
                      href="/settings"
                      className="flex items-center gap-2 rounded-md px-3 py-2 text-sm text-text-soft hover:bg-surface-muted"
                    >
                      <Settings size={15} aria-hidden="true" /> Settings
                    </Link>
                    <button
                      role="menuitem"
                      type="button"
                      onClick={() => signOut()}
                      className="flex w-full items-center gap-2 rounded-md px-3 py-2 text-left text-sm text-text-soft hover:bg-surface-muted"
                    >
                      <LogOut size={15} aria-hidden="true" /> Sign out
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <button
                onClick={() => setIsAuthOpen(true)}
                className="press flex h-9 shrink-0 items-center gap-2 whitespace-nowrap rounded-md bg-primary-container px-4 text-sm font-medium text-on-primary-container hover:bg-primary-hover"
              >
                <LogIn size={15} aria-hidden="true" />
                <span>Sign in</span>
              </button>
            )}

            <button
              type="button"
              aria-label={isMenuOpen ? 'Close menu' : 'Open menu'}
              aria-expanded={isMenuOpen}
              aria-controls="mobile-nav"
              onClick={() => setIsMenuOpen((open) => !open)}
              className={`${iconButton} ml-1 max-xl:inline-flex xl:hidden`}
            >
              {isMenuOpen ? <X size={20} aria-hidden="true" /> : <Menu size={20} aria-hidden="true" />}
            </button>
          </div>
        </div>

        {isMenuOpen && (
          <nav
            id="mobile-nav"
            aria-label="Primary"
            className="animate-fade border-t border-border-hairline bg-background-deep xl:hidden"
          >
            <ul className="mx-auto grid max-w-[1400px] grid-cols-2 gap-1 p-3 sm:grid-cols-3">
              {NAV_LINKS.map((item) => {
                const isActive = pathname === item.href;
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      aria-current={isActive ? 'page' : undefined}
                      className={`press flex items-center justify-between rounded-md px-4 py-3 text-sm font-medium ${
                        isActive
                          ? 'bg-surface-muted text-text-primary'
                          : 'text-text-secondary hover:bg-surface-base hover:text-text-primary'
                      }`}
                    >
                      <span>{item.label}</span>
                      <span className="font-display text-xs text-text-faint">{item.kana}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>
        )}
      </header>

      <AuthModal isOpen={isAuthOpen} onClose={() => setIsAuthOpen(false)} />
    </>
  );
}
