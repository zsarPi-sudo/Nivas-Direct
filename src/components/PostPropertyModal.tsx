import React, { useState } from 'react';
import { X } from 'lucide-react';
import type {
  AgreementMode,
  FurnishingType,
  Listing,
  PremisesType,
  PropertyNatureCategory,
  TenantPreference,
} from '../types/domain';
import { canProceedWithChecklist, validateAntiBrokerListing } from '../utils/platformLogic';

interface PostPropertyModalProps {
  ownerName: string;
  ownerId: string;
  onClose: () => void;
  onPublish: (listing: Omit<Listing, 'id' | 'createdAt'>) => void;
}

const PREMISES_TO_NATURE: Record<PremisesType, PropertyNatureCategory> = {
  Apartment: 'Residential',
  'Service Apartment': 'Residential',
  'Paying Guest (PG)': 'Shared / PG',
  'Shared Co-Living': 'Shared / PG',
  'Commercial Studio': 'Commercial',
  'Commercial Office': 'Commercial',
  'Retail Shop / Showroom': 'Commercial',
  'Warehouse / Godown': 'Commercial',
  'Coworking / Managed Desk': 'Commercial',
  'Independent House': 'Landed / Estate',
  'Farmhouse / Agricultural': 'Landed / Estate',
};

export const PostPropertyModal: React.FC<PostPropertyModalProps> = ({
  ownerName,
  ownerId,
  onClose,
  onPublish,
}) => {
  const [title, setTitle] = useState('');
  const [city, setCity] = useState('Bengaluru');
  const [locality, setLocality] = useState('');
  const [state, setState] = useState('Karnataka');
  const [premisesType, setPremisesType] = useState<PremisesType>('Apartment');
  const [furnishing, setFurnishing] = useState<FurnishingType>('Semi-Furnished');
  const [carpetAreaSqFt, setCarpetAreaSqFt] = useState(1100);
  const [bedroomsBhk, setBedroomsBhk] = useState('2 BHK');
  const [floorInfo, setFloorInfo] = useState('3rd of 5 Floors');
  const [availableFrom, setAvailableFrom] = useState('Immediate');
  const [monthlyRentInr, setMonthlyRentInr] = useState(32000);
  const [depositInr, setDepositInr] = useState(64000);
  const [tenantPreference, setTenantPreference] = useState<TenantPreference>('Any');
  const [agreementMode, setAgreementMode] = useState<AgreementMode>('Leave & License');
  const [isNRIProperty, setIsNRIProperty] = useState(false);
  const [description, setDescription] = useState('');
  const [featuresText, setFeaturesText] = useState(
    'Covered Parking, Fiber Internet Ready, Modular Kitchen, Power Backup'
  );

  // Formal Property Schedule fields
  const [surveyOrCtsNumber, setSurveyOrCtsNumber] = useState('');
  const [societyOrBuildingName, setSocietyOrBuildingName] = useState('');
  const [municipalWardOrPin, setMunicipalWardOrPin] = useState('');
  const [boundaries, setBoundaries] = useState('');
  const [fixturesInventory, setFixturesInventory] = useState('');
  const [parkingSlot, setParkingSlot] = useState('1 Covered Stilt Slot');

  const [antiBrokerDeclared, setAntiBrokerDeclared] = useState(false);
  const [scheduleAccurateDeclared, setScheduleAccurateDeclared] = useState(false);
  const [nonEscrowPolicyDeclared, setNonEscrowPolicyDeclared] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const publishChecklistGate = canProceedWithChecklist([
    antiBrokerDeclared,
    scheduleAccurateDeclared,
    nonEscrowPolicyDeclared,
  ]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!publishChecklistGate.ready) {
      setError(
        `Read and check all 3 owner compliance declarations before publishing (${publishChecklistGate.remainingCount} remaining).`
      );
      return;
    }
    const check = validateAntiBrokerListing({
      title,
      city,
      locality,
      monthlyRentInr,
      depositInr,
      carpetAreaSqFt,
      surveyOrCtsNumber,
      antiBrokerDeclared,
    });
    if (!check.valid) {
      setError(check.error || 'Please check required listing and Property Schedule fields.');
      return;
    }

    const cityCode = city.slice(0, 3).toUpperCase();
    const propertyCode = `${cityCode}-${Math.floor(100 + Math.random() * 899)}`;
    const parsedFeatures = featuresText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    setError(null);
    onPublish({
      propertyCode,
      ownerId,
      ownerName,
      isNRIProperty,
      title: title.trim(),
      city,
      locality: locality.trim(),
      state: state.trim() || 'India',
      premisesType,
      natureCategory: PREMISES_TO_NATURE[premisesType],
      furnishing,
      carpetAreaSqFt,
      bedroomsBhk,
      floorInfo: floorInfo.trim() || 'Ground Floor',
      availableFrom: availableFrom.trim() || 'Immediate',
      monthlyRentInr,
      depositInr,
      tenantPreference,
      agreementMode,
      ownerVerified: false,
      antiBrokerDeclared: true,
      status: 'active',
      reportCount: 0,
      imageUrl: '',
      description:
        description.trim() ||
        `${premisesType} available directly from owner. Zero brokerage. Leave & License registration delegated to Admin Desk.`,
      features: parsedFeatures.length > 0 ? parsedFeatures : ['Direct Owner Handover'],
      propertySchedule: {
        surveyOrCtsNumber: surveyOrCtsNumber.trim(),
        societyOrBuildingName: societyOrBuildingName.trim() || `${locality.trim()} Residency`,
        municipalWardOrPin: municipalWardOrPin.trim() || `${city} Municipal Jurisdiction`,
        boundaries:
          boundaries.trim() || 'Demarcated as per CHS / Municipal Sanctioned Plan',
        fixturesInventory:
          fixturesInventory.trim() || 'Standard electrical fans, lights, and kitchen cabinetry',
        parkingSlot: parkingSlot.trim() || 'As per Society Allotment',
      },
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="post-property-title"
        className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-xl border border-slate-200 bg-white p-6 shadow-2xl"
      >
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 pb-4">
          <div>
            <h2 id="post-property-title" className="font-display text-xl font-bold text-slate-900">
              List Property Directly with Formal Schedule (Zero Broker Policy)
            </h2>
            <p className="mt-1 text-xs text-slate-600">
              For domestic and NRI property owners across India. Brokers &amp; pooling agents are
              strictly prohibited.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close post property dialog"
            className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-50 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-5">
          <div>
            <label htmlFor="prop-title" className="block text-xs font-medium text-slate-700">
              Property Listing Title
            </label>
            <input
              id="prop-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Bright 2BHK Apartment near Indiranagar Metro"
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label htmlFor="prop-city" className="block text-xs font-medium text-slate-700">
                City
              </label>
              <select
                id="prop-city"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
              >
                <option value="Mumbai">Mumbai</option>
                <option value="Bengaluru">Bengaluru</option>
                <option value="Pune">Pune</option>
                <option value="Delhi NCR">Delhi NCR</option>
                <option value="Hyderabad">Hyderabad</option>
                <option value="Chennai">Chennai</option>
              </select>
            </div>
            <div>
              <label htmlFor="prop-locality" className="block text-xs font-medium text-slate-700">
                Locality / Sector
              </label>
              <input
                id="prop-locality"
                type="text"
                value={locality}
                onChange={(e) => setLocality(e.target.value)}
                placeholder="e.g. HSR Layout"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
              />
            </div>
            <div>
              <label htmlFor="prop-state" className="block text-xs font-medium text-slate-700">
                State
              </label>
              <input
                id="prop-state"
                type="text"
                value={state}
                onChange={(e) => setState(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label htmlFor="prop-type" className="block text-xs font-medium text-slate-700">
                Property Type &amp; Nature
              </label>
              <select
                id="prop-type"
                value={premisesType}
                onChange={(e) => setPremisesType(e.target.value as PremisesType)}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
              >
                <option value="Apartment">Apartment (Residential)</option>
                <option value="Paying Guest (PG)">Paying Guest (PG)</option>
                <option value="Shared Co-Living">Shared Co-Living</option>
                <option value="Independent House">Independent House (Estate)</option>
                <option value="Commercial Studio">Commercial Studio</option>
                <option value="Commercial Office">Commercial Office</option>
                <option value="Retail Shop / Showroom">Retail Shop / Showroom</option>
                <option value="Warehouse / Godown">Warehouse / Godown</option>
                <option value="Coworking / Managed Desk">Coworking / Managed Desk</option>
                <option value="Service Apartment">Service Apartment</option>
                <option value="Farmhouse / Agricultural">Farmhouse / Agricultural</option>
              </select>
            </div>
            <div>
              <label htmlFor="prop-bhk" className="block text-xs font-medium text-slate-700">
                Configuration / Unit Type
              </label>
              <select
                id="prop-bhk"
                value={bedroomsBhk}
                onChange={(e) => setBedroomsBhk(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
              >
                <option value="1 RK / Studio">1 RK / Studio</option>
                <option value="1 BHK">1 BHK</option>
                <option value="2 BHK">2 BHK</option>
                <option value="3 BHK">3 BHK</option>
                <option value="Single PG">Single PG</option>
                <option value="Private Room">Private Room</option>
                <option value="Office Floor">Office Floor</option>
                <option value="Retail Shop">Retail Shop</option>
                <option value="Warehouse Bay">Warehouse Bay</option>
                <option value="12-Seat Cabin">12-Seat Cabin</option>
              </select>
            </div>
            <div>
              <label htmlFor="prop-area" className="block text-xs font-medium text-slate-700">
                Carpet Area (sq.ft)
              </label>
              <input
                id="prop-area"
                type="number"
                value={carpetAreaSqFt}
                onChange={(e) => setCarpetAreaSqFt(Number(e.target.value))}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm tabular-nums text-slate-900"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label htmlFor="prop-furnishing" className="block text-xs font-medium text-slate-700">
                Furnishing
              </label>
              <select
                id="prop-furnishing"
                value={furnishing}
                onChange={(e) => setFurnishing(e.target.value as FurnishingType)}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
              >
                <option value="Furnished">Furnished</option>
                <option value="Semi-Furnished">Semi-Furnished</option>
                <option value="Unfurnished">Unfurnished</option>
              </select>
            </div>
            <div>
              <label htmlFor="prop-agreement" className="block text-xs font-medium text-slate-700">
                Registration Instrument
              </label>
              <select
                id="prop-agreement"
                value={agreementMode}
                onChange={(e) => setAgreementMode(e.target.value as AgreementMode)}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
              >
                <option value="Leave & License">Leave &amp; License</option>
                <option value="Registered Lease">Registered Lease</option>
                <option value="PG Occupancy License">PG Occupancy License</option>
                <option value="Service Occupancy">Service Occupancy</option>
              </select>
            </div>
            <div>
              <label htmlFor="prop-pref" className="block text-xs font-medium text-slate-700">
                Tenant Preference
              </label>
              <select
                id="prop-pref"
                value={tenantPreference}
                onChange={(e) => setTenantPreference(e.target.value as TenantPreference)}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
              >
                <option value="Any">Any</option>
                <option value="Family">Family</option>
                <option value="Working Professionals">Working Professionals</option>
                <option value="Students">Students</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
            <div>
              <label htmlFor="prop-rent" className="block text-xs font-medium text-slate-700">
                Monthly Rent (₹)
              </label>
              <input
                id="prop-rent"
                type="number"
                value={monthlyRentInr}
                onChange={(e) => setMonthlyRentInr(Number(e.target.value))}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm tabular-nums text-slate-900"
              />
            </div>
            <div>
              <label htmlFor="prop-deposit" className="block text-xs font-medium text-slate-700">
                Security Deposit (₹)
              </label>
              <input
                id="prop-deposit"
                type="number"
                value={depositInr}
                onChange={(e) => setDepositInr(Number(e.target.value))}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm tabular-nums text-slate-900"
              />
            </div>
            <div>
              <label htmlFor="prop-floor" className="block text-xs font-medium text-slate-700">
                Floor Details
              </label>
              <input
                id="prop-floor"
                type="text"
                value={floorInfo}
                onChange={(e) => setFloorInfo(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
              />
            </div>
            <div>
              <label htmlFor="prop-avail" className="block text-xs font-medium text-slate-700">
                Available From
              </label>
              <input
                id="prop-avail"
                type="text"
                value={availableFrom}
                onChange={(e) => setAvailableFrom(e.target.value)}
                placeholder="Immediate or YYYY-MM-DD"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
              />
            </div>
          </div>

          <div>
            <label htmlFor="prop-features" className="block text-xs font-medium text-slate-700">
              Key Features &amp; Amenities (comma-separated)
            </label>
            <input
              id="prop-features"
              type="text"
              value={featuresText}
              onChange={(e) => setFeaturesText(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
            />
          </div>

          <div>
            <label htmlFor="prop-desc" className="block text-xs font-medium text-slate-700">
              Detailed Property Description &amp; House Rules
            </label>
            <textarea
              id="prop-desc"
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Mention water supply, society bye-laws, visitor rules, and registration preference..."
              className="mt-1 w-full rounded-lg border border-slate-300 p-3 text-sm text-slate-900"
            />
          </div>

          {/* Formal Property Schedule */}
          <div className="rounded-xl border border-slate-200 bg-[#FAFBFC] p-4 space-y-3">
            <p className="text-xs font-bold text-slate-900">
              Formal Property Schedule (Required for Leave &amp; License / Lease Drafting)
            </p>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="sched-cts" className="block text-xs font-medium text-slate-700">
                  CTS / Survey / Khata / Flat No.
                </label>
                <input
                  id="sched-cts"
                  type="text"
                  value={surveyOrCtsNumber}
                  onChange={(e) => setSurveyOrCtsNumber(e.target.value)}
                  placeholder="e.g. CTS No. 412 · Flat 502"
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 font-mono text-xs text-slate-900"
                />
              </div>
              <div>
                <label htmlFor="sched-soc" className="block text-xs font-medium text-slate-700">
                  Housing Society / Building Name
                </label>
                <input
                  id="sched-soc"
                  type="text"
                  value={societyOrBuildingName}
                  onChange={(e) => setSocietyOrBuildingName(e.target.value)}
                  placeholder="e.g. Palm Grove CHS Ltd."
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-900"
                />
              </div>
              <div>
                <label htmlFor="sched-ward" className="block text-xs font-medium text-slate-700">
                  Municipal Ward / PIN Code
                </label>
                <input
                  id="sched-ward"
                  type="text"
                  value={municipalWardOrPin}
                  onChange={(e) => setMunicipalWardOrPin(e.target.value)}
                  placeholder="e.g. Ward 80 · 560038"
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-900"
                />
              </div>
              <div>
                <label htmlFor="sched-park" className="block text-xs font-medium text-slate-700">
                  Parking Slot Reference
                </label>
                <input
                  id="sched-park"
                  type="text"
                  value={parkingSlot}
                  onChange={(e) => setParkingSlot(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-900"
                />
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="sched-bound" className="block text-xs font-medium text-slate-700">
                  4-Direction Boundaries (North / South / East / West)
                </label>
                <input
                  id="sched-bound"
                  type="text"
                  value={boundaries}
                  onChange={(e) => setBoundaries(e.target.value)}
                  placeholder="North: Main Cross Rd · South: Garden · East: Plot 12 · West: Lift Lobby"
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-900"
                />
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="sched-fix" className="block text-xs font-medium text-slate-700">
                  Fixtures &amp; Appliances Inventory (Annexure-B)
                </label>
                <input
                  id="sched-fix"
                  type="text"
                  value={fixturesInventory}
                  onChange={(e) => setFixturesInventory(e.target.value)}
                  placeholder="e.g. 2 Split ACs, 4 Ceiling Fans, Modular Chimney, 2 Wardrobes"
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-900"
                />
              </div>
            </div>
          </div>

          <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-4">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-bold text-slate-900">
                Mandatory Owner Compliance List (Read &amp; Check All 3 Items)
              </p>
              <span className="font-mono text-[11px] font-semibold text-blue-900">
                {3 - publishChecklistGate.remainingCount}/3 checked
              </span>
            </div>

            <label className="flex items-start gap-2.5 text-xs text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={isNRIProperty}
                onChange={(e) => setIsNRIProperty(e.target.checked)}
                className="mt-0.5 h-4 w-4 rounded border-slate-300 text-blue-900"
              />
              <span>
                <strong>Optional NRI Owner Status:</strong> I reside outside India (NRI / OCI owner)
                and require FEMA NRO account &amp; Section 195 TDS / Section 197 LDC guidance.
              </span>
            </label>

            <label className="flex items-start gap-2.5 text-xs text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={antiBrokerDeclared}
                onChange={(e) => setAntiBrokerDeclared(e.target.checked)}
                className="mt-0.5 h-4 w-4 rounded border-slate-300 text-blue-900"
              />
              <span>
                <strong>1. Mandatory Anti-Broker Declaration:</strong> I affirm I am the direct
                owner/manager and NOT a real estate broker or pooling agent. Fake or broker listings
                are permanently removed.
              </span>
            </label>

            <label className="flex items-start gap-2.5 text-xs text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={scheduleAccurateDeclared}
                onChange={(e) => setScheduleAccurateDeclared(e.target.checked)}
                className="mt-0.5 h-4 w-4 rounded border-slate-300 text-blue-900"
              />
              <span>
                <strong>2. Property Schedule &amp; CTS Accuracy:</strong> The CTS/Survey/Khata
                reference, 4-direction boundaries, carpet area, and Annexure-B fixtures listed above
                are accurate for physical Leave &amp; License drafting.
              </span>
            </label>

            <label className="flex items-start gap-2.5 text-xs text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={nonEscrowPolicyDeclared}
                onChange={(e) => setNonEscrowPolicyDeclared(e.target.checked)}
                className="mt-0.5 h-4 w-4 rounded border-slate-300 text-blue-900"
              />
              <span>
                <strong>3. Non-Escrow, Terms &amp; DPDP Consent:</strong> I acknowledge rent and
                security deposits settle directly with the tenant (zero platform escrow) and accept
                DPDP publication governance.
              </span>
            </label>
          </div>

          {error && (
            <div role="alert" className="rounded-lg border border-red-200 bg-red-50 p-3 text-xs font-medium text-red-800">
              {error}
            </div>
          )}

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-300 px-4 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={!publishChecklistGate.ready}
              className="rounded-lg bg-blue-900 px-5 py-2.5 text-xs font-semibold text-white hover:bg-blue-800 disabled:cursor-not-allowed disabled:bg-slate-300 disabled:text-slate-600 cursor-pointer"
            >
              {publishChecklistGate.ready
                ? 'Publish Direct Property'
                : `Check All 3 Items to Publish (${publishChecklistGate.remainingCount} left)`}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
