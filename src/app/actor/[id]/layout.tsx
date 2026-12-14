import React from "react";

export default function ActorLayout({
  children,
  awards,
  social,
  similar,
}: {
  children: React.ReactNode;
  awards: React.ReactNode;
  social: React.ReactNode;
  similar: React.ReactNode;
}) {
  return (
    <div className="container mx-auto px-4 py-8 space-y-8 overflow-x-hidden">
      {children}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="min-w-0" data-testid="parallel-slot-awards">{awards}</div>
        <div className="min-w-0" data-testid="parallel-slot-social">{social}</div>
        <div className="min-w-0" data-testid="parallel-slot-similar">{similar}</div>
      </div>
    </div>
  );
}
