import React, { useState } from 'react';
import { Globe, HeartHandshake, Menu, UserPlus, X } from 'lucide-react';
import type { AppLanguage, UserRole } from '../types/domain';
import { LANGUAGE_OPTIONS, t } from '../utils/i18n';
import { BrandLogo } from './BrandLogo';

export type AppSection = 'browse' | 'legal' | 'workspace' | 'delegation' | 'faq' | 'support';

interface TopNavProps {
  activeSection: AppSection;
  onNavigate: (section: AppSection) => void;
  isAuthenticated: boolean;
  authUserEmail: string | null;
  authDisplayName: string | null;
  activeRole: UserRole;
  language: AppLanguage;
  onChangeLanguage: (lang: AppLanguage) => void;
  onOpenRegister: (mode?: 'register' | 'signin') => void;
  onSignOut: () => void;
}

export const TopNav: React.FC<TopNavProps> = ({
  activeSection,
  onNavigate,
  isAuthenticated,
  authUserEmail,
  authDisplayName,
  language,
  onChangeLanguage,
  onOpenRegister,
  onSignOut,
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Workspace is hidden in navigation when user is not logged in
  const navItems: { id: AppSection; label: string }[] = [
    { id: 'browse', label: t(language, 'navBrowse') },
    { id: 'legal', label: t(language, 'navLegal') },
    ...(isAuthenticated ? [{ id: 'workspace' as AppSection, label: t(language, 'navWorkspace') }] : []),
    { id: 'delegation', label: t(language, 'navTeam') },
    { id: 'faq', label: t(language, 'navFaq') },
    { id: 'support', label: t(language, 'navSupport') },
  ];

  const handleNavClick = (id: AppSection) => {
    onNavigate(id);
    setMobileMenuOpen(false);
  };

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
        {/* Zone 1: Icon-Only Brand Logo */}
        <button
          type="button"
          onClick={() => handleNavClick('browse')}
          aria-label="NivasDirect Home"
          title="NivasDirect"
          className="inline-flex items-center justify-center rounded-lg p-0.5 transition-opacity hover:opacity-90 shrink-0 cursor-pointer"
        >
          <BrandLogo className="h-9 w-9" />
        </button>

        {/* Zone 2: Single-line Navigation Links */}
        <nav aria-label="Primary Navigation" className="hidden lg:flex items-center gap-5">
          {navItems.map((item) => {
            const isActive = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                data-testid={`nav-${item.id}`}
                onClick={() => handleNavClick(item.id)}
                className={`relative py-1 text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  isActive
                    ? 'text-blue-900 font-semibold'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {item.id === 'support' ? (
                  <span className="inline-flex items-center gap-1">
                    <HeartHandshake className="h-3.5 w-3.5 text-blue-900" aria-hidden="true" />
                    {item.label}
                  </span>
                ) : (
                  item.label
                )}
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 -bottom-[21px] h-0.5 bg-blue-900"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Improved Translate Selector + Register + Sign In / Sign Out */}
        <div className="flex items-center gap-2 shrink-0">
          <div className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-slate-50 px-2.5 py-1.5 focus-within:border-blue-900 focus-within:ring-1 focus-within:ring-blue-900">
            <Globe className="h-3.5 w-3.5 shrink-0 text-blue-900" aria-hidden="true" />
            <label htmlFor="header-language-select" className="sr-only">
              {t(language, 'translateLabel')}
            </label>
            <select
              id="header-language-select"
              data-testid="translate-select"
              aria-label="Translate application language"
              value={language}
              onChange={(e) => onChangeLanguage(e.target.value as AppLanguage)}
              className="bg-transparent text-xs font-semibold text-slate-900 focus:outline-none cursor-pointer"
            >
              {LANGUAGE_OPTIONS.map((opt) => (
                <option key={opt.code} value={opt.code}>
                  {opt.nativeLabel}
                </option>
              ))}
            </select>
          </div>

          {!isAuthenticated && (
            <button
              type="button"
              data-testid="header-register-btn"
              onClick={() => onOpenRegister('register')}
              className="hidden sm:inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-900 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <UserPlus className="h-3.5 w-3.5 text-blue-900" aria-hidden="true" />
              {t(language, 'registerBtn')}
            </button>
          )}

          {isAuthenticated && authUserEmail ? (
            <button
              type="button"
              data-testid="header-signout-btn"
              onClick={onSignOut}
              title={`Signed in as ${authUserEmail}`}
              className="hidden sm:inline-flex items-center rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-900 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0 cursor-pointer max-w-[175px] truncate"
            >
              Sign Out ({authDisplayName || 'Account'})
            </button>
          ) : (
            <button
              type="button"
              data-testid="header-signin-btn"
              onClick={() => onOpenRegister('signin')}
              className="inline-flex items-center rounded-lg bg-blue-900 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-blue-800 whitespace-nowrap shrink-0 cursor-pointer"
            >
              {t(language, 'signInBtn')}
            </button>
          )}

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileMenuOpen}
            className="inline-flex items-center justify-center rounded-lg border border-slate-200 p-2 text-slate-700 hover:bg-slate-50 lg:hidden cursor-pointer"
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="border-t border-slate-200 bg-white px-4 py-3 lg:hidden">
          <nav aria-label="Mobile Navigation" className="flex flex-col gap-1">
            {navItems.map((item) => {
              const isActive = activeSection === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNavClick(item.id)}
                  className={`rounded-lg px-3 py-2.5 text-left text-sm font-medium ${
                    isActive
                      ? 'bg-slate-100 font-semibold text-blue-900'
                      : 'text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
            {!isAuthenticated ? (
              <div className="mt-2 grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    onOpenRegister('register');
                  }}
                  className="rounded-lg border border-slate-300 px-3 py-2.5 text-center text-xs font-semibold text-slate-900"
                >
                  {t(language, 'registerBtn')}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    onOpenRegister('signin');
                  }}
                  className="rounded-lg bg-blue-900 px-3 py-2.5 text-center text-xs font-semibold text-white"
                >
                  {t(language, 'signInBtn')}
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => {
                  onSignOut();
                  setMobileMenuOpen(false);
                }}
                className="mt-1 rounded-lg border border-slate-200 px-3 py-2.5 text-left text-xs font-semibold text-slate-800"
              >
                Sign Out ({authDisplayName || authUserEmail})
              </button>
            )}
          </nav>
        </div>
      )}
    </header>
  );
};
