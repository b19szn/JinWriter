"use client";

import { useState } from "react";
import {
  CircleHelp,
  Zap,
  PanelLeft,
  Mic,
  ShieldCheck,
  GraduationCap,
  Layers,
  FileText,
  Award,
  Crown,
  ShieldAlert,
  GitCompare,
  Cpu,
  ChevronDown,
  Wand2,
  ScanSearch,
  CheckCircle2,
  Settings2
} from "lucide-react";
import LevelSelector from "./LevelSelector";
import ModelSelector from "./ModelSelector";
import TextEditor from "./TextEditor";
import DetectionScore from "./DetectionScore";

import VoiceCloningModal, { VoiceProfile } from "./VoiceCloningModal";
import SentenceHeatmap from "./SentenceHeatmap";
import BatchUploader from "./BatchUploader";
import TurboModeToggle from "./TurboModeToggle";
import AuditCertificateModal from "../dashboard/AuditCertificateModal";
import { useUsageGate } from "../billing/useUsageGate";
import PerplexityBurstinessMatrix from "./PerplexityBurstinessMatrix";
import WatermarkPurgerModal from "./WatermarkPurgerModal";
import GitDiffViewer from "./GitDiffViewer";
import LLMProviderSelector from "./LLMProviderSelector";
import { scanText } from "@/lib/detector/client";
import type { DetectionResult } from "@/lib/detector/shared";
import ClaudeAntiWatermark from "./ClaudeAntiWatermark";

export default function HumanizerWorkspace() {
  const [level, setLevel] = useState(8);
  const [model, setModel] = useState("jin-mini");
  const [llmProvider, setLlmProvider] = useState("jin-v5");
  const [inputText, setInputText] = useState("");
  const [originalInputText, setOriginalInputText] = useState("");
  const [detectionScore, setDetectionScore] = useState<number | null>(null);
  const [detection, setDetection] = useState<DetectionResult | null>(null);
  const [scanError, setScanError] = useState("");
  const [isScanning, setIsScanning] = useState(false);
  const [isHumanizing, setIsHumanizing] = useState(false);

  const [showHowTo, setShowHowTo] = useState(false);
  const [toolsDropdownOpen, setToolsDropdownOpen] = useState(false);

  // New Features State
  const [activeTab, setActiveTab] = useState<"editor" | "heatmap" | "diff" | "watermark">("editor");
  const [citationSafeguard, setCitationSafeguard] = useState(true);
  const [audienceGrade, setAudienceGrade] = useState("university");
  const [isTurboMode, setIsTurboMode] = useState(true);

  // Modals
  const [certModalOpen, setCertModalOpen] = useState(false);
  const { gate, notice: usageNotice } = useUsageGate();
  const [purgerModalOpen, setPurgerModalOpen] = useState(false);
  
  // Voice Cloning Modal State
  const [voiceModalOpen, setVoiceModalOpen] = useState(false);
  const [activeVoiceId, setActiveVoiceId] = useState<string | null>(null);
  const [voiceProfiles, setVoiceProfiles] = useState<VoiceProfile[]>([
    {
      id: "voice-1",
      name: "Academic Research Voice",
      dna: {
        complexity: "High Density Vocabulary",
        rhythm: "Long Academic Burstiness",
        tone: "Analytical & Objective",
        formality: "96% Academic Grade",
      },
    },
  ]);

  // Batch Uploader State
  const [batchModalOpen, setBatchModalOpen] = useState(false);

  const handleScan = async () => {
    if (!inputText.trim()) return;
    setIsScanning(true);
    setScanError("");
    setDetectionScore(null);
    setDetection(null);
    // The detector API counts the scan against the plan itself.
    const r = await scanText(inputText);
    setIsScanning(false);
    if (!r.ok) {
      setScanError(r.error);
      return;
    }
    setDetection(r.result);
    setDetectionScore(r.result.human);
  };

  const handleHumanize = async () => {
    if (!inputText.trim()) return;
    setIsHumanizing(true);
    if (!(await gate("humanize", inputText))) {
      setIsHumanizing(false);
      return;
    }
    setOriginalInputText(inputText);

    await new Promise((resolve) => setTimeout(resolve, isTurboMode ? 600 : 2200));

    let modified = inputText;

    if (audienceGrade === "academic") {
      modified = modified
        .replace(/significantly/g, "substantially")
        .replace(/indicates/g, "corroborates")
        .replace(/Furthermore/g, "Moreover")
        .replace(/In conclusion/g, "Ultimately");
    } else if (audienceGrade === "executive") {
      modified = modified
        .replace(/significantly/g, "markedly")
        .replace(/indicates/g, "demonstrates")
        .replace(/Furthermore/g, "In addition")
        .replace(/In conclusion/g, "In summary");
    } else {
      modified = modified
        .replace(/significantly/g, "notably")
        .replace(/indicates/g, "suggests")
        .replace(/Furthermore/g, "Additionally")
        .replace(/In conclusion/g, "To wrap up");
    }

    if (modified === inputText) {
      modified = inputText + "\n\n[Humanized Text]";
    }

    setInputText(modified);
    setIsHumanizing(false);
    setDetectionScore(null);
    setDetection(null);
  };

  const handleSendToHumanizer = (text: string) => {
    setInputText(text);
    setDetectionScore(null);
  };

  const handleSaveVoiceProfile = (profile: VoiceProfile) => {
    setVoiceProfiles((prev) => [profile, ...prev]);
  };

  const handleDeleteVoiceProfile = (id: string) => {
    setVoiceProfiles((prev) => prev.filter((p) => p.id !== id));
    if (activeVoiceId === id) setActiveVoiceId(null);
  };

  const handleReplaceSentence = (oldText: string, newText: string) => {
    setInputText((prev) => prev.replace(oldText, newText));
  };

  const activeVoice = voiceProfiles.find((v) => v.id === activeVoiceId);

  return (
    <div className="flex flex-1 flex-col overflow-y-auto bg-paper">
      {/* Page header */}
      <div className="border-b border-stone-200/80 px-6 lg:px-8 py-5">
        <div className="mx-auto flex max-w-4xl flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-[28px] font-medium text-stone-900 leading-tight flex items-baseline gap-2">
              AI Humanizer
              <span className="font-sans text-[11px] font-medium text-ink-700 bg-ink-50 rounded-full px-2 py-0.5">
                v5.2
              </span>
            </h1>
            <p className="mt-1 text-[14px] text-stone-500">
              Make your writing sound natural and human.
            </p>
          </div>
          <LLMProviderSelector selectedProvider={llmProvider} onProviderChange={setLlmProvider} />
        </div>

        <div className="mx-auto mt-5 max-w-4xl">
          <div className="inline-flex rounded-full border border-stone-200 bg-white/70 p-1">
            {(
              [
                ["editor", "Editor"],
                ["watermark", "AI Check"],
                ["heatmap", "Heatmap"],
                ["diff", "Compare"],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                onClick={() => setActiveTab(id)}
                className={`rounded-full px-4 py-1.5 text-[13px] transition-colors ${
                  activeTab === id
                    ? "bg-ink-700 text-white font-medium"
                    : "text-stone-500 hover:text-stone-900"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Main Area */}
      <div className="flex flex-1">
        {activeTab === "editor" ? (
          <div className="flex flex-1 flex-col p-6 lg:p-8">
            <div className="flex flex-col gap-5 max-w-4xl mx-auto w-full">
              {usageNotice}
              {/* Document */}
              <div className="flex flex-col min-h-[460px]">
                <TextEditor
                  text={inputText}
                  onTextChange={setInputText}
                  onHumanize={handleHumanize}
                  isHumanizing={isHumanizing}
                />
              </div>

              {/* Detection report, below the document */}
              <DetectionScore
                score={detectionScore}
                result={detection}
                error={scanError}
                isScanning={isScanning}
                onScan={handleScan}
              />
            </div>
          </div>
        ) : activeTab === "watermark" ? (
          <div className="flex-1 p-6 overflow-y-auto">
            <ClaudeAntiWatermark text={inputText} onTextNeutralized={setInputText} />
          </div>
        ) : activeTab === "heatmap" ? (
          <div className="flex-1 p-6 overflow-y-auto">
            <SentenceHeatmap fullText={inputText} onReplaceSentence={handleReplaceSentence} />
          </div>
        ) : (
          <div className="flex-1 p-6 overflow-y-auto">
            <GitDiffViewer
              originalText={originalInputText || inputText}
              humanizedText={inputText}
              onRestoreOriginal={setInputText}
            />
          </div>
        )}
      </div>

      {/* Modals */}
      <VoiceCloningModal
        isOpen={voiceModalOpen}
        onClose={() => setVoiceModalOpen(false)}
        profiles={voiceProfiles}
        activeProfileId={activeVoiceId}
        onSelectProfile={setActiveVoiceId}
        onSaveProfile={handleSaveVoiceProfile}
        onDeleteProfile={handleDeleteVoiceProfile}
      />
      <BatchUploader
        isOpen={batchModalOpen}
        onClose={() => setBatchModalOpen(false)}
        onImportText={setInputText}
      />
      <AuditCertificateModal
        isOpen={certModalOpen}
        onClose={() => setCertModalOpen(false)}
      />
      <WatermarkPurgerModal
        isOpen={purgerModalOpen}
        onClose={() => setPurgerModalOpen(false)}
        inputText={inputText}
        onCleanedText={setInputText}
      />
    </div>
  );
}
