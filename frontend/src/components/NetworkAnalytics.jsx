import React from 'react';
import { BarChart3, Building, Phone, Mail, Globe, Users } from 'lucide-react';

export default function NetworkAnalytics({ contacts }) {
  const total = contacts.length;

  const withEmail = contacts.filter((c) => Boolean(c.email)).length;
  const withPhone = contacts.filter((c) => Boolean(c.phone)).length;
  const withWebsite = contacts.filter((c) => Boolean(c.website)).length;
  const withCompany = contacts.filter((c) => Boolean(c.company)).length;

  const emailPct = total > 0 ? Math.round((withEmail / total) * 100) : 0;
  const phonePct = total > 0 ? Math.round((withPhone / total) * 100) : 0;
  const websitePct = total > 0 ? Math.round((withWebsite / total) * 100) : 0;
  const companyPct = total > 0 ? Math.round((withCompany / total) * 100) : 0;

  const companyMap = {};
  contacts.forEach((c) => {
    if (c.company) {
      companyMap[c.company] = (companyMap[c.company] || 0) + 1;
    }
  });

  const sortedCompanies = Object.entries(companyMap)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 8);

  return (
    <div className="space-y-6">
      {/* Unified Header + KPI Strip */}
      <section className="exec-surface rounded-2xl overflow-hidden">
        <div className="p-6 border-b border-[#E6E2DC] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-xl bg-[#FDF2F4] border border-[#F2CCD5] text-[#7F1D3A] flex items-center justify-center shrink-0">
              <BarChart3 className="w-5 h-5" />
            </div>
            <div>
              <h1 className="font-serif-brand text-2xl font-bold text-[#18181B] tracking-tight">
                Network Analytics
              </h1>
              <p className="text-xs text-[#57534E] mt-0.5">
                Organization distribution and data completeness across your active contact directory.
              </p>
            </div>
          </div>

          {/* Harmonized warm-stone Live Metrics badge with refined pine dot */}
          <span className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-medium bg-[#FAF9F6] text-[#18181B] border border-[#E6E2DC] self-start sm:self-auto">
            <span className="w-2 h-2 rounded-full bg-[#2F6B4F] ring-2 ring-[#2F6B4F]/20" />
            <span>Live Directory Metrics</span>
          </span>
        </div>

        {/* Connected Segmented 4-Column KPI Row */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-[#E6E2DC] bg-white">
          <div className="p-5 space-y-1.5">
            <div className="flex items-center justify-between text-[#78716C] text-[11px] font-semibold uppercase tracking-[0.08em]">
              <span>Total Contacts</span>
              <Users className="w-4 h-4 text-[#7F1D3A]" />
            </div>
            <p className="text-3xl font-bold text-[#18181B] font-mono">{total}</p>
            <p className="text-xs text-[#78716C]">Stored in active ledger</p>
          </div>

          <div className="p-5 space-y-1.5">
            <div className="flex items-center justify-between text-[#78716C] text-[11px] font-semibold uppercase tracking-[0.08em]">
              <span>Email Coverage</span>
              <Mail className="w-4 h-4 text-[#57534E]" />
            </div>
            <p className="text-3xl font-bold text-[#18181B] font-mono">{emailPct}%</p>
            <p className="text-xs text-[#57534E]">
              {withEmail} of {total} contacts
            </p>
          </div>

          <div className="p-5 space-y-1.5">
            <div className="flex items-center justify-between text-[#78716C] text-[11px] font-semibold uppercase tracking-[0.08em]">
              <span>Phone Coverage</span>
              <Phone className="w-4 h-4 text-[#57534E]" />
            </div>
            <p className="text-3xl font-bold text-[#18181B] font-mono">{phonePct}%</p>
            <p className="text-xs text-[#57534E]">
              {withPhone} of {total} contacts
            </p>
          </div>

          <div className="p-5 space-y-1.5">
            <div className="flex items-center justify-between text-[#78716C] text-[11px] font-semibold uppercase tracking-[0.08em]">
              <span>Website Links</span>
              <Globe className="w-4 h-4 text-[#57534E]" />
            </div>
            <p className="text-3xl font-bold text-[#18181B] font-mono">{websitePct}%</p>
            <p className="text-xs text-[#57534E]">
              {withWebsite} of {total} contacts
            </p>
          </div>
        </div>
      </section>

      {/* Breakdown Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Top Organizations */}
        <div className="exec-surface rounded-2xl p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-[#E6E2DC] pb-3.5">
            <h2 className="font-serif-brand font-bold text-[#18181B] text-base flex items-center gap-2">
              <Building className="w-4 h-4 text-[#7F1D3A]" />
              <span>Top Organizations</span>
            </h2>
            <span className="text-xs font-medium text-[#78716C]">
              {Object.keys(companyMap).length} companies
            </span>
          </div>

          <div className="space-y-2.5">
            {sortedCompanies.length > 0 ? (
              sortedCompanies.map(([comp, count], idx) => (
                <div
                  key={comp}
                  className="flex items-center justify-between p-3 rounded-xl bg-[#FAF9F6] border border-[#E6E2DC]"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="w-6 h-6 rounded-md bg-white border border-[#E6E2DC] text-[#57534E] font-mono font-semibold text-xs flex items-center justify-center shrink-0">
                      {idx + 1}
                    </span>
                    <span className="font-semibold text-[#18181B] text-sm truncate">{comp}</span>
                  </div>
                  <span className="px-2.5 py-0.5 rounded-md bg-white border border-[#E6E2DC] text-[#7F1D3A] text-xs font-mono font-semibold shrink-0">
                    {count} {count === 1 ? 'contact' : 'contacts'}
                  </span>
                </div>
              ))
            ) : (
              <p className="text-xs text-[#78716C] py-8 text-center">
                No organizations recorded yet.
              </p>
            )}
          </div>
        </div>

        {/* Data Completeness */}
        <div className="exec-surface rounded-2xl p-6 space-y-5">
          <div className="border-b border-[#E6E2DC] pb-3.5">
            <h2 className="font-serif-brand font-bold text-[#18181B] text-base">
              Record Completeness
            </h2>
          </div>

          <div className="space-y-5 pt-1">
            {[
              { label: 'Organization Name', pct: companyPct, color: '#7F1D3A' },
              { label: 'Work Email Address', pct: emailPct, color: '#2F6B4F' },
              { label: 'Direct Phone Number', pct: phonePct, color: '#18181B' },
              { label: 'Company Website', pct: websitePct, color: '#78716C' },
            ].map((row) => (
              <div key={row.label} className="space-y-1.5">
                <div className="flex justify-between text-xs">
                  <span className="font-medium text-[#57534E]">{row.label}</span>
                  <span className="font-mono font-semibold text-[#18181B]">{row.pct}%</span>
                </div>
                <div className="w-full h-2 bg-[#F0EDE6] rounded-full overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-500"
                    style={{ width: `${row.pct}%`, backgroundColor: row.color }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
