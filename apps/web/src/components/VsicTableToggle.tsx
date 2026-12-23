'use client';

import { ChevronDown } from 'lucide-react';
import { type ReactNode, useState } from 'react';

interface VsicTableToggleProps {
  label: string;
  controlsId: string;
  children: ReactNode;
}

export function VsicTableToggle({ label, controlsId, children }: VsicTableToggleProps) {
  const [expanded, setExpanded] = useState(false);

  return (
    <div className="mt-6">
      <button
        type="button"
        onClick={() => setExpanded((prev) => !prev)}
        aria-expanded={expanded}
        aria-controls={controlsId}
        className="inline-flex min-h-11 cursor-pointer items-center gap-2.5 rounded-xl border border-brand-primary/25 bg-surface px-5 py-2.5 text-sm font-semibold text-brand-primary shadow-xs transition-colors hover:bg-surface-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-primary"
      >
        <span>{label}</span>
        <ChevronDown
          className={`h-4 w-4 transition-transform duration-200 motion-reduce:transition-none ${
            expanded ? 'rotate-180' : ''
          }`}
          aria-hidden="true"
        />
      </button>

      {expanded ? (
        <div
          id={controlsId}
          className="mt-5 overflow-hidden rounded-2xl border border-brand-primary/18 bg-surface shadow-xs"
        >
          {children}
        </div>
      ) : null}
    </div>
  );
}
