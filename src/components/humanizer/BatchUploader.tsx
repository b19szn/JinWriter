"use client";

import { useState } from "react";
import { Upload, FileText, CheckCircle2, Download, X, Layers, Sparkles } from "lucide-react";

interface BatchFile {
  id: string;
  name: string;
  size: string;
  wordCount: number;
  status: "pending" | "processing" | "completed";
  score?: number;
  humanizedContent?: string;
}

interface BatchUploaderProps {
  isOpen: boolean;
  onClose: () => void;
  onImportText: (text: string) => void;
}

export default function BatchUploader({ isOpen, onClose, onImportText }: BatchUploaderProps) {
  const [files, setFiles] = useState<BatchFile[]>([
    {
      id: "file-1",
      name: "Research_Paper_Draft.docx",
      size: "42 KB",
      wordCount: 1250,
      status: "completed",
      score: 99.4,
      humanizedContent: "Studies consistently highlight the profound impact of structured physical routines on cognitive resilience..."
    }
  ]);
  const [isUploading, setIsUploading] = useState(false);

  if (!isOpen) return null;

  const handleSimulateUpload = () => {
    setIsUploading(true);
    setTimeout(() => {
      const newFile: BatchFile = {
        id: `file-${Date.now()}`,
        name: "Uploaded_Document_v1.pdf",
        size: "68 KB",
        wordCount: 840,
        status: "completed",
        score: 98.8,
        humanizedContent: "The analysis reveals key correlations between natural sentence structures and reduced AI detection probabilities."
      };
      setFiles((prev) => [newFile, ...prev]);
      setIsUploading(false);
    }, 1500);
  };

  const handleDownload = (file: BatchFile) => {
    const blob = new Blob([file.humanizedContent || "Humanized content by JinWriter"], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `Humanized_${file.name.replace(/\.[^/.]+$/, "")}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-md p-4 animate-fade-in">
      <div className="relative w-full max-w-2xl rounded-lg border border-ink-500/30 bg-[#101014] p-6 shadow-2xl space-y-5">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#1e1e24] pb-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-md bg-ink-600/20 border border-ink-500/30 text-ink-400">
              <Layers size={20} />
            </div>
            <div>
              <h3 className="text-lg font-bold text-white tracking-tight flex items-center gap-2">
                <span>Batch Document Humanization Studio</span>
                <span className="rounded-full bg-ink-500/20 border border-ink-500/30 px-2 py-0.5 text-[10px] font-semibold text-ink-300">
                  PDF / DOCX
                </span>
              </h3>
              <p className="text-[12.5px] text-stone-400">
                Upload entire documents, process batch rewrites, and export clean humanized files.
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#27272a] text-stone-400 hover:text-white hover:bg-[#1c1c22] transition-colors"
          >
            <X size={16} />
          </button>
        </div>

        {/* Drop zone */}
        <div
          onClick={handleSimulateUpload}
          className="flex flex-col items-center justify-center p-6 border-2 border-dashed border-[#272730] hover:border-ink-500/50 rounded-md bg-[#141419] cursor-pointer transition-all hover:bg-[#181820]"
        >
          <div className="flex h-12 w-12 items-center justify-center rounded-md bg-ink-500/10 text-ink-400 mb-2">
            <Upload size={22} />
          </div>
          <p className="text-[13.5px] font-semibold text-white">Click or drag & drop files here</p>
          <p className="text-[11.5px] text-stone-500 mt-0.5">Supports .pdf, .docx, .txt, .md (Up to 50,000 words per file)</p>
          {isUploading && (
            <div className="mt-3 flex items-center gap-2 text-[12px] font-medium text-ink-400">
              <div className="h-3.5 w-3.5 rounded-full border-2 border-ink-400 border-t-transparent animate-spin" />
              Parsing & Humanizing Document...
            </div>
          )}
        </div>

        {/* Uploaded Documents List */}
        <div className="space-y-3">
          <h4 className="text-[13px] font-semibold text-stone-300">Processed Files Workspace</h4>

          <div className="space-y-2 max-h-[220px] overflow-y-auto pr-1">
            {files.map((file) => (
              <div
                key={file.id}
                className="flex items-center justify-between rounded-md border border-[#1e1e24] bg-[#14141a] p-3.5 transition-all hover:border-[#2a2a32]"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#1e1e26] text-ink-400 flex-shrink-0">
                    <FileText size={18} />
                  </div>
                  <div className="min-w-0">
                    <h5 className="text-[13px] font-semibold text-white truncate">{file.name}</h5>
                    <p className="text-[11.5px] text-stone-500 flex items-center gap-2">
                      <span>{file.size}</span>
                      <span>•</span>
                      <span>{file.wordCount} words</span>
                      <span>•</span>
                      <span className="text-emerald-400 font-medium flex items-center gap-1">
                        <CheckCircle2 size={10} /> {file.score}% Human
                      </span>
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 flex-shrink-0">
                  <button
                    onClick={() => {
                      if (file.humanizedContent) {
                        onImportText(file.humanizedContent);
                        onClose();
                      }
                    }}
                    className="flex items-center gap-1 rounded-lg border border-ink-500/30 bg-ink-500/10 px-2.5 py-1.5 text-[11.5px] font-semibold text-ink-300 hover:bg-ink-600 hover:text-white transition-all"
                  >
                    <Sparkles size={12} />
                    <span>Load Editor</span>
                  </button>
                  <button
                    onClick={() => handleDownload(file)}
                    className="flex items-center gap-1 rounded-lg border border-[#27272a] bg-[#1a1a20] px-2.5 py-1.5 text-[11.5px] font-medium text-stone-300 hover:text-white hover:bg-[#22222a] transition-all"
                  >
                    <Download size={12} />
                    <span>Export</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
