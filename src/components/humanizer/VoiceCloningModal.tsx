"use client";

import { useState } from "react";
import { Mic, Plus, Check, Trash2, X, Sparkles } from "lucide-react";

export interface VoiceProfile {
  id: string;
  name: string;
  dna: {
    complexity: string;
    rhythm: string;
    tone: string;
    formality: string;
  };
}

interface VoiceCloningModalProps {
  isOpen: boolean;
  onClose: () => void;
  profiles: VoiceProfile[];
  activeProfileId: string | null;
  onSelectProfile: (id: string | null) => void;
  onSaveProfile: (profile: VoiceProfile) => void;
  onDeleteProfile: (id: string) => void;
}

export default function VoiceCloningModal({
  isOpen,
  onClose,
  profiles,
  activeProfileId,
  onSelectProfile,
  onSaveProfile,
  onDeleteProfile,
}: VoiceCloningModalProps) {
  const [isCreatingNew, setIsCreatingNew] = useState(false);
  const [profileName, setProfileName] = useState("");
  const [sampleText, setSampleText] = useState("");
  const [isAnalyzing, setIsAnalyzing] = useState(false);

  if (!isOpen) return null;

  const handleAnalyzeAndSave = () => {
    if (!profileName.trim() || !sampleText.trim()) return;

    setIsAnalyzing(true);
    setTimeout(() => {
      const words = sampleText.trim().split(/\s+/);
      const avgLen = words.length > 0 ? sampleText.length / words.length : 0;

      const newProfile: VoiceProfile = {
        id: "voice-" + Date.now(),
        name: profileName,
        dna: {
          complexity: avgLen > 6 ? "High Vocabulary Variance" : "Moderate Technical Flow",
          rhythm: avgLen > 18 ? "Long Burstiness (Academic)" : "Varied Sentence Cadence",
          tone: sampleText.toLowerCase().includes("however") ? "Analytical & Thoughtful" : "Direct & Engaging",
          formality: sampleText.length > 200 ? "92% Formal / Authentic" : "Casual Professional",
        },
      };

      onSaveProfile(newProfile);
      onSelectProfile(newProfile.id);
      setIsAnalyzing(false);
      setIsCreatingNew(false);
      setProfileName("");
      setSampleText("");
    }, 1200);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink-700/60 backdrop-blur-sm p-4 animate-fade-in">
      <div className="relative w-full max-w-2xl rounded-xl border border-stone-200 bg-white p-6 shadow-2xl space-y-5">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-stone-200 pb-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-md bg-ink-50 border border-ink-200 text-ink-600">
              <Mic size={20} />
            </div>
            <div>
              <h3 className="text-lg font-bold text-stone-900 tracking-tight flex items-center gap-2">
                <span>Personal Writing Voice DNA Studio</span>
                <span className="rounded-full bg-ink-100 border border-ink-200 px-2 py-0.5 text-[10px] font-bold text-ink-700">
                  Jin AI Clone
                </span>
              </h3>
              <p className="text-[12.5px] text-stone-600 font-medium">
                Clone your personal writing style so humanized text matches your unique tone.
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-md border border-stone-200 text-stone-500 hover:text-stone-900 hover:bg-stone-100 transition-colors"
          >
            <X size={16} />
          </button>
        </div>

        {!isCreatingNew ? (
          /* Profile Selection List */
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-[13px] font-bold text-stone-900">Active Voice Profiles</span>
              <button
                onClick={() => setIsCreatingNew(true)}
                className="inline-flex items-center gap-1.5 rounded-md bg-ink-600 px-3.5 py-1.5 text-[12px] font-bold text-white hover:bg-ink-700 transition-all shadow-xs"
              >
                <Plus size={14} />
                <span>Clone New Voice</span>
              </button>
            </div>

            <div className="space-y-2.5 max-h-[280px] overflow-y-auto pr-1">
              <div
                onClick={() => onSelectProfile(null)}
                className={`flex items-center justify-between rounded-lg border p-4 cursor-pointer transition-all ${
                  activeProfileId === null
                    ? "border-ink-600 bg-ink-50/60 text-stone-900 shadow-xs"
                    : "border-stone-200 bg-stone-50/50 text-stone-700 hover:border-stone-300 hover:bg-white"
                }`}
              >
                <div className="flex items-center gap-3">
                  <div className="flex h-8 w-8 items-center justify-center rounded-md bg-stone-200 text-stone-800 font-bold text-xs">
                    OFF
                  </div>
                  <div>
                    <h4 className="text-[13.5px] font-bold text-stone-900">Default Jin v5.2 Engine</h4>
                    <p className="text-[11.5px] text-stone-500 font-medium">Standard balanced human rewriting</p>
                  </div>
                </div>
                {activeProfileId === null && <Check size={18} className="text-ink-600" />}
              </div>

              {profiles.map((p) => (
                <div
                  key={p.id}
                  onClick={() => onSelectProfile(p.id)}
                  className={`flex items-center justify-between rounded-lg border p-4 cursor-pointer transition-all ${
                    activeProfileId === p.id
                      ? "border-ink-600 bg-ink-50/60 text-stone-900 shadow-xs"
                      : "border-stone-200 bg-stone-50/50 text-stone-700 hover:border-stone-300 hover:bg-white"
                  }`}
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <h4 className="text-[13.5px] font-bold text-stone-900">{p.name}</h4>
                      <span className="rounded-full bg-ink-100 px-2 py-0.5 text-[10px] font-bold text-ink-700">
                        {p.dna.formality}
                      </span>
                    </div>
                    <p className="text-[11.5px] text-stone-600 font-medium flex items-center gap-2">
                      <span>• {p.dna.complexity}</span>
                      <span>• {p.dna.rhythm}</span>
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    {activeProfileId === p.id && <Check size={18} className="text-ink-600" />}
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onDeleteProfile(p.id);
                      }}
                      className="text-stone-400 hover:text-red-600 p-1.5 rounded-lg transition-colors"
                      title="Delete profile"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : (
          /* Create / Clone New Voice View */
          <div className="space-y-4">
            <div className="space-y-1.5">
              <label className="text-[12.5px] font-bold text-stone-900">Profile Name</label>
              <input
                type="text"
                placeholder="e.g. My Academic Paper Tone, Personal Blog Style..."
                value={profileName}
                onChange={(e) => setProfileName(e.target.value)}
                className="w-full rounded-md border border-stone-200 bg-white px-3.5 py-2.5 text-[13px] text-stone-900 placeholder-stone-400 focus:border-ink-600 focus:ring-1 focus:ring-ink-600 focus:outline-none font-medium"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-[12.5px] font-bold text-stone-900">
                Sample Writing Input (Paste 2-3 paragraphs of your natural writing)
              </label>
              <textarea
                rows={5}
                placeholder="Paste your past essays, articles, or emails here. JinWriter will analyze your vocabulary, sentence structure, and flow..."
                value={sampleText}
                onChange={(e) => setSampleText(e.target.value)}
                className="w-full rounded-md border border-stone-200 bg-white p-3 text-[12.5px] text-stone-900 placeholder-stone-400 focus:border-ink-600 focus:ring-1 focus:ring-ink-600 focus:outline-none font-medium"
              />
            </div>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                onClick={() => setIsCreatingNew(false)}
                className="rounded-md border border-stone-200 bg-white px-4 py-2 text-[12.5px] font-bold text-stone-700 hover:text-stone-900 hover:bg-stone-100"
              >
                Back
              </button>
              <button
                onClick={handleAnalyzeAndSave}
                disabled={!profileName.trim() || !sampleText.trim() || isAnalyzing}
                className="inline-flex items-center gap-2 rounded-md bg-ink-600 px-5 py-2 text-[12.5px] font-bold text-white hover:bg-ink-700 disabled:opacity-40 shadow-xs"
              >
                {isAnalyzing ? (
                  <>
                    <div className="h-3.5 w-3.5 rounded-full border-2 border-white/30 border-t-white animate-spin" />
                    Extracting DNA...
                  </>
                ) : (
                  <>
                    <Sparkles size={14} />
                    Extract Voice DNA & Save
                  </>
                )}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
