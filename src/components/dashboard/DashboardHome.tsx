"use client";

import Link from "next/link";
import {
  PenLine,
  ScanSearch,
  Sparkles,
  ArrowRight,
  Zap,
  ShieldCheck,
  Flame,
  CheckCircle2,
  TrendingUp,
  FileText,
  Copy,
  Clock,
  ExternalLink,
  Sliders,
  Award,
  Puzzle,
  Crown,
  Check,
  Activity,
  Cpu,
  Fingerprint,
  Radio,
  Layers
} from "lucide-react";
import { useState } from "react";
import AuditCertificateModal from "./AuditCertificateModal";
import PricingModal from "../pricing/PricingModal";
import ChromeExtensionWidget from "../extension/ChromeExtensionWidget";
import CompetitorComparison from "../landing/CompetitorComparison";

export default function DashboardHome() {
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [certModalOpen, setCertModalOpen] = useState(false);
  const [pricingModalOpen, setPricingModalOpen] = useState(false);
  const [chromeModalOpen, setChromeModalOpen] = useState(false);
  const [selectedPersona, setSelectedPersona] = useState("academic");

  const handleCopy = (id: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const personas = [
    { id: "academic", name: "Academic Titan", grade: "99% Pass", tone: "Analytical & Scholarly", icon: "🏛️", desc: "Optimized for thesis papers, journal submissions, and university essays." },
    { id: "executive", name: "Executive Brief", grade: "99.4% Pass", tone: "Crisp & Concise", icon: "💼", desc: "Designed for business memos, pitch decks, and investor reports." },
    { id: "storyteller", name: "Creative Narrative", grade: "98.9% Pass", tone: "Vivid & Expressive", icon: "🎨", desc: "Adds literary burstiness, idiomatic nuances, and rich storytelling flow." },
    { id: "conversational", name: "Casual Nomad", grade: "99.8% Pass", tone: "Fluid & Natural", icon: "💬", desc: "Mimics natural conversational speech patterns and human blogging style." },
  ];

  const recentDocs = [
    {
      id: "doc-1",
      title: "Cognitive Benefits of Physical Exercise",
      type: "Humanized",
      score: "99.2% Human",
      words: 420,
      time: "10 mins ago",
      snippet: "Consistent exercise significantly improves cognitive function over time by promoting neuroplasticity...",
      badgeColor: "bg-emerald-400/15 border-emerald-400/30 text-emerald-300"
    },
    {
      id: "doc-2",
      title: "AI Ethics and Machine Learning Essay",
      type: "Scanned",
      score: "98% AI Flagged",
      words: 850,
      time: "2 hours ago",
      snippet: "It is important to note that these findings have significant implications for the field of ethics...",
      badgeColor: "bg-rose-500/15 border-rose-500/30 text-rose-300"
    },
    {
      id: "doc-3",
      title: "SaaS Product Launch Email Sequence",
      type: "Generated & Humanized",
      score: "99.8% Human",
      words: 310,
      time: "Yesterday",
      snippet: "We are thrilled to announce our latest platform upgrade designed to streamline your daily workflow...",
      badgeColor: "bg-ink-400/15 border-ink-400/30 text-ink-300"
    }
  ];

  return (
    <div className="flex-1 overflow-y-auto p-6 lg:p-8 space-y-8 bg-stone-50">
      {/* Cyber Neural Command Banner */}
      <div className="relative overflow-hidden rounded-xl border border-stone-200 bg-white p-6 lg:p-8 shadow-sm">
        {/* Glow ambient background lights */}
        <div className="absolute top-0 right-0 -mt-16 -mr-16 w-96 h-96 bg-gradient-to-br from-ink-600/25 via-ink-500/20 to-transparent rounded-full blur-3xl pointer-events-none animate-pulse-glow" />
        <div className="absolute bottom-0 left-1/4 -mb-16 w-80 h-80 bg-gradient-to-tr from-ink-600/15 to-transparent rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
          <div className="space-y-3.5 max-w-2xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-ink-200 bg-ink-50 px-4 py-1 text-[11.5px] font-extrabold text-ink-700 shadow-sm backdrop-blur-md">
              <Radio size={13} className="text-ink-500 animate-pulse" />
              <span>JIN LABS NEURAL MATRIX v5.2 • UNDETECTABLE ENGINE</span>
            </div>
            <h1 className="text-2xl sm:text-3xl lg:text-4xl font-semibold text-stone-900 tracking-tight font-heading">
              Welcome back, Shezan <span className="inline-block animate-bounce">⚡</span>
            </h1>
            <p className="text-[14.5px] leading-relaxed text-stone-600">
              Transform ChatGPT, Claude, and Gemini text into 100% natural human writing. Bypass Turnitin, GPTZero, and CopyLeaks with Persona DNA.
            </p>
          </div>

          <div className="flex items-center gap-3 flex-wrap">
            <button
              onClick={() => setPricingModalOpen(true)}
              className="btn-hover inline-flex items-center gap-2 rounded-lg bg-gradient-to-r from-amber-400 via-amber-500 to-orange-500 px-5 py-3 text-[13.5px] font-extrabold text-black shadow-lg shadow-amber-500/25 transition-all"
            >
              <Crown size={17} />
              <span>Upgrade Plan</span>
            </button>

            <button
              onClick={() => setCertModalOpen(true)}
              className="btn-hover inline-flex items-center gap-2 rounded-lg border border-ink-200 bg-ink-50 px-4.5 py-3 text-[13.5px] font-bold text-ink-700 hover:bg-ink-100 transition-all shadow-sm"
            >
              <Award size={17} />
              <span>Audit Certificate</span>
            </button>

            <button
              onClick={() => setChromeModalOpen(true)}
              className="btn-hover inline-flex items-center gap-2 rounded-lg border border-ink-200 bg-ink-50 px-4.5 py-3 text-[13.5px] font-bold text-ink-700 hover:bg-ink-100 transition-all shadow-sm"
            >
              <Puzzle size={17} />
              <span>Extension Hub</span>
            </button>
          </div>
        </div>

        {/* Live Metrics Grid */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mt-8 pt-6 border-t border-stone-200">
          <div className="rounded-lg border border-stone-200 bg-stone-50 p-4.5 shadow-sm">
            <div className="flex items-center justify-between text-stone-500 mb-1.5">
              <span className="text-[12px] font-extrabold text-stone-600">Words Humanized</span>
              <div className="p-1.5 rounded-md bg-ink-100 text-ink-600">
                <FileText size={15} />
              </div>
            </div>
            <div className="text-2xl font-semibold text-stone-900 font-heading">
              14,250 <span className="text-[12px] font-normal text-stone-500">/ 50k</span>
            </div>
            <div className="mt-2.5 h-2 w-full rounded-full bg-stone-200 overflow-hidden p-0.5 border border-stone-300">
              <div className="h-full rounded-full bg-gradient-to-r from-ink-500 to-ink-500" style={{ width: "28.5%" }} />
            </div>
          </div>

          <div className="rounded-lg border border-stone-200 bg-stone-50 p-4.5 shadow-sm">
            <div className="flex items-center justify-between text-stone-500 mb-1.5">
              <span className="text-[12px] font-extrabold text-stone-600">Avg Bypass Rate</span>
              <div className="p-1.5 rounded-md bg-ink-100 text-ink-600">
                <TrendingUp size={15} />
              </div>
            </div>
            <div className="text-2xl font-semibold text-ink-600 font-heading">99.4%</div>
            <p className="text-[11px] text-stone-600 mt-1 flex items-center gap-1 font-semibold">
              <CheckCircle2 size={11} className="text-ink-500" /> Turnitin & GPTZero Safe
            </p>
          </div>

          <div className="rounded-lg border border-stone-200 bg-stone-50 p-4.5 shadow-sm">
            <div className="flex items-center justify-between text-stone-500 mb-1.5">
              <span className="text-[12px] font-extrabold text-stone-600">Detection Shield</span>
              <div className="p-1.5 rounded-md bg-emerald-100 text-emerald-600">
                <ShieldCheck size={15} />
              </div>
            </div>
            <div className="text-2xl font-semibold text-stone-900 font-heading">100% Protected</div>
            <p className="text-[11px] text-emerald-600 mt-1 flex items-center gap-1 font-bold">
              <CheckCircle2 size={11} /> 0% Plagiarism Risk
            </p>
          </div>

          <div className="rounded-lg border border-stone-200 bg-stone-50 p-4.5 shadow-sm">
            <div className="flex items-center justify-between text-stone-500 mb-1.5">
              <span className="text-[12px] font-extrabold text-stone-600">Active Streak</span>
              <div className="p-1.5 rounded-md bg-ink-100 text-ink-600">
                <Flame size={15} />
              </div>
            </div>
            <div className="text-2xl font-semibold text-stone-900 font-heading">7 Days 🔥</div>
            <p className="text-[11px] text-stone-500 mt-1">Titan Tier Active</p>
          </div>
        </div>
      </div>

      {/* Signature Persona DNA Matrix Dial */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-xl font-semibold text-stone-900 tracking-tight font-heading flex items-center gap-2">
              <Fingerprint size={20} className="text-ink-500" />
              <span>Persona DNA Selector</span>
            </h2>
            <p className="text-[13px] text-stone-500">Select a human writing persona to align syntax, burstiness, and formality.</p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {personas.map((p) => {
            const isSelected = selectedPersona === p.id;
            return (
              <div
                key={p.id}
                onClick={() => setSelectedPersona(p.id)}
                className={`group cursor-pointer rounded-xl p-5 border transition-all duration-300 flex flex-col justify-between ${
                  isSelected
                    ? "border-ink-300 bg-ink-50 shadow-sm"
                    : "border-stone-200 bg-white hover:border-ink-200 hover:bg-stone-50"
                }`}
              >
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-2xl">{p.icon}</span>
                    <span className={`text-[10.5px] font-extrabold px-2.5 py-0.5 rounded-full border ${
                      isSelected
                        ? "bg-ink-100 border-ink-200 text-ink-700"
                        : "bg-stone-100 border-stone-200 text-stone-600"
                    }`}>
                      {p.grade}
                    </span>
                  </div>

                  <h3 className={`text-base font-bold transition-colors font-heading ${isSelected ? "text-ink-700" : "text-stone-900 group-hover:text-ink-700"}`}>
                    {p.name}
                  </h3>
                  <p className="text-[11.5px] font-semibold text-stone-500 mt-0.5">{p.tone}</p>
                  <p className="text-[12.5px] text-stone-600 mt-2.5 leading-relaxed">{p.desc}</p>
                </div>

                <div className="mt-4 pt-3 border-t border-stone-200 flex items-center justify-between text-[11.5px] font-bold">
                  <span className={isSelected ? "text-ink-600" : "text-stone-500"}>
                    {isSelected ? "Active Persona" : "Click to Activate"}
                  </span>
                  <ArrowRight size={14} className={`transition-transform ${isSelected ? "text-ink-600 translate-x-1" : "text-stone-400 group-hover:translate-x-1"}`} />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Featured Command Modules Grid */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-xl font-semibold text-stone-900 tracking-tight font-heading">Jin Command Modules</h2>
            <p className="text-[13px] text-stone-500">Launch a dedicated studio module to transform copy, scan AI detection, or purge watermarks.</p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Jin Text Humanizer Studio Card */}
          <div className="group relative rounded-xl border border-stone-200 bg-white p-6 transition-all duration-300 hover:border-ink-300 hover:shadow-md flex flex-col justify-between shadow-sm">
            <div className="absolute top-0 right-0 left-0 h-1.5 bg-gradient-to-r from-ink-500 to-ink-600 rounded-t-3xl opacity-0 group-hover:opacity-100 transition-opacity" />

            <div>
              <div className="flex items-center justify-between mb-5">
                <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-ink-50 border border-ink-200 text-ink-600 group-hover:bg-ink-600 group-hover:text-white transition-all shadow-sm">
                  <PenLine size={22} />
                </div>
                <span className="inline-flex items-center gap-1 rounded-full bg-ink-50 border border-ink-200 px-3 py-1 text-[11px] font-bold text-ink-700">
                  <Sliders size={11} /> Dual-Pane Studio
                </span>
              </div>

              <h3 className="text-lg font-semibold text-stone-900 group-hover:text-ink-600 transition-colors font-heading">
                Humanizer Studio v5.2
              </h3>
              <p className="mt-2 text-[13.5px] leading-relaxed text-stone-500">
                Synchronized dual-pane editor with live sentence heatmaps, synonym popovers, and persona DNA alignment.
              </p>

              {/* Sample Output Preview Box */}
              <div className="mt-5 rounded-lg border border-stone-200 bg-stone-50 p-3.5 space-y-2.5">
                <div className="flex items-center justify-between text-[11.5px]">
                  <span className="text-stone-600 font-bold">Engine Output Preview</span>
                  <span className="text-ink-700 font-bold flex items-center gap-1 bg-ink-100 px-2 py-0.5 rounded border border-ink-200">
                    <CheckCircle2 size={11} /> 99.4% Human
                  </span>
                </div>
                <p className="text-[12.5px] text-stone-600 italic line-clamp-2 leading-relaxed">
                  "Regular physical exercise substantially improves cognitive sharpness, memory retention, and mental focus over time."
                </p>
              </div>
            </div>

            <Link
              href="/dashboard/humanizer"
              className="mt-6 inline-flex items-center justify-between w-full rounded-lg border border-ink-200 bg-ink-50 px-4.5 py-3 text-[13.5px] font-bold text-ink-700 hover:bg-ink-100 transition-all shadow-sm"
            >
              <span>Launch Studio Workspace</span>
              <ArrowRight size={16} className="group-hover:translate-x-1 transition-transform" />
            </Link>
          </div>

          {/* Deep AI Scanner Card */}
          <div className="group relative rounded-xl border border-stone-200 bg-white p-6 transition-all duration-300 hover:border-ink-300 hover:shadow-md flex flex-col justify-between shadow-sm">
            <div className="absolute top-0 right-0 left-0 h-1.5 bg-gradient-to-r from-ink-400 to-ink-400 rounded-t-3xl opacity-0 group-hover:opacity-100 transition-opacity" />

            <div>
              <div className="flex items-center justify-between mb-5">
                <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-ink-50 border border-ink-200 text-ink-600 group-hover:bg-ink-500 group-hover:text-white transition-all shadow-sm">
                  <ScanSearch size={22} />
                </div>
                <span className="inline-flex items-center gap-1 rounded-full bg-ink-50 border border-ink-200 px-3 py-1 text-[11px] font-bold text-ink-700">
                  <ShieldCheck size={11} /> 6-Engine Scanner
                </span>
              </div>

              <h3 className="text-lg font-semibold text-stone-900 group-hover:text-ink-600 transition-colors font-heading">
                Multi-Detector Radar
              </h3>
              <p className="mt-2 text-[13.5px] leading-relaxed text-stone-500">
                Audit content against Turnitin, GPTZero, CopyLeaks, ZeroGPT, CrossPlag, and Winston AI simultaneously.
              </p>

              {/* Detector Gauge Preview Box */}
              <div className="mt-5 rounded-lg border border-stone-200 bg-stone-50 p-3.5 space-y-2.5">
                <div className="flex items-center justify-between text-[11.5px]">
                  <span className="text-stone-600 font-bold">Detector Probability</span>
                  <span className="text-emerald-700 font-bold bg-emerald-100 px-2 py-0.5 rounded border border-emerald-200">
                    0% AI (Passed)
                  </span>
                </div>
                <div className="space-y-1.5">
                  <div className="flex justify-between text-[11px] text-stone-600 font-medium">
                    <span>Turnitin & GPTZero</span>
                    <span className="text-ink-600 font-bold">Passed 100%</span>
                  </div>
                  <div className="h-1.5 w-full bg-stone-200 rounded-full overflow-hidden">
                    <div className="h-full bg-ink-500 rounded-full" style={{ width: "2%" }} />
                  </div>
                </div>
              </div>
            </div>

            <Link
              href="/dashboard/ai-detector"
              className="mt-6 inline-flex items-center justify-between w-full rounded-lg border border-ink-200 bg-ink-50 px-4.5 py-3 text-[13.5px] font-bold text-ink-700 hover:bg-ink-100 transition-all shadow-sm"
            >
              <span>Launch Multi-Scanner</span>
              <ArrowRight size={16} className="group-hover:translate-x-1 transition-transform" />
            </Link>
          </div>

          {/* AI Article Generator Card */}
          <div className="group relative rounded-xl border border-stone-200 bg-white p-6 transition-all duration-300 hover:border-ink-300 hover:shadow-md flex flex-col justify-between shadow-sm">
            <div className="absolute top-0 right-0 left-0 h-1.5 bg-gradient-to-r from-ink-500 to-ink-600 rounded-t-3xl opacity-0 group-hover:opacity-100 transition-opacity" />

            <div>
              <div className="flex items-center justify-between mb-5">
                <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-ink-50 border border-ink-200 text-ink-600 group-hover:bg-ink-500 group-hover:text-white transition-all shadow-sm">
                  <Sparkles size={22} />
                </div>
                <span className="inline-flex items-center gap-1 rounded-full bg-ink-50 border border-ink-200 px-3 py-1 text-[11px] font-bold text-ink-700">
                  <Zap size={11} /> Auto-Humanized Draft
                </span>
              </div>

              <h3 className="text-lg font-semibold text-stone-900 group-hover:text-ink-600 transition-colors font-heading">
                AI Draft & Persona Writer
              </h3>
              <p className="mt-2 text-[13.5px] leading-relaxed text-stone-500">
                Draft essays, blog posts, or cold emails from scratch and auto-humanize them with customized burstiness.
              </p>

              {/* Preset Chips */}
              <div className="mt-5 rounded-lg border border-stone-200 bg-stone-50 p-3.5">
                <p className="text-[11.5px] text-stone-500 font-bold mb-2">Preset Content Generators</p>
                <div className="flex flex-wrap gap-1.5">
                  {["Academic Essay", "Blog Post", "Cold Email", "SEO Copy"].map((preset) => (
                    <span
                      key={preset}
                      className="rounded-lg border border-stone-200 bg-white px-2.5 py-1 text-[10.5px] text-stone-700 font-semibold shadow-sm"
                    >
                      {preset}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            <Link
              href="/dashboard/humanizer"
              className="mt-6 inline-flex items-center justify-between w-full rounded-lg border border-ink-200 bg-ink-50 px-4.5 py-3 text-[13.5px] font-bold text-ink-700 hover:bg-ink-100 transition-all shadow-sm"
            >
              <span>Draft & Auto-Humanize</span>
              <ArrowRight size={16} className="group-hover:translate-x-1 transition-transform" />
            </Link>
          </div>
        </div>
      </div>

      {/* Recent Activity & History Table */}
      <div className="rounded-xl border border-stone-200 bg-white p-6 lg:p-7 space-y-5 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h3 className="text-lg font-semibold text-stone-900 tracking-tight flex items-center gap-2 font-heading">
              <Clock size={18} className="text-ink-500" />
              <span>Workspace Audit Logs & Recent History</span>
            </h3>
            <p className="text-[13px] text-stone-500 mt-0.5">
              Access your recently processed documents, humanization logs, and PDF audit certificates.
            </p>
          </div>

          <Link
            href="/dashboard/humanizer"
            className="text-[13px] font-bold text-ink-600 hover:text-ink-700 flex items-center gap-1 transition-colors"
          >
            <span>Open Humanizer Studio</span>
            <ExternalLink size={13} />
          </Link>
        </div>

        <div className="divide-y divide-stone-200 border-t border-stone-200 pt-2">
          {recentDocs.map((doc) => (
            <div
              key={doc.id}
              className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 py-4 hover:bg-stone-50 px-4 rounded-lg transition-all"
            >
              <div className="space-y-1.5 min-w-0 flex-1">
                <div className="flex items-center gap-3">
                  <h4 className="text-[14px] font-bold text-stone-900 truncate">{doc.title}</h4>
                  <span className={`rounded-full px-2.5 py-0.5 text-[10.5px] font-bold border ${doc.badgeColor.replace('bg-', 'bg-').replace('text-', 'text-').replace('border-', 'border-').replace('400/15', '50').replace('400/30', '200').replace('300', '700').replace('500/15', '50').replace('500/30', '200')}`}>
                    {doc.score}
                  </span>
                </div>
                <p className="text-[12.5px] text-stone-500 line-clamp-1">{doc.snippet}</p>
              </div>

              <div className="flex items-center gap-4 text-[12px] text-stone-500 flex-shrink-0">
                <span className="font-semibold text-stone-700">{doc.words} words</span>
                <span>•</span>
                <span>{doc.time}</span>
                <button
                  onClick={() => handleCopy(doc.id, doc.snippet)}
                  className="btn-hover flex items-center gap-1.5 rounded-md border border-stone-200 bg-white px-3 py-1.5 text-[11.5px] font-semibold text-stone-600 hover:text-stone-900 hover:bg-stone-50 transition-all ml-2 shadow-sm"
                  title="Copy snippet"
                >
                  {copiedId === doc.id ? (
                    <>
                      <Check size={13} className="text-ink-600" />
                      <span className="text-ink-600 font-bold">Copied!</span>
                    </>
                  ) : (
                    <>
                      <Copy size={13} />
                      <span>Copy</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Competitor Comparison Section */}
      <CompetitorComparison />

      {/* Modals */}
      <AuditCertificateModal
        isOpen={certModalOpen}
        onClose={() => setCertModalOpen(false)}
      />
      <PricingModal
        isOpen={pricingModalOpen}
        onClose={() => setPricingModalOpen(false)}
      />
      <ChromeExtensionWidget
        isOpen={chromeModalOpen}
        onClose={() => setChromeModalOpen(false)}
      />
    </div>
  );
}


