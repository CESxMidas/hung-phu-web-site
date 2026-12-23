'use client';

import { ExternalLink, MapPin } from 'lucide-react';
import { useState } from 'react';

interface LazyGoogleMapProps {
  embedUrl: string;
  iframeTitle: string;
  address: string;
  loadButtonLabel: string;
  facadeHint: string;
  directionsCta?: string;
  externalMapUrl?: string | null;
}

export function LazyGoogleMap({
  embedUrl,
  iframeTitle,
  address,
  loadButtonLabel,
  facadeHint,
  directionsCta,
  externalMapUrl,
}: LazyGoogleMapProps) {
  const [loaded, setLoaded] = useState(false);

  return (
    <div
      data-testid="google-map-container"
      className="relative aspect-[4/3] w-full overflow-hidden rounded-2xl border border-brand-primary/15 bg-surface sm:aspect-[16/10]"
    >
      {loaded ? (
        <iframe
          src={embedUrl}
          title={iframeTitle}
          loading="lazy"
          referrerPolicy="no-referrer-when-downgrade"
          className="h-full w-full border-0"
        />
      ) : (
        <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-surface via-surface-soft to-brand-primary/10 p-6 text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-primary/10 text-brand-primary">
            <MapPin className="h-6 w-6" aria-hidden="true" />
          </div>

          <p className="mt-3 max-w-md text-sm font-semibold leading-snug text-brand-primary sm:text-base">
            {address}
          </p>
          <p className="mt-1.5 max-w-md text-xs leading-relaxed text-text-main/80 sm:text-sm">
            {facadeHint}
          </p>

          <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => setLoaded(true)}
              className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-xl bg-brand-primary px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-brand-primary/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-primary"
            >
              <MapPin className="h-4 w-4" aria-hidden="true" />
              <span>{loadButtonLabel}</span>
            </button>

            {externalMapUrl && directionsCta ? (
              <a
                href={externalMapUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-brand-primary/25 bg-surface px-4 py-2.5 text-sm font-semibold text-brand-primary transition-colors hover:bg-surface-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-primary"
              >
                <span>{directionsCta}</span>
                <ExternalLink className="h-4 w-4" aria-hidden="true" />
              </a>
            ) : null}
          </div>
        </div>
      )}
    </div>
  );
}
