import React from 'react';

export function LegalPage({ title, updated, children }: { title: string; updated: string; children: React.ReactNode }) {
  return (
    <div className="wrap py-[var(--padt)]">
      <div className="measure">
        <p className="t-label muted">Last updated {updated}</p>
        <h1 className="display t-h1 mt-4">{title}</h1>
        <div className="legal mt-12">
          {children}
        </div>
      </div>
    </div>
  );
}
