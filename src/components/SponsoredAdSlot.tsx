import React, { useState } from 'react';
import { ExternalLink, Megaphone } from 'lucide-react';
import type { AdPlacement, AdvertiserAd } from '../types/domain';
import { isSafeHttpUrl } from '../utils/platformLogic';

interface SponsoredAdSlotProps {
  placement: AdPlacement;
  ads: AdvertiserAd[];
  onOpenBusinessContact?: () => void;
}

export const SponsoredAdSlot: React.FC<SponsoredAdSlotProps> = ({
  placement,
  ads,
  onOpenBusinessContact,
}) => {
  const [failedImageIds, setFailedImageIds] = useState<Record<string, boolean>>({});
  const matching = ads.filter(
    (ad) => ad.active && ad.placement === placement && isSafeHttpUrl(ad.targetUrl)
  );

  if (matching.length === 0) return null;

  return (
    <aside
      aria-label="Sponsored partner placement"
      data-testid={`sponsored-ad-slot-${placement}`}
      className="space-y-3"
    >
      {matching.map((ad) => {
        const showImage = ad.imageUrl && isSafeHttpUrl(ad.imageUrl) && !failedImageIds[ad.id];
        return (
          <div
            key={ad.id}
            className="flex flex-col justify-between gap-4 rounded-xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-center"
          >
            <div className="flex items-start gap-3.5">
              {showImage ? (
                <img
                  src={ad.imageUrl}
                  alt={ad.advertiserName}
                  referrerPolicy="no-referrer"
                  onError={() =>
                    setFailedImageIds((prev) => ({ ...prev, [ad.id]: true }))
                  }
                  className="h-14 w-20 shrink-0 rounded-lg border border-slate-200 object-cover"
                />
              ) : (
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-700">
                  <Megaphone className="h-5 w-5" aria-hidden="true" />
                </div>
              )}
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                  Sponsored Partner · {ad.advertiserName}
                </p>
                <p className="mt-0.5 font-display text-sm font-bold text-slate-900">
                  {ad.headline}
                </p>
                <p className="mt-0.5 text-xs leading-relaxed text-slate-600">{ad.description}</p>
              </div>
            </div>

            <div className="flex flex-col items-start gap-1.5 sm:items-end shrink-0">
              <a
                href={ad.targetUrl}
                target="_blank"
                rel="noopener noreferrer sponsored"
                className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800 whitespace-nowrap"
              >
                <span>{ad.ctaLabel || 'Visit Partner'}</span>
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
              {onOpenBusinessContact && (
                <button
                  type="button"
                  onClick={onOpenBusinessContact}
                  className="text-[11px] font-medium text-slate-500 underline-offset-2 hover:text-blue-900 hover:underline cursor-pointer"
                >
                  Advertise or sponsor with us
                </button>
              )}
            </div>
          </div>
        );
      })}
    </aside>
  );
};
