import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import ProposalForm from "./components/ProposalForm";
import Dashboard from "./components/Dashboard";
import { AuditResult, ProposalInput } from "./types";
import {
  FileText,
  History,
  TrendingDown,
  ShieldAlert,
  ShieldCheck,
  AlertCircle,
  HelpCircle,
  Clock,
  Sparkles,
  RefreshCw,
  FolderOpen,
  Trash2
} from "lucide-react";

interface AuditHistoryItem {
  id: string;
  projectTitle: string;
  timestamp: string;
  status: string;
  score: number;
  result: AuditResult;
}

export default function App() {
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [auditResult, setAuditResult] = useState<AuditResult | null>(null);
  const [currentTitle, setCurrentTitle] = useState<string>("");
  const [view, setView] = useState<"input" | "result">("input");
  const [historyList, setHistoryList] = useState<AuditHistoryItem[]>([]);

  // Load history from localStorage on startup
  useEffect(() => {
    try {
      const stored = localStorage.getItem("audit_history_list");
      if (stored) {
        setHistoryList(JSON.parse(stored));
      }
    } catch (e) {
      console.error("Failed to load audit history:", e);
    }
  }, []);

  // Save history to localStorage on change
  const saveHistory = (newList: AuditHistoryItem[]) => {
    try {
      localStorage.setItem("audit_history_list", JSON.stringify(newList));
      setHistoryList(newList);
    } catch (e) {
      console.error("Failed to save audit history:", e);
    }
  };

  const handleAuditSubmit = async (input: ProposalInput) => {
    setLoading(true);
    setError(null);
    setCurrentTitle(input.title);

    try {
      const response = await fetch("/api/audit", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          proposalText: input.proposalText,
          budgetTableText: input.budgetTableText,
          customReferenceRules: input.customReferenceRules,
          useAiMarketSearch: input.useAiMarketSearch,
        }),
      });

      if (!response.ok) {
        const errData = await response.json();
        throw new Error(errData.error || "Gagal melakukan audit proposal.");
      }

      const data: AuditResult = await response.json();
      setAuditResult(data);
      setView("result");

      // Add to history list
      const newItem: AuditHistoryItem = {
        id: Math.random().toString(36).substr(2, 9),
        projectTitle: input.title,
        timestamp: new Date().toLocaleDateString("id-ID", {
          month: "short",
          day: "numeric",
          hour: "2-digit",
          minute: "2-digit",
        }),
        status: data.status,
        score: data.overallScore,
        result: data,
      };

      const updatedHistory = [newItem, ...historyList].slice(0, 10); // Keep last 10
      saveHistory(updatedHistory);
    } catch (err: any) {
      console.error("Audit error:", err);
      setError(
        err.message ||
          "Koneksi gagal atau kunci Gemini API belum dikonfigurasi dengan benar di Secrets. Silakan periksa kembali."
      );
    } finally {
      setLoading(false);
    }
  };

  const loadHistoryItem = (item: AuditHistoryItem) => {
    setAuditResult(item.result);
    setCurrentTitle(item.projectTitle);
    setView("result");
    setError(null);
  };

  const deleteHistoryItem = (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    const filtered = historyList.filter((item) => item.id !== id);
    saveHistory(filtered);
  };

  return (
    <div className="min-h-screen bg-[#f8fafc] flex flex-col font-sans text-slate-800">
      {/* Clean Minimalism Header */}
      <header className="border-b border-slate-200 bg-white sticky top-0 z-50 px-6 py-5">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div className="flex items-center gap-3">
            <div className="h-4 w-4 bg-slate-900 rounded-sm shrink-0 flex items-center justify-center">
              <span className="text-[9px] text-white font-extrabold">A</span>
            </div>
            <div>
              <h1 className="text-base font-semibold tracking-tight text-slate-900 font-display uppercase">
                RAB Auditor & Analyzer
              </h1>
              <p className="text-[10px] text-slate-400 uppercase tracking-widest mt-0.5">
                Financial markup Detection & Project Feasibility Suite
              </p>
            </div>
          </div>

          <div className="flex items-center gap-4 self-stretch sm:self-auto justify-end text-[10px] font-mono font-bold uppercase tracking-widest text-slate-400">
            <span>Audit System v4.2</span>
            <span className="text-slate-200">|</span>
            <span>IDR • Standard</span>
          </div>
        </div>
      </header>

      {/* Main Split Layout: Left Sidebar + Right Content */}
      <div className="flex-1 max-w-7xl w-full mx-auto flex flex-col lg:flex-row">
        
        {/* Left Aside Navigation: Presets or History Log */}
        <aside className="w-full lg:w-80 lg:border-r border-b lg:border-b-0 border-slate-200 bg-white p-6 flex flex-col justify-between shrink-0">
          <div className="space-y-6">
            <div>
              <span className="text-[10px] font-bold uppercase tracking-widest text-slate-400 block mb-3">
                Historical Records
              </span>
              
              {historyList.length > 0 ? (
                <div className="space-y-2 max-h-[300px] lg:max-h-[400px] overflow-y-auto pr-1">
                  {historyList.map((item) => {
                    const isDangerous = item.status === "Berisiko Tinggi" || item.status === "Ditolak";
                    return (
                      <div
                        key={item.id}
                        onClick={() => loadHistoryItem(item)}
                        className="p-3.5 border border-slate-100 hover:border-slate-300 rounded-lg text-left cursor-pointer transition duration-150 relative group bg-[#f8fafc]/50 hover:bg-white"
                      >
                        <div className="flex justify-between items-start gap-2 mb-1.5">
                          <span className="text-xs font-semibold text-slate-800 line-clamp-1 break-all pr-4 font-display">
                            {item.projectTitle}
                          </span>
                          <button
                            type="button"
                            onClick={(e) => deleteHistoryItem(e, item.id)}
                            className="opacity-0 group-hover:opacity-100 absolute top-2 right-2 text-slate-400 hover:text-red-500 transition p-1"
                            title="Hapus"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        <div className="flex justify-between items-center text-[9px] font-bold uppercase tracking-wider text-slate-400">
                          <span>{item.timestamp}</span>
                          <span
                            className={`px-1.5 py-0.5 rounded ${
                              isDangerous ? "bg-red-50 text-red-600" : "bg-emerald-50 text-emerald-600"
                            }`}
                          >
                            Skor {item.score}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="py-8 text-center text-slate-400 border border-dashed border-slate-200 rounded-lg flex flex-col items-center justify-center space-y-2">
                  <FolderOpen className="w-5 h-5 text-slate-300" />
                  <p className="text-xs">Belum ada riwayat audit</p>
                </div>
              )}
            </div>

            <div className="pt-4 border-t border-slate-100">
              <span className="text-[10px] font-bold uppercase tracking-widest text-slate-400 block mb-3">
                Audit Core Principles
              </span>
              <ul className="space-y-3 text-xs leading-relaxed text-slate-500">
                <li className="flex gap-2">
                  <span className="text-slate-400 select-none">▪</span>
                  <span><strong className="text-slate-700">Cost Transparency:</strong> Bandingkan harga satuan terhadap batas atas wajar pasar regional secara objektif.</span>
                </li>
                <li className="flex gap-2">
                  <span className="text-slate-400 select-none">▪</span>
                  <span><strong className="text-slate-700">Resource Leakage:</strong> Kurangi sisa redundansi beban kerja & tim ahli fiktif.</span>
                </li>
                <li className="flex gap-2">
                  <span className="text-slate-400 select-none">▪</span>
                  <span><strong className="text-slate-700">Vendor Neutrality:</strong> Hindari penyebutan brand eksklusif tanpa justifikasi memadai.</span>
                </li>
              </ul>
            </div>
          </div>

          <div className="pt-6 border-t border-slate-100 mt-6 hidden lg:block">
            <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-widest text-slate-400">
              <span>Platform v4.2</span>
              <span>ID: 8829-QX-01</span>
            </div>
          </div>
        </aside>

        {/* Right Side Content Frame */}
        <div className="flex-1 min-w-0 p-6 sm:p-8 space-y-8">
          {/* Error Banner */}
          {error && (
            <div className="p-4 bg-red-50 border-l-2 border-red-500 rounded text-left">
              <h4 className="text-xs font-bold text-red-900 uppercase tracking-widest mb-1">
                🚩 Operational Discrepancy
              </h4>
              <p className="text-xs text-red-800 leading-relaxed">
                {error}
              </p>
            </div>
          )}

          <AnimatePresence mode="wait">
            {loading ? (
              <motion.div
                key="loading-screen"
                initial={{ opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0 }}
                className="p-12 bg-white border border-slate-200 rounded-xl text-center flex flex-col items-center justify-center min-h-[420px] space-y-6"
              >
                <div className="relative flex items-center justify-center w-16 h-16">
                  <div className="absolute inset-0 border-2 border-slate-100 rounded-full" />
                  <div className="absolute inset-0 border-2 border-slate-900 border-t-transparent rounded-full animate-spin" />
                  <RefreshCw className="w-5 h-5 text-slate-800 absolute" />
                </div>
                
                <div className="space-y-3 max-w-sm">
                  <h3 className="text-sm font-semibold uppercase tracking-widest text-slate-800">
                    Running Digital Audit Engine
                  </h3>
                  <div className="space-y-1 text-xs text-slate-500 font-mono">
                    <p className="animate-pulse">✓ Comparing against national baseline data...</p>
                    <p className="text-slate-400">✓ Reviewing overlapping resource allocation...</p>
                  </div>
                </div>
              </motion.div>
            ) : view === "input" ? (
              <motion.div
                key="input-form"
                initial={{ opacity: 0, y: 5 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -5 }}
                transition={{ duration: 0.15 }}
              >
                <ProposalForm onSubmit={handleAuditSubmit} loading={loading} />
              </motion.div>
            ) : (
              <motion.div
                key="dashboard-view"
                initial={{ opacity: 0, y: 5 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -5 }}
                transition={{ duration: 0.15 }}
              >
                {auditResult && (
                  <Dashboard
                    result={auditResult}
                    projectTitle={currentTitle}
                    onBack={() => setView("input")}
                  />
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>

      </div>

      {/* Minimal Footer */}
      <footer className="py-6 border-t border-slate-200 text-center text-[10px] font-mono uppercase tracking-widest text-slate-400 bg-white">
        <p className="max-w-7xl mx-auto px-6">
          © 2026 Procurement Division Auditor Suite. Built with cryptographic audit transparency.
        </p>
      </footer>
    </div>
  );
}
