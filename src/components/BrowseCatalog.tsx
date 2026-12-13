import React, { useEffect, useState } from 'react';
import {
  Building2,
  Calculator,
  Flag,
  HeartHandshake,
  Layers,
  Lock,
  MapPin,
  Search,
  ShieldCheck,
  SlidersHorizontal,
} from 'lucide-react';
import { HERO_IMAGE_URL, PROPERTY_DEFINITIONS } from '../data/seedData';
import type {
  AppLanguage,
  AssistantSuggestedFilters,
  Listing,
  ListingFilters,
} from '../types/domain';
import { t } from '../utils/i18n';
import { filterListings, formatInr } from '../utils/platformLogic';
import { PWAInstallButton } from './PWAInstallButton';

interface BrowseCatalogProps {
  language: AppLanguage;
  listings: Listing[];
  isAuthenticated: boolean;
  externalFilters?: AssistantSuggestedFilters | null;
  onSelectListing: (listing: Listing, initialTab?: 'delegate' | 'message' | 'report') => void;
  onOpenPostModal: () => void;
  onOpenLegalHub: () => void;
  onOpenStampDuty: () => void;
  onOpenSupport: () => void;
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

export const BrowseCatalog: React.FC<BrowseCatalogProps> = ({
  language,
  listings,
  isAuthenticated,
  externalFilters,
  onSelectListing,
  onOpenPostModal,
  onOpenLegalHub,
  onOpenStampDuty,
  onOpenSupport,
  onOpenRegister,
}) => {
  const [filters, setFilters] = useState<ListingFilters>(DEFAULT_FILTERS);
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});
  const [showDefinitions, setShowDefinitions] = useState(true);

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

  const resetFilters = () => {
    setFilters(DEFAULT_FILTERS);
  };

  return (
    <div>
      {/* Hero Split Section */}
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
                <span aria-hidden="true" className="text-slate-300">|</span>
                <p className="text-xs font-semibold tracking-wide text-blue-900">
                  {t(language, 'heroEyebrow')}
                </p>
              </div>

              <h1
                style={{ fontSize: 'clamp(2.1rem, 3.6vw, 3.15rem)', textWrap: 'balance' }}
                className="mt-2 font-display font-bold leading-[1.1] tracking-tight text-slate-900"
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
              <div className="mt-4 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={onOpenStampDuty}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-800 hover:border-blue-900 hover:text-blue-900 cursor-pointer"
                >
                  <Calculator className="h-3.5 w-3.5 text-blue-900" aria-hidden="true" />
                  Stamp Duty Calculator
                </button>
                <button
                  type="button"
                  onClick={onOpenSupport}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-blue-200 bg-blue-50 px-3 py-2 text-xs font-semibold text-blue-900 hover:bg-blue-100 cursor-pointer"
                >
                  <HeartHandshake className="h-3.5 w-3.5" aria-hidden="true" />
                  Support Developer (razorpay.me/@zsar)
                </button>
              </div>
            </div>

            <div className="mt-7 flex flex-wrap items-center gap-x-2 gap-y-1 border-t border-slate-200 pt-5 text-xs text-slate-600">
              <span>Brokers &amp; broker pooling strictly prohibited</span>
              <span aria-hidden="true" className="hidden sm:inline">·</span>
              <button
                type="button"
                onClick={onOpenLegalHub}
                className="font-semibold text-blue-900 underline-offset-4 hover:underline cursor-pointer"
              >
                Indian Laws, Terms, Privacy &amp; Data Retention
              </button>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="relative h-72 w-full overflow-hidden rounded-xl border border-slate-200 bg-slate-100 sm:h-96 lg:h-full lg:min-h-[380px]">
              {!failedImages['hero'] ? (
                <img
                  src={HERO_IMAGE_URL}
                  alt="Sea-facing apartment living room in Worli, Mumbai"
                  referrerPolicy="no-referrer"
                  onError={() => setFailedImages((prev) => ({ ...prev, hero: true }))}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full w-full flex-col items-center justify-center bg-slate-100 p-6 text-center">
                  <Building2 className="h-10 w-10 text-slate-400" />
                  <p className="mt-2 text-sm font-semibold text-slate-700">
                    Mumbai · Bengaluru · Pune · Delhi NCR · Hyderabad · Chennai
                  </p>
                </div>
              )}
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-950/80 via-slate-950/35 to-transparent p-5 text-white">
                <p className="text-xs font-medium text-slate-200">
                  MUM-WRL-101 · Featured Direct NRI Residence · Mumbai
                </p>
                <p className="mt-0.5 text-sm font-semibold">
                  Sea-Facing 2BHK, Worli · 1,180 sq.ft · ₹78,000/mo · Leave &amp; License Delegated
                </p>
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

      {/* Property Types, Definitions & Legal Nature Guide */}
      <section className="border-b border-slate-200 bg-[#FAFBFC]">
        <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <div>
              <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-900">
                <Layers className="h-3.5 w-3.5" aria-hidden="true" />
                Property-Centric Architecture (Residential, PG, Commercial &amp; Landed)
              </p>
              <h2 className="mt-1 font-display text-xl font-bold text-slate-900">
                {t(language, 'propertyNatureHeading')}
              </h2>
            </div>
            <button
              type="button"
              onClick={() => setShowDefinitions((prev) => !prev)}
              className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 self-start sm:self-auto cursor-pointer"
            >
              {showDefinitions
                ? 'Hide Taxonomy Guide'
                : `Show Property Definitions (${PROPERTY_DEFINITIONS.length})`}
            </button>
          </div>

          {showDefinitions && (
            <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
              {PROPERTY_DEFINITIONS.map((def) => {
                const isSelected = filters.premisesType === def.type;
                return (
                  <article
                    key={def.type}
                    className={`flex flex-col justify-between rounded-xl border p-4 transition-colors ${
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
                      <h3 className="mt-1 font-display text-sm font-bold text-slate-900">
                        {def.type}
                      </h3>
                      <p className="mt-1.5 text-xs leading-relaxed text-slate-700">
                        {def.legalDefinition}
                      </p>
                      <p className="mt-2 border-t border-slate-100 pt-2 text-[11px] leading-relaxed text-slate-600">
                        <strong className="text-slate-800">Nature:</strong> {def.natureAndPossession}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setFilters((prev) => ({
                          ...prev,
                          premisesType: prev.premisesType === def.type ? 'All' : def.type,
                        }));
                        document.getElementById('browse-listings')?.scrollIntoView({ behavior: 'smooth' });
                      }}
                      className="mt-3 text-left text-xs font-semibold text-blue-900 underline-offset-4 hover:underline cursor-pointer"
                    >
                      {isSelected ? 'Clear type filter' : `Filter ${def.type} properties →`}
                    </button>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* Expanded Smart Filter & Listings Section */}
      <section id="browse-listings" className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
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
            <button
              type="button"
              onClick={() =>
                setFilters((prev) => ({
                  ...prev,
                  natureCategory: prev.natureCategory === 'Commercial' ? 'All' : 'Commercial',
                }))
              }
              aria-pressed={filters.natureCategory === 'Commercial'}
              className={`rounded-lg border px-3 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                filters.natureCategory === 'Commercial'
                  ? 'border-blue-900 bg-blue-900 text-white'
                  : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              Commercial Only
            </button>
            <button
              type="button"
              onClick={() => setFilters((prev) => ({ ...prev, nriOnly: !prev.nriOnly }))}
              aria-pressed={filters.nriOnly}
              className={`rounded-lg border px-3 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                filters.nriOnly
                  ? 'border-blue-900 bg-blue-900 text-white'
                  : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              NRI-Owned Only
            </button>
            <button
              type="button"
              onClick={() => setFilters((prev) => ({ ...prev, verifiedOnly: !prev.verifiedOnly }))}
              aria-pressed={filters.verifiedOnly}
              className={`rounded-lg border px-3 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                filters.verifiedOnly
                  ? 'border-blue-900 bg-blue-900 text-white'
                  : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              Verified Owners
            </button>
            <button
              type="button"
              onClick={() =>
                setFilters((prev) => ({ ...prev, availableNowOnly: !prev.availableNowOnly }))
              }
              aria-pressed={filters.availableNowOnly}
              className={`rounded-lg border px-3 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                filters.availableNowOnly
                  ? 'border-blue-900 bg-blue-900 text-white'
                  : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              Immediate Move-In
            </button>
            <button
              type="button"
              onClick={resetFilters}
              className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-600 hover:bg-slate-50 hover:text-slate-900 whitespace-nowrap shrink-0 cursor-pointer"
            >
              Reset All
            </button>
          </div>
        </div>

        {/* Expanded Smart Filter Panel */}
        <div className="mt-5 rounded-xl border border-slate-200 bg-white p-4 space-y-3">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-6">
            <div className="lg:col-span-2">
              <label htmlFor="filter-search" className="block text-xs font-medium text-slate-600">
                Property Code, Locality, Features, CTS/MIDC or Owner
              </label>
              <div className="relative mt-1">
                <Search
                  className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                  aria-hidden="true"
                />
                <input
                  id="filter-search"
                  type="text"
                  value={filters.searchQuery}
                  onChange={(e) => setFilters((prev) => ({ ...prev, searchQuery: e.target.value }))}
                  placeholder="e.g. BKC, Warehouse, Balcony, Worli..."
                  className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-900 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label htmlFor="filter-city" className="block text-xs font-medium text-slate-600">
                City
              </label>
              <select
                id="filter-city"
                value={filters.city}
                onChange={(e) => setFilters((prev) => ({ ...prev, city: e.target.value }))}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
              >
                {CITIES.map((city) => (
                  <option key={city} value={city}>
                    {city}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="filter-nature" className="block text-xs font-medium text-slate-600">
                Property Nature
              </label>
              <select
                id="filter-nature"
                value={filters.natureCategory}
                onChange={(e) => setFilters((prev) => ({ ...prev, natureCategory: e.target.value }))}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
              >
                {NATURE_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="filter-type" className="block text-xs font-medium text-slate-600">
                Property Type
              </label>
              <select
                id="filter-type"
                value={filters.premisesType}
                onChange={(e) => setFilters((prev) => ({ ...prev, premisesType: e.target.value }))}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
              >
                {PREMISES_TYPES.map((type) => (
                  <option key={type} value={type}>
                    {type}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="filter-bhk" className="block text-xs font-medium text-slate-600">
                Config / Unit Type
              </label>
              <select
                id="filter-bhk"
                value={filters.bedroomsBhk}
                onChange={(e) => setFilters((prev) => ({ ...prev, bedroomsBhk: e.target.value }))}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
              >
                {BHK_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-6">
            <div>
              <label htmlFor="filter-furnishing" className="block text-xs font-medium text-slate-600">
                Furnishing
              </label>
              <select
                id="filter-furnishing"
                value={filters.furnishing}
                onChange={(e) => setFilters((prev) => ({ ...prev, furnishing: e.target.value }))}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
              >
                {FURNISHING_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="filter-agreement" className="block text-xs font-medium text-slate-600">
                Instrument
              </label>
              <select
                id="filter-agreement"
                value={filters.agreementMode}
                onChange={(e) => setFilters((prev) => ({ ...prev, agreementMode: e.target.value }))}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
              >
                {AGREEMENT_MODES.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="filter-min-area" className="block text-xs font-medium text-slate-600">
                Min Carpet Area
              </label>
              <select
                id="filter-min-area"
                value={filters.minAreaSqFt}
                onChange={(e) =>
                  setFilters((prev) => ({ ...prev, minAreaSqFt: Number(e.target.value) }))
                }
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
              >
                <option value={0}>Any Size</option>
                <option value={300}>300+ sq.ft</option>
                <option value={600}>600+ sq.ft</option>
                <option value={1000}>1,000+ sq.ft</option>
                <option value={2000}>2,000+ sq.ft</option>
                <option value={5000}>5,000+ sq.ft</option>
              </select>
            </div>

            <div>
              <label htmlFor="filter-max-rent" className="block text-xs font-medium text-slate-600">
                Max Monthly Rent
              </label>
              <select
                id="filter-max-rent"
                value={filters.maxRentInr}
                onChange={(e) =>
                  setFilters((prev) => ({ ...prev, maxRentInr: Number(e.target.value) }))
                }
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
              >
                <option value={0}>Any Budget</option>
                <option value={25000}>Up to ₹25,000</option>
                <option value={50000}>Up to ₹50,000</option>
                <option value={100000}>Up to ₹1,00,000</option>
                <option value={150000}>Up to ₹1,50,000</option>
              </select>
            </div>

            <div>
              <label htmlFor="filter-max-deposit" className="block text-xs font-medium text-slate-600">
                Max Deposit
              </label>
              <select
                id="filter-max-deposit"
                value={filters.maxDepositInr}
                onChange={(e) =>
                  setFilters((prev) => ({ ...prev, maxDepositInr: Number(e.target.value) }))
                }
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
              >
                <option value={0}>Any Deposit</option>
                <option value={50000}>Up to ₹50,000</option>
                <option value={150000}>Up to ₹1,50,000</option>
                <option value={400000}>Up to ₹4,00,000</option>
              </select>
            </div>

            <div>
              <label htmlFor="filter-sort" className="block text-xs font-medium text-slate-600">
                Sort Properties
              </label>
              <select
                id="filter-sort"
                value={filters.sortBy}
                onChange={(e) =>
                  setFilters((prev) => ({
                    ...prev,
                    sortBy: e.target.value as ListingFilters['sortBy'],
                  }))
                }
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
              >
                <option value="newest">Newest Listed</option>
                <option value="rent_asc">Rent: Low to High</option>
                <option value="rent_desc">Rent: High to Low</option>
                <option value="area_desc">Largest Carpet Area</option>
              </select>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3">
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500">
              <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
              Occupancy Preference:
            </span>
            {TENANT_PREFS.map((pref) => (
              <button
                key={pref}
                type="button"
                onClick={() => setFilters((prev) => ({ ...prev, tenantPreference: pref }))}
                className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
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

        {/* Listings Grid */}
        {filtered.length === 0 ? (
          <div className="mt-8 rounded-xl border border-slate-200 bg-white p-10 text-center">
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
          <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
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
    </div>
  );
};
