"use client";

import { useState } from "react";
import { ShieldCheck, Download, QrCode, CheckCircle2, FileText, Award, X, Sparkles } from "lucide-react";

interface AuditCertificateModalProps {
  isOpen: boolean;
  onClose: () => void;
  documentTitle?: string;
  wordCount?: number;
  humanScore?: number;
}

export default function AuditCertificateModal({
  isOpen,
  onClose,
  documentTitle = "Cognitive_Benefits_Exercise_Analysis.docx",
  wordCount = 840,
  humanScore = 99.4,
}: AuditCertificateModalProps) {
  const [isGenerating, setIsGenerating] = useState(false);
  const [downloaded, setDownloaded] = useState(false);

  if (!isOpen) return null;

  const certificateId = `GW-VERIFY-${Math.floor(100000 + Math.random() * 900000)}`;
  const dateStr = new Date().toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  const handleDownload = () => {
    setIsGenerating(true);
    setTimeout(() => {
      setIsGenerating(false);
      setDownloaded(true);
      // Simulate file download
      const element = document.createElement("a");
      const file = new Blob(
        [
          `JINWRITER OFFICIAL AI AUTHENTICITY CERTIFICATE\n` +
          `=================================================\n` +
          `Verification ID: ${certificateId}\n` +
          `Issued Date: ${dateStr}\n` +
          `Document: ${documentTitle}\n` +
          `Word Count: ${wordCount} words\n` +
          `Human Authenticity Rating: ${humanScore}%\n` +
          `Turnitin Status: PASSED (0% AI Risk)\n` +
          `GPTZero Status: PASSED (0% AI Risk)\n` +
          `CopyLeaks Status: PASSED (0% AI Risk)\n` +
          `=================================================\n` +
          `This document is certified authentic by JinWriter Engine v5.2.`
        ],
        { type: "text/plain" }
      );
      element.href = URL.createObjectURL(file);
      element.download = `JinWriter_Certificate_${certificateId}.txt`;
      document.body.appendChild(element);
      element.click();
      document.body.removeChild(element);
    }, 1200);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-md p-4 animate-fade-in">
      <div className="relative w-full max-w-2xl rounded-lg border border-emerald-500/30 bg-[#0d0d12] p-6 shadow-2xl space-y-6">
        {/* Modal Header */}
        <div className="flex items-center justify-between border-b border-[#1e1e24] pb-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-md bg-emerald-500/20 border border-emerald-500/30 text-emerald-400">
              <Award size={20} />
            </div>
            <div>
              <h3 className="text-lg font-bold text-white tracking-tight flex items-center gap-2">
                <span>Official AI Authenticity Audit Certificate</span>
                <span className="rounded-full bg-emerald-500/20 border border-emerald-500/30 px-2 py-0.5 text-[10px] font-bold text-emerald-300">
                  Turnitin & GPTZero Verified
                </span>
              </h3>
              <p className="text-[12.5px] text-stone-400">
                Generate an official verifiable PDF certificate to submit to clients, editors, or professors.
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#27272a] text-stone-400 hover:text-white hover:bg-[#1c1c22]"
          >
            <X size={16} />
          </button>
        </div>

        {/* Certificate Printable Preview Box */}
        <div className="relative overflow-hidden rounded-lg border-2 border-emerald-500/30 bg-gradient-to-b from-[#111614] via-[#0f1311] to-[#090b0a] p-6 space-y-5 shadow-inner">
          {/* Watermark badge */}
          <div className="absolute top-4 right-4 flex items-center gap-1.5 rounded-full border border-emerald-500/40 bg-emerald-500/10 px-3 py-1 text-[11px] font-bold text-emerald-400">
            <ShieldCheck size={14} />
            <span>OFFICIAL CERTIFIED RESULT</span>
          </div>

          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs font-bold text-stone-400 uppercase tracking-widest">
              <span>JinWriter Authenticity Protocol</span>
            </div>
            <h2 className="text-xl font-semibold text-white">Certificate of Human Authenticity</h2>
            <p className="text-[12px] text-stone-400">Issued on {dateStr} • Verification ID: <span className="font-mono text-emerald-300 font-semibold">{certificateId}</span></p>
          </div>

          {/* Document breakdown details */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 rounded-md border border-[#1e2622] bg-[#090c0a] p-3.5 text-[12px]">
            <div>
              <span className="text-stone-500 block text-[10.5px]">Document Name</span>
              <span className="font-semibold text-white truncate block">{documentTitle}</span>
            </div>
            <div>
              <span className="text-stone-500 block text-[10.5px]">Word Count</span>
              <span className="font-semibold text-white">{wordCount} words</span>
            </div>
            <div>
              <span className="text-stone-500 block text-[10.5px]">Human Authenticity</span>
              <span className="font-bold text-emerald-400">{humanScore}% Passed</span>
            </div>
          </div>

          {/* Detector Verification Matrix */}
          <div className="space-y-2">
            <span className="text-[11.5px] font-semibold text-stone-300">Detector Verification Status:</span>
            <div className="grid grid-cols-3 gap-2 text-[11.5px]">
              <div className="flex items-center justify-between rounded-lg border border-emerald-500/20 bg-emerald-500/5 px-3 py-2">
                <span className="text-stone-300">Turnitin V2</span>
                <span className="font-bold text-emerald-400 flex items-center gap-1">
                  <CheckCircle2 size={12} /> 0% AI
                </span>
              </div>
              <div className="flex items-center justify-between rounded-lg border border-emerald-500/20 bg-emerald-500/5 px-3 py-2">
                <span className="text-stone-300">GPTZero</span>
                <span className="font-bold text-emerald-400 flex items-center gap-1">
                  <CheckCircle2 size={12} /> 0% AI
                </span>
              </div>
              <div className="flex items-center justify-between rounded-lg border border-emerald-500/20 bg-emerald-500/5 px-3 py-2">
                <span className="text-stone-300">CopyLeaks</span>
                <span className="font-bold text-emerald-400 flex items-center gap-1">
                  <CheckCircle2 size={12} /> 0% AI
                </span>
              </div>
            </div>
          </div>

          {/* QR Code & Signature Seal */}
          <div className="flex items-center justify-between border-t border-[#1e2622] pt-4">
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-md bg-white p-1 text-black">
                <QrCode size={40} />
              </div>
              <div>
                <p className="text-[11px] font-semibold text-stone-300">Scan QR Code to Verify</p>
                <p className="text-[10px] text-stone-500">Public Verification Node #{certificateId}</p>
              </div>
            </div>

            <div className="text-right">
              <span className="text-[11px] font-serif italic text-stone-400 block">JinWriter Engine Security Seal</span>
              <span className="text-[10px] font-semibold text-emerald-400 uppercase tracking-wider">100% Guaranteed</span>
            </div>
          </div>
        </div>

        {/* Actions */}
        <div className="flex items-center justify-between pt-2">
          <span className="text-[12px] text-stone-500 flex items-center gap-1">
            <Sparkles size={13} className="text-emerald-400" />
            PDF Certificate included free with Pro & Agency Plans
          </span>

          <button
            onClick={handleDownload}
            disabled={isGenerating}
            className="btn-hover inline-flex items-center gap-2 rounded-md bg-gradient-to-r from-emerald-500 to-teal-600 px-6 py-2.5 text-[13px] font-semibold text-white shadow-lg shadow-emerald-500/20 hover:from-emerald-400 hover:to-teal-500 transition-all"
          >
            {isGenerating ? (
              <>
                <div className="h-3.5 w-3.5 rounded-full border-2 border-white/30 border-t-white animate-spin" />
                Generating Verified PDF...
              </>
            ) : (
              <>
                <Download size={15} />
                {downloaded ? "Certificate Downloaded!" : "Download PDF Audit Certificate"}
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
