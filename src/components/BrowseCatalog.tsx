import React, { useEffect, useMemo, useState } from 'react';
import {
  Building2,
  Calculator,
  ChevronLeft,
  ChevronRight,
  Flag,
  HeartHandshake,
  Layers,
  Lock,
  MapPin,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { HERO_SLIDES, PROPERTY_DEFINITIONS } from '../data/seedData';
import type {
  AdvertiserAd,
  AppLanguage,
  AssistantSuggestedFilters,
  Listing,
  ListingFilters,
} from '../types/domain';
import { t } from '../utils/i18n';
import { filterListings, formatInr } from '../utils/platformLogic';
import { PWAInstallButton } from './PWAInstallButton';
import { SponsoredAdSlot } from './SponsoredAdSlot';

interface BrowseCatalogProps {
  language: AppLanguage;
  listings: Listing[];
  isAuthenticated: boolean;
  ads?: AdvertiserAd[];
  externalFilters?: AssistantSuggestedFilters | null;
  onSelectListing: (listing: Listing, initialTab?: 'delegate' | 'message' | 'report') => void;
  onOpenPostModal: () => void;
  onOpenLegalHub: () => void;
  onOpenStampDuty: () => void;
  onOpenSupport: () => void;
  onOpenBusinessContact?: () => void;
  onOpenRegister: (mode?: 'register' | 'signin') => void;
}

const CITIES = ['All', 'Mumbai', 'Bengaluru', 'Pune', 'Delhi NCR', 'Hyderabad', 'Chennai'];
const PREMISES_TYPES = [
  'All',
  'Apartment',
  'Paying Guest (PG)',
  'Shared Co-Living',
  'Independent House',
  'Commercial Studio',
  'Commercial Office',
  'Retail Shop / Showroom',
  'Warehouse / Godown',
  'Coworking / Managed Desk',
  'Service Apartment',
  'Farmhouse / Agricultural',
];
const NATURE_CATEGORIES = ['All', 'Residential', 'Shared / PG', 'Commercial', 'Landed / Estate'];
const BHK_OPTIONS = [
  'All',
  '1 RK / Studio',
  '1 BHK',
  '2 BHK',
  '3 BHK',
  'Single PG',
  'Private Room',
  'Office Floor',
  'Retail Shop',
  'Warehouse Bay',
  '12-Seat Cabin',
];
const FURNISHING_OPTIONS = ['All', 'Furnished', 'Semi-Furnished', 'Unfurnished'];
const AGREEMENT_MODES = [
  'All',
  'Leave & License',
  'Registered Lease',
  'PG Occupancy License',
  'Service Occupancy',
];
const TENANT_PREFS = ['All', 'Any', 'Family', 'Working Professionals', 'Students'];

const DEFAULT_FILTERS: ListingFilters = {
  searchQuery: '',
  city: 'All',
  premisesType: 'All',
  natureCategory: 'All',
  furnishing: 'All',
  tenantPreference: 'All',
  bedroomsBhk: 'All',
  agreementMode: 'All',
  minAreaSqFt: 0,
  maxRentInr: 0,
  maxDepositInr: 0,
  nriOnly: false,
  verifiedOnly: false,
  availableNowOnly: false,
  sortBy: 'newest',
};

const ToggleSwitchRow: React.FC<{
  id: string;
  label: string;
  hint: string;
  checked: boolean;
  onChange: (next: boolean) => void;
}> = ({ id, label, hint, checked, onChange }) => (
  <div className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 bg-[#FAFBFC] px-3.5 py-2.5">
    <div>
      <label htmlFor={id} className="block text-xs font-semibold text-slate-900 cursor-pointer">
        {label}
      </label>
      <p className="text-[11px] text-slate-500">{hint}</p>
    </div>
    <button
      id={id}
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors cursor-pointer ${
        checked ? 'bg-blue-900' : 'bg-slate-300'
      }`}
    >
      <span
        className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform ${
          checked ? 'translate-x-6' : 'translate-x-1'
        }`}
      />
    </button>
  </div>
);

export const BrowseCatalog: React.FC<BrowseCatalogProps> = ({
  language,
  listings,
  isAuthenticated,
  ads = [],
  externalFilters,
  onSelectListing,
  onOpenPostModal,
  onOpenLegalHub,
  onOpenStampDuty,
  onOpenSupport,
  onOpenBusinessContact,
  onOpenRegister,
}) => {
  const [filters, setFilters] = useState<ListingFilters>(DEFAULT_FILTERS);
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});
  const [showDefinitionsModal, setShowDefinitionsModal] = useState(false);
  const [showFilterModal, setShowFilterModal] = useState(false);

  // Hero Slideshow state
  const [activeSlideIndex, setActiveSlideIndex] = useState(0);
  const [slideshowPaused, setSlideshowPaused] = useState(false);

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (slideshowPaused || prefersReduced || HERO_SLIDES.length <= 1) return;

    const timer = window.setInterval(() => {
      setActiveSlideIndex((prev) => (prev + 1) % HERO_SLIDES.length);
    }, 5500);
    return () => window.clearInterval(timer);
  }, [slideshowPaused]);

  useEffect(() => {
    if (!externalFilters) return;
    setFilters((prev) => ({
      ...prev,
      searchQuery: externalFilters.searchQuery ?? prev.searchQuery,
      city: externalFilters.city ?? prev.city,
      premisesType: externalFilters.premisesType ?? prev.premisesType,
      natureCategory: externalFilters.natureCategory ?? prev.natureCategory,
      maxRentInr: externalFilters.maxRentInr ?? prev.maxRentInr,
      maxDepositInr: externalFilters.maxDepositInr ?? prev.maxDepositInr,
      nriOnly: externalFilters.nriOnly ?? prev.nriOnly,
      verifiedOnly: externalFilters.verifiedOnly ?? prev.verifiedOnly,
    }));
  }, [externalFilters]);

  const filtered = filterListings(listings, filters);

  const activeFilterCount = useMemo(() => {
    let count = 0;
    if (filters.city !== 'All') count += 1;
    if (filters.premisesType !== 'All') count += 1;
    if (filters.natureCategory !== 'All') count += 1;
    if (filters.furnishing !== 'All') count += 1;
    if (filters.tenantPreference !== 'All') count += 1;
    if (filters.bedroomsBhk !== 'All') count += 1;
    if (filters.agreementMode !== 'All') count += 1;
    if (filters.minAreaSqFt > 0) count += 1;
    if (filters.maxRentInr > 0) count += 1;
    if (filters.maxDepositInr > 0) count += 1;
    if (filters.nriOnly) count += 1;
    if (filters.verifiedOnly) count += 1;
    if (filters.availableNowOnly) count += 1;
    return count;
  }, [filters]);

  const resetFilters = () => {
    setFilters(DEFAULT_FILTERS);
  };

  const currentSlide = HERO_SLIDES[activeSlideIndex] || HERO_SLIDES[0];

  return (
    <div>
      {/* Hero Split Section with Interactive Multi-Property Slideshow */}
      <section className="border-b border-slate-200 bg-white">
        <div className="mx-auto grid max-w-7xl grid-cols-1 items-stretch gap-8 px-4 py-10 sm:px-6 lg:grid-cols-12 lg:gap-12 lg:px-8 lg:py-14">
          <div className="flex flex-col justify-between lg:col-span-6">
            <div>
              {/* Explicit Site Title above Hero Header (Header uses Icon-Only Logo) */}
              <div className="mb-2 flex flex-wrap items-center gap-2">
                <span
                  data-testid="hero-site-title"
                  className="font-display text-2xl font-extrabold tracking-tight text-slate-900"
                >
                  {t(language, 'siteTitle')}
                </span>
                <span aria-hidden="true" className="hidden text-slate-300 sm:inline">|</span>
                <p className="text-xs font-semibold tracking-wide text-blue-900">
                  {t(language, 'heroEyebrow')}
                </p>
              </div>

              <h1
                style={{ fontSize: 'clamp(2.05rem, 3.5vw, 3.05rem)', textWrap: 'balance' }}
                className="mt-2 font-display font-bold leading-[1.12] tracking-tight text-slate-900"
              >
                {t(language, 'heroTitle')}
              </h1>
              <p className="mt-4 max-w-xl text-base leading-relaxed text-slate-600">
                {t(language, 'heroSubtitle')}
              </p>

              <div className="mt-7 flex flex-wrap items-center gap-3">
                <a
                  href="#browse-listings"
                  className="inline-flex items-center justify-center rounded-lg bg-blue-900 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-blue-800 whitespace-nowrap shrink-0"
                >
                  {t(language, 'heroCtaBrowse')}
                </a>
                <button
                  type="button"
                  onClick={onOpenPostModal}
                  className="inline-flex items-center justify-center rounded-lg border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-slate-900 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {t(language, 'heroCtaPost')}
                </button>
                <PWAInstallButton />
              </div>

              {/* Quick Statutory & Support Links */}
              <div className="mt-4 flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={onOpenStampDuty}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-800 hover:border-blue-900 hover:text-blue-900 cursor-pointer"
                >
                  <Calculator className="h-3.5 w-3.5 text-blue-900" aria-hidden="true" />
                  Dec 2026 Stamp Duty Calculator
                </button>
                <button
                  type="button"
                  onClick={onOpenSupport}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-blue-200 bg-blue-50 px-3 py-2 text-xs font-semibold text-blue-900 hover:bg-blue-100 cursor-pointer"
                >
                  <HeartHandshake className="h-3.5 w-3.5" aria-hidden="true" />
                  Support (razorpay.me/@zsar)
                </button>
                {onOpenBusinessContact && (
                  <button
                    type="button"
                    onClick={onOpenBusinessContact}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:border-slate-400 hover:text-slate-900 cursor-pointer"
                  >
                    Business &amp; Sponsors
                  </button>
                )}
              </div>
            </div>

            <div className="mt-7 flex flex-wrap items-center gap-x-2 gap-y-1 border-t border-slate-200 pt-5 text-xs text-slate-600">
              <span>Zero brokers · Anti-pooling verified · DPDP 2023 &amp; FEMA ready</span>
              <span aria-hidden="true" className="hidden sm:inline">·</span>
              <button
                type="button"
                onClick={onOpenLegalHub}
                className="font-semibold text-blue-900 underline-offset-4 hover:underline cursor-pointer"
              >
                Indian Laws, Terms, Privacy &amp; Retention
              </button>
            </div>
          </div>

          {/* Interactive Hero Property Slideshow */}
          <div
            className="lg:col-span-6"
            onMouseEnter={() => setSlideshowPaused(true)}
            onMouseLeave={() => setSlideshowPaused(false)}
          >
            <div
              data-testid="hero-slideshow"
              className="relative h-72 w-full overflow-hidden rounded-xl border border-slate-200 bg-slate-100 sm:h-96 lg:h-full lg:min-h-[395px]"
            >
              {!failedImages[currentSlide.id] ? (
                <img
                  key={currentSlide.id}
                  src={currentSlide.imageUrl}
                  alt={currentSlide.title}
                  referrerPolicy="no-referrer"
                  onError={() =>
                    setFailedImages((prev) => ({ ...prev, [currentSlide.id]: true }))
                  }
                  className="h-full w-full object-cover transition-opacity duration-500"
                />
              ) : (
                <div className="flex h-full w-full flex-col items-center justify-center bg-slate-100 p-6 text-center">
                  <Building2 className="h-10 w-10 text-slate-400" />
                  <p className="mt-2 text-sm font-semibold text-slate-700">
                    {currentSlide.city}
                  </p>
                </div>
              )}

              {/* Prev / Next Controls */}
              <div className="absolute inset-x-3 top-1/2 flex -translate-y-1/2 items-center justify-between pointer-events-none">
                <button
                  type="button"
                  onClick={() =>
                    setActiveSlideIndex(
                      (prev) => (prev - 1 + HERO_SLIDES.length) % HERO_SLIDES.length
                    )
                  }
                  aria-label="Previous featured property slide"
                  data-testid="hero-slide-prev"
                  className="pointer-events-auto flex h-9 w-9 items-center justify-center rounded-full bg-slate-950/65 text-white backdrop-blur-sm transition-colors hover:bg-slate-950/90 cursor-pointer"
                >
                  <ChevronLeft className="h-5 w-5" />
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setActiveSlideIndex((prev) => (prev + 1) % HERO_SLIDES.length)
                  }
                  aria-label="Next featured property slide"
                  data-testid="hero-slide-next"
                  className="pointer-events-auto flex h-9 w-9 items-center justify-center rounded-full bg-slate-950/65 text-white backdrop-blur-sm transition-colors hover:bg-slate-950/90 cursor-pointer"
                >
                  <ChevronRight className="h-5 w-5" />
                </button>
              </div>

              {/* Top Slide Counter */}
              <div className="absolute right-3 top-3 rounded-md bg-slate-950/70 px-2.5 py-1 font-mono text-[11px] font-semibold text-white backdrop-blur-sm">
                {activeSlideIndex + 1} / {HERO_SLIDES.length} · {currentSlide.propertyCode}
              </div>

              {/* Bottom Caption Scrim + Slide Dots */}
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-950/90 via-slate-950/55 to-transparent p-5 text-white">
                <p className="text-xs font-medium text-amber-300">
                  {currentSlide.tag} · {currentSlide.city}
                </p>
                <p data-testid="hero-slide-title" className="mt-0.5 font-display text-base font-bold leading-snug">
                  {currentSlide.title}
                </p>
                <p className="mt-1 text-xs text-slate-200">{currentSlide.subtitle}</p>

                <div className="mt-3 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-1.5" role="tablist" aria-label="Featured property slides">
                    {HERO_SLIDES.map((s, idx) => (
                      <button
                        key={s.id}
                        type="button"
                        role="tab"
                        aria-selected={idx === activeSlideIndex}
                        aria-label={`Slide ${idx + 1}: ${s.title}`}
                        onClick={() => setActiveSlideIndex(idx)}
                        className={`h-2 rounded-full transition-all cursor-pointer ${
                          idx === activeSlideIndex ? 'w-6 bg-white' : 'w-2 bg-white/45 hover:bg-white/75'
                        }`}
                      />
                    ))}
                  </div>
                  {currentSlide.natureFilter && (
                    <button
                      type="button"
                      onClick={() => {
                        setFilters((prev) => ({
                          ...prev,
                          natureCategory: currentSlide.natureFilter || 'All',
                        }));
                        document.getElementById('browse-listings')?.scrollIntoView({ behavior: 'smooth' });
                      }}
                      className="text-[11px] font-semibold text-white underline underline-offset-4 hover:text-amber-300 cursor-pointer"
                    >
                      Explore {currentSlide.natureFilter} →
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Pre-Login Secured Workspace Gate Notice */}
      {!isAuthenticated && (
        <section
          data-testid="prelogin-workspace-gate-banner"
          className="border-b border-amber-200 bg-amber-50/70"
        >
          <div className="mx-auto flex max-w-7xl flex-col justify-between gap-3 px-4 py-3.5 sm:flex-row sm:items-center sm:px-6 lg:px-8">
            <div className="flex items-start gap-2.5 text-xs text-slate-800">
              <Lock className="mt-0.5 h-4 w-4 shrink-0 text-amber-800" aria-hidden="true" />
              <div>
                <strong className="text-slate-900">{t(language, 'workspaceLockedTitle')}:</strong>{' '}
                <span>{t(language, 'workspaceLockedBody')}</span>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => onOpenRegister('register')}
                className="rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800 whitespace-nowrap cursor-pointer"
              >
                Register First
              </button>
              <button
                type="button"
                onClick={() => onOpenRegister('signin')}
                className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-900 hover:bg-slate-50 whitespace-nowrap cursor-pointer"
              >
                Sign In
              </button>
            </div>
          </div>
        </section>
      )}

      {/* Clean Compact Bar for Property Types, Definitions & Legal Nature (Opens Clean Modal) */}
      <section className="border-b border-slate-200 bg-[#FAFBFC]">
        <div className="mx-auto flex max-w-7xl flex-col justify-between gap-3 px-4 py-4 sm:flex-row sm:items-center sm:px-6 lg:px-8">
          <div>
            <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-900">
              <Layers className="h-3.5 w-3.5" aria-hidden="true" />
              11 Legal Property Formats · Residential, PG, Commercial Offices, Retail &amp; Warehouses
            </p>
            <p className="mt-0.5 text-xs text-slate-600">
              Inspect formal definitions, Section 52 / TPA Sec. 105 possession nature, and filter directly by instrument type.
            </p>
          </div>
          <button
            type="button"
            data-testid="open-definitions-modal"
            onClick={() => setShowDefinitionsModal(true)}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-900 hover:border-blue-900 hover:text-blue-900 whitespace-nowrap shrink-0 self-start sm:self-auto cursor-pointer"
          >
            <Layers className="h-3.5 w-3.5 text-blue-900" aria-hidden="true" />
            View Property Definitions ({PROPERTY_DEFINITIONS.length})
          </button>
        </div>
      </section>

      {/* Clean Browse Toolbar + Filter Modal Trigger */}
      <section id="browse-listings" className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 space-y-6">
        <SponsoredAdSlot
          placement="browse_banner"
          ads={ads}
          onOpenBusinessContact={onOpenBusinessContact}
        />

        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <h2 className="font-display text-2xl font-bold tracking-tight text-slate-900">
              {t(language, 'browseHeading')}
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Showing{' '}
              <span className="font-mono font-semibold tabular-nums text-slate-900">
                {filtered.length}
              </span>{' '}
              active direct residential, PG &amp; commercial properties with verified CTS/Survey schedules.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative w-full sm:w-64">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
              <input
                type="text"
                aria-label="Search properties by title, locality, code, or CTS number"
                value={filters.searchQuery}
                onChange={(e) => setFilters((prev) => ({ ...prev, searchQuery: e.target.value }))}
                placeholder="Search Worli, BKC, Warehouse..."
                className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-900 focus:outline-none"
              />
            </div>

            <button
              type="button"
              data-testid="open-filters-modal"
              aria-expanded={showFilterModal}
              onClick={() => setShowFilterModal(true)}
              className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Filters &amp; Sliders</span>
              {activeFilterCount > 0 && (
                <span className="rounded-full bg-amber-400 px-1.5 py-0.5 font-mono text-[10px] font-bold text-slate-900">
                  {activeFilterCount}
                </span>
              )}
            </button>

            <select
              aria-label="Sort properties"
              value={filters.sortBy}
              onChange={(e) =>
                setFilters((prev) => ({
                  ...prev,
                  sortBy: e.target.value as ListingFilters['sortBy'],
                }))
              }
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-900"
            >
              <option value="newest">Sort: Newest</option>
              <option value="rent_asc">Rent: Low to High</option>
              <option value="rent_desc">Rent: High to Low</option>
              <option value="area_desc">Largest Area</option>
            </select>

            {(activeFilterCount > 0 || filters.searchQuery) && (
              <button
                type="button"
                onClick={resetFilters}
                className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-600 hover:bg-slate-50 whitespace-nowrap shrink-0 cursor-pointer"
              >
                Reset
              </button>
            )}
          </div>
        </div>

        {/* Active Filter Summary Strip (only visible when filters applied) */}
        {activeFilterCount > 0 && (
          <div className="flex flex-wrap items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-xs">
            <span className="font-semibold text-slate-500">Active Filters:</span>
            {filters.city !== 'All' && (
              <button
                type="button"
                onClick={() => setFilters((p) => ({ ...p, city: 'All' }))}
                className="inline-flex items-center gap-1 rounded-md bg-blue-50 px-2 py-1 font-medium text-blue-900 hover:bg-blue-100 cursor-pointer"
              >
                City: {filters.city} <X className="h-3 w-3" />
              </button>
            )}
            {filters.natureCategory !== 'All' && (
              <button
                type="button"
                onClick={() => setFilters((p) => ({ ...p, natureCategory: 'All' }))}
                className="inline-flex items-center gap-1 rounded-md bg-blue-50 px-2 py-1 font-medium text-blue-900 hover:bg-blue-100 cursor-pointer"
              >
                Nature: {filters.natureCategory} <X className="h-3 w-3" />
              </button>
            )}
            {filters.premisesType !== 'All' && (
              <button
                type="button"
                onClick={() => setFilters((p) => ({ ...p, premisesType: 'All' }))}
                className="inline-flex items-center gap-1 rounded-md bg-blue-50 px-2 py-1 font-medium text-blue-900 hover:bg-blue-100 cursor-pointer"
              >
                Type: {filters.premisesType} <X className="h-3 w-3" />
              </button>
            )}
            {filters.minAreaSqFt > 0 && (
              <button
                type="button"
                onClick={() => setFilters((p) => ({ ...p, minAreaSqFt: 0 }))}
                className="inline-flex items-center gap-1 rounded-md bg-blue-50 px-2 py-1 font-medium text-blue-900 hover:bg-blue-100 cursor-pointer"
              >
                Min Area: {filters.minAreaSqFt}+ sq.ft <X className="h-3 w-3" />
              </button>
            )}
            {filters.maxRentInr > 0 && (
              <button
                type="button"
                onClick={() => setFilters((p) => ({ ...p, maxRentInr: 0 }))}
                className="inline-flex items-center gap-1 rounded-md bg-blue-50 px-2 py-1 font-medium text-blue-900 hover:bg-blue-100 cursor-pointer"
              >
                Max Rent: {formatInr(filters.maxRentInr)} <X className="h-3 w-3" />
              </button>
            )}
            {filters.maxDepositInr > 0 && (
              <button
                type="button"
                onClick={() => setFilters((p) => ({ ...p, maxDepositInr: 0 }))}
                className="inline-flex items-center gap-1 rounded-md bg-blue-50 px-2 py-1 font-medium text-blue-900 hover:bg-blue-100 cursor-pointer"
              >
                Max Deposit: {formatInr(filters.maxDepositInr)} <X className="h-3 w-3" />
              </button>
            )}
            {filters.nriOnly && (
              <button
                type="button"
                onClick={() => setFilters((p) => ({ ...p, nriOnly: false }))}
                className="inline-flex items-center gap-1 rounded-md bg-blue-50 px-2 py-1 font-medium text-blue-900 hover:bg-blue-100 cursor-pointer"
              >
                NRI Owners Only <X className="h-3 w-3" />
              </button>
            )}
            {filters.verifiedOnly && (
              <button
                type="button"
                onClick={() => setFilters((p) => ({ ...p, verifiedOnly: false }))}
                className="inline-flex items-center gap-1 rounded-md bg-blue-50 px-2 py-1 font-medium text-blue-900 hover:bg-blue-100 cursor-pointer"
              >
                Verified Owners <X className="h-3 w-3" />
              </button>
            )}
            {filters.availableNowOnly && (
              <button
                type="button"
                onClick={() => setFilters((p) => ({ ...p, availableNowOnly: false }))}
                className="inline-flex items-center gap-1 rounded-md bg-blue-50 px-2 py-1 font-medium text-blue-900 hover:bg-blue-100 cursor-pointer"
              >
                Immediate Move-In <X className="h-3 w-3" />
              </button>
            )}
          </div>
        )}

        {/* Listings Grid */}
        {filtered.length === 0 ? (
          <div className="rounded-xl border border-slate-200 bg-white p-10 text-center">
            <p className="text-base font-semibold text-slate-900">
              No active direct properties match your current filters.
            </p>
            <p className="mt-1 text-sm text-slate-600">
              Adjust your nature category, area, deposit, or city filters, or reset to view all listings.
            </p>
            <button
              type="button"
              onClick={resetFilters}
              className="mt-4 rounded-lg bg-blue-900 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-800 cursor-pointer"
            >
              Show All Properties
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {filtered.map((listing) => {
              const showFallback = !listing.imageUrl || failedImages[listing.id];
              return (
                <article
                  key={listing.id}
                  data-testid={`listing-card-${listing.id}`}
                  className="flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white transition-colors hover:border-slate-300"
                >
                  <div className="relative aspect-[4/3] w-full overflow-hidden bg-slate-100">
                    {!showFallback ? (
                      <img
                        src={listing.imageUrl}
                        alt={`${listing.title} in ${listing.city}`}
                        referrerPolicy="no-referrer"
                        onError={() =>
                          setFailedImages((prev) => ({ ...prev, [listing.id]: true }))
                        }
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full w-full flex-col justify-between bg-slate-100 p-6">
                        <div className="flex items-center justify-between text-xs font-medium text-slate-500">
                          <span className="font-mono">{listing.propertyCode}</span>
                          <span>{listing.premisesType}</span>
                        </div>
                        <div>
                          <Building2 className="h-8 w-8 text-slate-400" aria-hidden="true" />
                          <p className="mt-2 font-display text-lg font-bold text-slate-800">
                            {listing.locality}, {listing.city}
                          </p>
                          <p className="text-xs text-slate-500">
                            {listing.natureCategory} · {listing.agreementMode}
                          </p>
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="flex flex-1 flex-col justify-between p-5">
                    <div>
                      <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-xs text-slate-500">
                        <span className="font-mono font-semibold text-slate-800">
                          {listing.propertyCode}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="font-medium text-slate-700">{listing.city}</span>
                        <span aria-hidden="true">·</span>
                        <span>{listing.premisesType}</span>
                        <span aria-hidden="true">·</span>
                        <span>{listing.carpetAreaSqFt} sq.ft</span>
                        {listing.isNRIProperty && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="font-semibold text-blue-900">NRI Owner</span>
                          </>
                        )}
                      </div>

                      <h3 className="mt-2 font-display text-lg font-bold leading-snug text-slate-900">
                        {listing.title}
                      </h3>

                      <p className="mt-1 flex items-center gap-1 text-xs text-slate-600">
                        <MapPin className="h-3 w-3 shrink-0 text-slate-400" aria-hidden="true" />
                        <span>
                          {listing.propertySchedule.societyOrBuildingName} · {listing.bedroomsBhk} ·{' '}
                          {listing.furnishing}
                        </span>
                      </p>

                      {listing.features.length > 0 && (
                        <p className="mt-2 text-[11px] leading-relaxed text-slate-600 line-clamp-2">
                          Features: {listing.features.slice(0, 3).join(' · ')}
                        </p>
                      )}

                      {listing.status === 'under_review' && (
                        <p className="mt-2 text-xs font-semibold text-amber-800">
                          Flagged for Admin Review ({listing.reportCount} report)
                        </p>
                      )}

                      <div className="mt-4 flex items-baseline justify-between border-t border-slate-100 pt-3">
                        <div>
                          <span className="font-mono text-lg font-bold tabular-nums text-slate-900">
                            {formatInr(listing.monthlyRentInr)}
                          </span>
                          <span className="text-xs text-slate-500"> / month</span>
                        </div>
                        <div className="text-right text-xs text-slate-600">
                          Deposit{' '}
                          <span className="font-mono font-semibold tabular-nums text-slate-800">
                            {formatInr(listing.depositInr)}
                          </span>
                        </div>
                      </div>

                      <div className="mt-2 flex items-center justify-between text-xs text-slate-600">
                        <span className="inline-flex items-center gap-1">
                          <ShieldCheck className="h-3.5 w-3.5 text-emerald-700" aria-hidden="true" />
                          Direct: {listing.ownerName}
                        </span>
                        <span className="font-mono text-[11px] text-slate-500">
                          Avail: {listing.availableFrom}
                        </span>
                      </div>
                    </div>

                    <div className="mt-5 flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onSelectListing(listing, 'delegate')}
                        className="flex-1 rounded-lg bg-slate-900 px-3.5 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-slate-800 whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        Schedule, Details &amp; Delegate
                      </button>
                      <button
                        type="button"
                        onClick={() => onSelectListing(listing, 'report')}
                        aria-label={`Report fake, fraud, or broker on ${listing.title}`}
                        title="Flag Fake, Fraud, or Broker"
                        className="inline-flex items-center justify-center rounded-lg border border-slate-200 px-3 py-2.5 text-xs font-medium text-slate-600 transition-colors hover:border-red-300 hover:bg-red-50 hover:text-red-700 whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        <Flag className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Clean Modal for Smart Filters (Manual Inputs, Sliders & Toggleable Switches) */}
      {showFilterModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/55 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-label="Property Filters, Sliders and Toggles"
          data-testid="filters-modal"
        >
          <div className="flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
              <div>
                <h3 className="font-display text-lg font-bold text-slate-900">
                  Property Search Filters, Sliders &amp; Toggles
                </h3>
                <p className="text-xs text-slate-600">
                  Combine manual numeric inputs, interactive sliders, dropdown selects, and quick switches.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowFilterModal(false)}
                aria-label="Close filters modal"
                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-6">
              {/* Toggleable Switches */}
              <div>
                <p className="text-xs font-bold uppercase tracking-wide text-slate-500">
                  Toggleable Quick Filters
                </p>
                <div className="mt-2.5 grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <ToggleSwitchRow
                    id="toggle-commercial"
                    label="Commercial Spaces Only"
                    hint="Offices, retail showrooms, warehouses & coworking"
                    checked={filters.natureCategory === 'Commercial'}
                    onChange={(on) =>
                      setFilters((p) => ({
                        ...p,
                        natureCategory: on ? 'Commercial' : 'All',
                      }))
                    }
                  />
                  <ToggleSwitchRow
                    id="toggle-nri"
                    label="NRI-Owned Properties Only"
                    hint="NRO bank remittance & Sec. 195/197 compliant"
                    checked={filters.nriOnly}
                    onChange={(on) => setFilters((p) => ({ ...p, nriOnly: on }))}
                  />
                  <ToggleSwitchRow
                    id="toggle-verified"
                    label="Verified Owners Only"
                    hint="Title & KYC checked by Admin Desk"
                    checked={filters.verifiedOnly}
                    onChange={(on) => setFilters((p) => ({ ...p, verifiedOnly: on }))}
                  />
                  <ToggleSwitchRow
                    id="toggle-immediate"
                    label="Immediate Move-In Ready"
                    hint="Exclude future-dated availability"
                    checked={filters.availableNowOnly}
                    onChange={(on) => setFilters((p) => ({ ...p, availableNowOnly: on }))}
                  />
                </div>
              </div>

              {/* Synchronized Sliders + Manual Numeric Inputs */}
              <div className="border-t border-slate-200 pt-5">
                <p className="text-xs font-bold uppercase tracking-wide text-slate-500">
                  Interactive Sliders &amp; Manual Numeric Inputs
                </p>
                <div className="mt-3 grid grid-cols-1 gap-5 md:grid-cols-3">
                  {/* Min Carpet Area */}
                  <div className="rounded-xl border border-slate-200 bg-[#FAFBFC] p-4 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <label htmlFor="slider-min-area" className="text-xs font-semibold text-slate-900">
                        Min Carpet Area (sq.ft)
                      </label>
                      <span className="font-mono text-xs font-bold text-blue-900">
                        {filters.minAreaSqFt > 0 ? `${filters.minAreaSqFt}+` : 'Any'}
                      </span>
                    </div>
                    <input
                      id="slider-min-area"
                      type="range"
                      min={0}
                      max={5000}
                      step={100}
                      value={Math.min(5000, filters.minAreaSqFt)}
                      onChange={(e) =>
                        setFilters((p) => ({ ...p, minAreaSqFt: Number(e.target.value) || 0 }))
                      }
                      className="w-full accent-blue-900 cursor-pointer"
                    />
                    <input
                      type="number"
                      aria-label="Manual minimum carpet area sq.ft"
                      min={0}
                      max={50000}
                      value={filters.minAreaSqFt}
                      onChange={(e) =>
                        setFilters((p) => ({
                          ...p,
                          minAreaSqFt: Math.max(0, Number(e.target.value) || 0),
                        }))
                      }
                      placeholder="Enter exact sq.ft (0 = any)"
                      className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 font-mono text-xs text-slate-900"
                    />
                  </div>

                  {/* Max Monthly Rent */}
                  <div className="rounded-xl border border-slate-200 bg-[#FAFBFC] p-4 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <label htmlFor="slider-max-rent" className="text-xs font-semibold text-slate-900">
                        Max Monthly Rent (₹)
                      </label>
                      <span className="font-mono text-xs font-bold text-blue-900">
                        {filters.maxRentInr > 0 ? formatInr(filters.maxRentInr) : 'Any'}
                      </span>
                    </div>
                    <input
                      id="slider-max-rent"
                      type="range"
                      min={0}
                      max={200000}
                      step={5000}
                      value={Math.min(200000, filters.maxRentInr)}
                      onChange={(e) =>
                        setFilters((p) => ({ ...p, maxRentInr: Number(e.target.value) || 0 }))
                      }
                      className="w-full accent-blue-900 cursor-pointer"
                    />
                    <input
                      type="number"
                      aria-label="Manual maximum monthly rent INR"
                      min={0}
                      step={500}
                      value={filters.maxRentInr}
                      onChange={(e) =>
                        setFilters((p) => ({
                          ...p,
                          maxRentInr: Math.max(0, Number(e.target.value) || 0),
                        }))
                      }
                      placeholder="Manual ₹ rent ceiling (0 = any)"
                      className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 font-mono text-xs text-slate-900"
                    />
                  </div>

                  {/* Max Security Deposit */}
                  <div className="rounded-xl border border-slate-200 bg-[#FAFBFC] p-4 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <label htmlFor="slider-max-deposit" className="text-xs font-semibold text-slate-900">
                        Max Security Deposit (₹)
                      </label>
                      <span className="font-mono text-xs font-bold text-blue-900">
                        {filters.maxDepositInr > 0 ? formatInr(filters.maxDepositInr) : 'Any'}
                      </span>
                    </div>
                    <input
                      id="slider-max-deposit"
                      type="range"
                      min={0}
                      max={500000}
                      step={10000}
                      value={Math.min(500000, filters.maxDepositInr)}
                      onChange={(e) =>
                        setFilters((p) => ({ ...p, maxDepositInr: Number(e.target.value) || 0 }))
                      }
                      className="w-full accent-blue-900 cursor-pointer"
                    />
                    <input
                      type="number"
                      aria-label="Manual maximum security deposit INR"
                      min={0}
                      step={1000}
                      value={filters.maxDepositInr}
                      onChange={(e) =>
                        setFilters((p) => ({
                          ...p,
                          maxDepositInr: Math.max(0, Number(e.target.value) || 0),
                        }))
                      }
                      placeholder="Manual ₹ deposit ceiling (0 = any)"
                      className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 font-mono text-xs text-slate-900"
                    />
                  </div>
                </div>
              </div>

              {/* Manual Text & Select Filters */}
              <div className="border-t border-slate-200 pt-5 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                <div className="sm:col-span-2 lg:col-span-3">
                  <label htmlFor="modal-search" className="block text-xs font-medium text-slate-700">
                    Manual Keyword Search (Locality, Property Code, CTS/Survey, Owner, Amenities)
                  </label>
                  <input
                    id="modal-search"
                    type="text"
                    value={filters.searchQuery}
                    onChange={(e) =>
                      setFilters((p) => ({ ...p, searchQuery: e.target.value }))
                    }
                    placeholder="e.g. Bandra East, BKC, CTS 1412, Lift, Dock Leveler..."
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900"
                  />
                </div>

                <div>
                  <label htmlFor="modal-city" className="block text-xs font-medium text-slate-700">
                    City
                  </label>
                  <select
                    id="modal-city"
                    value={filters.city}
                    onChange={(e) => setFilters((p) => ({ ...p, city: e.target.value }))}
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900"
                  >
                    {CITIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="modal-nature" className="block text-xs font-medium text-slate-700">
                    Property Nature Category
                  </label>
                  <select
                    id="modal-nature"
                    value={filters.natureCategory}
                    onChange={(e) =>
                      setFilters((p) => ({ ...p, natureCategory: e.target.value }))
                    }
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900"
                  >
                    {NATURE_CATEGORIES.map((n) => (
                      <option key={n} value={n}>
                        {n}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="modal-type" className="block text-xs font-medium text-slate-700">
                    Property Format / Type
                  </label>
                  <select
                    id="modal-type"
                    value={filters.premisesType}
                    onChange={(e) =>
                      setFilters((p) => ({ ...p, premisesType: e.target.value }))
                    }
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900"
                  >
                    {PREMISES_TYPES.map((tOpt) => (
                      <option key={tOpt} value={tOpt}>
                        {tOpt}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="modal-bhk" className="block text-xs font-medium text-slate-700">
                    Unit / BHK Config
                  </label>
                  <select
                    id="modal-bhk"
                    value={filters.bedroomsBhk}
                    onChange={(e) =>
                      setFilters((p) => ({ ...p, bedroomsBhk: e.target.value }))
                    }
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900"
                  >
                    {BHK_OPTIONS.map((b) => (
                      <option key={b} value={b}>
                        {b}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="modal-furnishing" className="block text-xs font-medium text-slate-700">
                    Furnishing State
                  </label>
                  <select
                    id="modal-furnishing"
                    value={filters.furnishing}
                    onChange={(e) =>
                      setFilters((p) => ({ ...p, furnishing: e.target.value }))
                    }
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900"
                  >
                    {FURNISHING_OPTIONS.map((f) => (
                      <option key={f} value={f}>
                        {f}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="modal-agreement" className="block text-xs font-medium text-slate-700">
                    Legal Instrument
                  </label>
                  <select
                    id="modal-agreement"
                    value={filters.agreementMode}
                    onChange={(e) =>
                      setFilters((p) => ({ ...p, agreementMode: e.target.value }))
                    }
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900"
                  >
                    {AGREEMENT_MODES.map((m) => (
                      <option key={m} value={m}>
                        {m}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="border-t border-slate-200 pt-4 flex flex-wrap items-center gap-2">
                <span className="text-xs font-semibold text-slate-600">Occupancy Preference:</span>
                {TENANT_PREFS.map((pref) => (
                  <button
                    key={pref}
                    type="button"
                    onClick={() => setFilters((p) => ({ ...p, tenantPreference: pref }))}
                    className={`rounded-md px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                      filters.tenantPreference === pref
                        ? 'bg-slate-900 text-white'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                    }`}
                  >
                    {pref}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 bg-slate-50 px-6 py-4">
              <p className="text-xs font-medium text-slate-600">
                <span className="font-mono font-bold text-slate-900">{filtered.length}</span>{' '}
                matching properties found
              </p>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={resetFilters}
                  className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Reset All
                </button>
                <button
                  type="button"
                  onClick={() => setShowFilterModal(false)}
                  className="rounded-lg bg-blue-900 px-5 py-2 text-xs font-semibold text-white hover:bg-blue-800 cursor-pointer"
                >
                  Show {filtered.length} Properties
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Clean Modal for Property Types, Legal Definitions & Nature */}
      {showDefinitionsModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/55 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-label="Property Types, Definitions and Legal Nature"
          data-testid="definitions-modal"
        >
          <div className="flex max-h-[90vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
              <div>
                <h3 className="font-display text-lg font-bold text-slate-900">
                  {t(language, 'propertyNatureHeading')}
                </h3>
                <p className="text-xs text-slate-600">
                  Every transaction on NivasDirect revolves around its statutory property classification, possession nature, and instrument.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowDefinitionsModal(false)}
                aria-label="Close property definitions modal"
                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="grid flex-1 grid-cols-1 gap-4 overflow-y-auto bg-[#FAFBFC] p-6 md:grid-cols-2 lg:grid-cols-3">
              {PROPERTY_DEFINITIONS.map((def) => {
                const isSelected = filters.premisesType === def.type;
                return (
                  <article
                    key={def.type}
                    className={`flex flex-col justify-between rounded-xl border p-4 ${
                      isSelected
                        ? 'border-blue-900 bg-blue-50/40'
                        : 'border-slate-200 bg-white'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 text-[11px] font-semibold text-blue-900">
                        <span>{def.category}</span>
                        <span className="text-slate-500">{def.typicalInstrument}</span>
                      </div>
                      <h4 className="mt-1 font-display text-sm font-bold text-slate-900">
                        {def.type}
                      </h4>
                      <p className="mt-1.5 text-xs leading-relaxed text-slate-700">
                        {def.legalDefinition}
                      </p>
                      <p className="mt-2 border-t border-slate-100 pt-2 text-[11px] leading-relaxed text-slate-600">
                        <strong className="text-slate-800">Possession Nature:</strong>{' '}
                        {def.natureAndPossession}
                      </p>
                      <p className="mt-1.5 text-[11px] leading-relaxed text-slate-500">
                        <strong className="text-slate-700">Statutory Mandate:</strong>{' '}
                        {def.statutoryNote}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setFilters((prev) => ({
                          ...prev,
                          premisesType: prev.premisesType === def.type ? 'All' : def.type,
                        }));
                        setShowDefinitionsModal(false);
                        document
                          .getElementById('browse-listings')
                          ?.scrollIntoView({ behavior: 'smooth' });
                      }}
                      className="mt-3 text-left text-xs font-semibold text-blue-900 underline-offset-4 hover:underline cursor-pointer"
                    >
                      {isSelected ? 'Clear type filter' : `Filter ${def.type} properties →`}
                    </button>
                  </article>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
