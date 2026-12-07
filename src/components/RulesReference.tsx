import React, { useState } from 'react';
import { Search } from 'lucide-react';
import { RuleEntry, RULES_DATA } from '../data/rules';

const CATEGORIES: ('Alle' | RuleEntry['category'])[] = [
  'Alle',
  'Zustände',
  'Kampf & Aktionen',
  'Proben & SG',
  'Rast, Licht & Reise',
];

export const RulesReference: React.FC = () => {
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<'Alle' | RuleEntry['category']>('Alle');

  const filtered = RULES_DATA.filter((rule) => {
    const q = search.trim().toLowerCase();
    const matchesCat = category === 'Alle' || rule.category === category;
    const matchesQ =
      !q ||
      rule.title.toLowerCase().includes(q) ||
      rule.summary.toLowerCase().includes(q) ||
      rule.details.some((d) => d.toLowerCase().includes(q));
    return matchesCat && matchesQ;
  });

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-800 bg-[#161B22] p-4">
        <div className="flex flex-wrap items-center gap-1.5">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`h-9 rounded-lg px-3 text-xs font-medium transition-colors whitespace-nowrap ${
                category === cat
                  ? 'bg-[#D4A14B] font-semibold text-[#0D1015]'
                  : 'bg-[#0D1015] text-slate-300 hover:bg-slate-800'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-500" />
          <input
            type="text"
            placeholder="Regel, Zustand oder Begriff suchen..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="h-9 w-full rounded-lg border border-slate-700 bg-[#0D1015] pl-9 pr-3 text-xs text-white focus:border-[#D4A14B] focus:outline-none"
          />
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-800 p-12 text-center text-sm text-slate-400">
          Kein Regeleintrag gefunden für „{search}“.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {filtered.map((rule) => (
            <article
              key={rule.id}
              className="flex flex-col gap-3 rounded-xl border border-slate-800 bg-[#161B22] p-5"
            >
              <div>
                <div className="text-xs text-[#D4A14B]">{rule.category}</div>
                <h3 className="mt-0.5 font-display text-lg font-semibold text-white">
                  {rule.title}
                </h3>
                <p className="mt-1 text-xs text-slate-400">{rule.summary}</p>
              </div>

              <ul className="space-y-1.5 border-t border-slate-800 pt-3 text-xs leading-relaxed text-slate-200">
                {rule.details.map((line, i) => (
                  <li key={i} className="flex gap-2">
                    <span className="text-[#D4A14B]" aria-hidden="true">
                      •
                    </span>
                    <span>{line}</span>
                  </li>
                ))}
              </ul>

              {rule.table && (
                <div className="overflow-hidden rounded-lg border border-slate-800 bg-[#0D1015]">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-slate-800 text-slate-400">
                        {rule.table.cols.map((col) => (
                          <th key={col} className="px-3 py-2 font-semibold">
                            {col}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/70">
                      {rule.table.rows.map((row, rIdx) => (
                        <tr key={rIdx}>
                          {row.map((cell, cIdx) => (
                            <td
                              key={cIdx}
                              className={`px-3 py-1.5 ${
                                cIdx === 0
                                  ? 'font-medium text-white'
                                  : 'font-mono-num text-slate-300'
                              }`}
                            >
                              {cell}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </article>
          ))}
        </div>
      )}
    </div>
  );
};
