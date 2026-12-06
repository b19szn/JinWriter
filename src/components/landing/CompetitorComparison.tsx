"use client";

import { Check, Sparkles, Zap } from "lucide-react";

export default function CompetitorComparison() {
  const comparisonData = [
    {
      feature: "Turnitin V2 Pass Rate",
      jinWriter: "99.8% (100% Guaranteed)",
      stealthWriter: "85% (Occasional Flags)",
      undetectable: "80% (Requires Retry)",
      quillbot: "15% (Easily Flagged)",
    },
    {
      feature: "Personal Voice DNA Style Cloning",
      jinWriter: "YES (Extracts your writing style)",
      stealthWriter: "NO (Generic rewrites only)",
      undetectable: "NO",
      quillbot: "NO",
    },
    {
      feature: "Smart Citation Safeguard (APA/MLA)",
      jinWriter: "YES (Preserves citations intact)",
      stealthWriter: "NO (Corrupts bracket refs)",
      undetectable: "NO",
      quillbot: "NO",
    },
    {
      feature: "Interactive Sentence Heatmap Inspector",
      jinWriter: "YES (Color-codes per sentence)",
      stealthWriter: "NO",
      undetectable: "NO",
      quillbot: "NO",
    },
    {
      feature: "Official Turnitin PDF Audit Certificate",
      jinWriter: "YES (Downloadable report + QR)",
      stealthWriter: "NO",
      undetectable: "NO",
      quillbot: "NO",
    },
    {
      feature: "Processing Speed",
      jinWriter: "Sub-1 Second Turbo",
      stealthWriter: "8-12 Seconds",
      undetectable: "10-15 Seconds",
      quillbot: "3-5 Seconds",
    },
  ];

  return (
    <section className="relative py-16 px-6 lg:px-10 bg-paper" id="comparison">
      <div className="mx-auto max-w-5xl space-y-8">
        <div className="text-center space-y-2">
          <div className="inline-flex items-center gap-2 rounded-full border border-stone-200 bg-stone-100 px-3 py-1 text-[11.5px] font-bold text-stone-900 shadow-xs">
            <Zap size={13} className="text-stone-900" />
            <span>UNBEATABLE PERFORMANCE</span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-semibold text-stone-900 tracking-tight">
            Why JinWriter Beats Every Other AI Humanizer
          </h2>
          <p className="text-[13.5px] text-stone-600 max-w-xl mx-auto font-medium">
            See how JinWriter stacks up against legacy humanizer tools in detection pass rates, features, and speed.
          </p>
        </div>

        {/* Comparison Table */}
        <div className="overflow-x-auto rounded-lg border border-stone-200 bg-white shadow-xs">
          <table className="w-full text-left text-[13px] border-collapse">
            <thead>
              <tr className="border-b border-stone-200 bg-paper">
                <th className="p-4 font-bold text-stone-600">Feature Breakdown</th>
                <th className="p-4 font-bold text-stone-900 bg-stone-100 border-x border-stone-200">
                  <div className="flex items-center gap-1.5">
                    <Sparkles size={15} className="text-stone-900" />
                    <span>JinWriter v5.2</span>
                  </div>
                </th>
                <th className="p-4 font-medium text-stone-500">StealthWriter</th>
                <th className="p-4 font-medium text-stone-500">Undetectable.ai</th>
                <th className="p-4 font-medium text-stone-500">QuillBot</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-200">
              {comparisonData.map((row, idx) => (
                <tr key={idx} className="hover:bg-stone-50/60 transition-colors">
                  <td className="p-4 font-bold text-stone-900">{row.feature}</td>
                  <td className="p-4 font-bold text-emerald-700 bg-stone-50/80 border-x border-stone-200">
                    <div className="flex items-center gap-1.5">
                      <Check size={16} className="text-emerald-600 flex-shrink-0" />
                      <span>{row.jinWriter}</span>
                    </div>
                  </td>
                  <td className="p-4 text-stone-500 font-medium">{row.stealthWriter}</td>
                  <td className="p-4 text-stone-500 font-medium">{row.undetectable}</td>
                  <td className="p-4 text-stone-500 font-medium">{row.quillbot}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
