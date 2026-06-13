import React, { useState } from "react";
import { AuditResult, MarkupFinding, OperationalFinding, ProbingQuestion } from "../types";
import {
  ShieldAlert,
  ShieldCheck,
  TrendingDown,
  Coins,
  Scale,
  Percent,
  CheckCircle2,
  Copy,
  AlertTriangle,
  HelpCircle,
  Clock,
  Printer,
  ChevronDown,
  ArrowLeft,
  FileText,
  Search,
  Check
} from "lucide-react";

interface DashboardProps {
  result: AuditResult;
  projectTitle: string;
  onBack: () => void;
}

export default function Dashboard({ result, projectTitle, onBack }: DashboardProps) {
  const [filterRisk, setFilterRisk] = useState<string>("All");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);
  const [copiedReport, setCopiedReport] = useState<boolean>(false);

  const formatRupiah = (amount: number): string => {
    return new Intl.NumberFormat("id-ID", {
      style: "currency",
      currency: "IDR",
      maximumFractionDigits: 0
    }).format(amount);
  };

  // Filter markup findings
  const filteredFindings = result.markupFindings.filter((item) => {
    const matchesRisk = filterRisk === "All" || item.riskLevel === filterRisk;
    const matchesSearch = item.itemName.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesRisk && matchesSearch;
  });

  // Risk Badge styling
  const getStatusBadge = (status: string) => {
    switch (status) {
      case "Aman":
        return {
          bg: "bg-emerald-50 border-emerald-200 text-emerald-800",
          icon: <ShieldCheck className="w-5 h-5 text-emerald-600" />,
          label: "Aman (Sangat Layak)",
          desc: "Pengajuan anggaran transparan, wajar, dan bebas dari indikasi markup yang mencurigakan."
        };
      case "Berisiko Rendah":
        return {
          bg: "bg-teal-50 border-teal-200 text-teal-800",
          icon: <ShieldCheck className="w-5 h-5 text-teal-600" />,
          label: "Berisiko Rendah",
          desc: "Terdapat beberapa item dengan harga sedikit di atas acuan, namun secara umum masih realistis."
        };
      case "Berisiko Tinggi":
        return {
          bg: "bg-amber-50 border-amber-200 text-amber-800",
          icon: <ShieldAlert className="w-5 h-5 text-amber-600" />,
          label: "Berisiko Tinggi / Rawan",
          desc: "Ditemukan banyak ketidaksesuaian harga satuan dan logika timeline. Butuh klarifikasi ketat."
        };
      case "Ditolak":
        return {
          bg: "bg-rose-50 border-rose-200 text-rose-800",
          icon: <ShieldAlert className="w-5 h-5 text-rose-600" />,
          label: "Sangat Berisiko / Ditolak",
          desc: "Indikasi markup ekstrem atau ketidakwajaran terdeteksi masif di berbagai pos anggaran pokok."
        };
      default:
        return {
          bg: "bg-slate-50 border-slate-200 text-slate-800",
          icon: <ShieldCheck className="w-5 h-5 text-slate-600" />,
          label: status,
          desc: "Status evaluasi audit awal."
        };
    }
  };

  const statusStyle = getStatusBadge(result.status);

  // Copy probing question helper
  const handleCopyQuestion = (questionText: string, index: number) => {
    navigator.clipboard.writeText(questionText);
    setCopiedIndex(index);
    setTimeout(() => setCopiedIndex(null), 2000);
  };

  // Generate complete Indonesian report output as Markdown
  const generateMarkdownReport = () => {
    let report = `## LAPORAN AUDIT PROPOSAL & RENCANA ANGGARAN BIAYA (RAB)
Proyek: **${projectTitle}**
Tanggal Audit: ${new Date().toLocaleDateString("id-ID", { year: "numeric", month: "long", day: "numeric" })}
Status Kelayakan: **${result.status.toUpperCase()}** (Skor Kelayakan: **${result.overallScore}/100**)

### 1. Ringkasan Eksekutif (Executive Summary)
${result.executiveSummary}

*Alasan Skor Kelayakan:*
${result.scoreReason}

*Perspektif Finansial:*
- Total Anggaran Diusulkan: ${formatRupiah(result.totalProposedBudget)}
- Estimasi Batas Wajar Pasar: ${formatRupiah(result.totalEstimatedFairBudget)}
- Potensi Negosiasi / Penghematan: **${formatRupiah(result.totalPotentialSaving)}**

---

### 2. 🚩 Temuan Indikasi Markup & Isu Finansial
Berikut rincian pemeriksaan pos pengeluaran anggaran di RAB:
`;

    result.markupFindings.forEach((item, idx) => {
      if (item.markupAmount > 0) {
        report += `- **${item.itemName}**
  * Kuantitas: ${item.proposedQty} ${item.proposedUnit}
  * Harga Penawaran: ${formatRupiah(item.proposedPrice)} | Estimasi Wajar: ${formatRupiah(item.estimatedFairPrice)}
  * Potensi Markup: ${item.markupPercentage}% (${formatRupiah(item.markupAmount)} sisa berlebih)
  * Analisis Negosiasi: ${item.reason}
\n`;
      }
    });

    report += `\n### 3. ⚠️ Kejanggalan Logika & Operasional
`;

    result.operationalFindings.forEach((item, idx) => {
      report += `- **[${item.type}]** ${item.finding}
  * Dampak Proyek: ${item.impact}
\n`;
    });

    if (result.redFlags && result.redFlags.length > 0) {
      report += `\n### 🔍 Red Flags Terdeteksi
`;
      result.redFlags.forEach((redFlag) => {
        report += `- 🚩 **${redFlag}**\n`;
      });
    }

    report += `\n### 💡 Rekomendasi Tindakan (Pertanyaan Probing/Klarifikasi)
`;

    result.probingQuestions.forEach((item, idx) => {
      report += `${idx + 1}. **${item.question}** (Target: *${item.target}*)
   * Latar Belakang: ${item.reason}
\n`;
    });

    report += `\n_Laporan diaudit secara otomatis menggunakan model kecerdasan buatan terenkripsi dengan membandingkan standar pasar wajar Indonesia._`;

    navigator.clipboard.writeText(report);
    setCopiedReport(true);
    setTimeout(() => setCopiedReport(false), 2000);
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="space-y-8 animate-fadeIn" id="audit-dashboard-view">
      {/* Top action header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-slate-200">
        <div>
          <button
            onClick={onBack}
            className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-widest text-slate-400 hover:text-slate-900 transition mb-2 group outline-none"
          >
            <ArrowLeft className="w-3.5 h-3.5 transition group-hover:-translate-x-1 text-slate-400" />
            Back to Input Form
          </button>
          <h1 className="text-lg font-bold tracking-tight text-slate-900 uppercase">
            Audit Findings: {projectTitle}
          </h1>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={generateMarkdownReport}
            className="px-4 py-2 bg-white border border-slate-200 hover:border-slate-400 text-slate-700 font-bold text-[10px] uppercase tracking-widest rounded transition duration-150 flex items-center gap-1.5 cursor-pointer outline-none"
          >
            {copiedReport ? (
              <>
                <Check className="w-3 h-3 text-emerald-600" />
                Copied!
              </>
            ) : (
              <>
                <Copy className="w-3 h-3" />
                Copy Markdown
              </>
            )}
          </button>
          <button
            onClick={handlePrint}
            className="px-4 py-2 bg-slate-900 hover:bg-slate-850 text-white font-bold text-[10px] uppercase tracking-widest rounded transition duration-150 flex items-center gap-1.5 cursor-pointer outline-none"
          >
            <Printer className="w-3 h-3" />
            Print Report / PDF
          </button>
        </div>
      </div>

      {/* Main analytics row. 1. Executive dashboard, 2. Financial Metrics */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Score & Risk Status widget */}
        <div className="p-6 bg-white border border-slate-200 rounded-xl text-center flex flex-col items-center justify-center relative overflow-hidden">
          <div className="absolute top-0 right-0 p-8 opacity-5">
            <Coins className="w-24 h-24" />
          </div>

          <span className="text-[10px] font-bold uppercase tracking-widest text-slate-400 mb-4 block">
            Feasibility Score
          </span>

          <div className="relative flex items-center justify-center w-32 h-32 mb-4">
            <svg className="w-full h-full -rotate-90">
              <circle
                cx="64"
                cy="64"
                r="56"
                className="stroke-slate-100"
                strokeWidth="6"
                fill="transparent"
              />
              <circle
                cx="64"
                cy="64"
                r="56"
                className={`transition-all duration-1000 ${
                  result.overallScore >= 80
                    ? "stroke-emerald-500"
                    : result.overallScore >= 50
                    ? "stroke-amber-500"
                    : "stroke-red-500"
                }`}
                strokeWidth="6"
                fill="transparent"
                strokeDasharray={`${2 * Math.PI * 56}`}
                strokeDashoffset={`${2 * Math.PI * 56 * (1 - result.overallScore / 100)}`}
                strokeLinecap="round"
              />
            </svg>
            <div className="absolute flex flex-col items-center justify-center">
              <span className="text-3xl font-light text-slate-950 tracking-tighter">
                {result.overallScore}
              </span>
              <span className="text-[9px] uppercase font-bold text-slate-400 tracking-wide mt-0.5">
                / 100
              </span>
            </div>
          </div>

          <div className={`w-full py-1.5 px-3 rounded border mb-3 flex items-center justify-center gap-2 font-bold text-[10px] uppercase tracking-wider ${statusStyle.bg}`}>
            {statusStyle.icon}
            {statusStyle.label}
          </div>

          <p className="text-[11px] text-slate-500 max-w-xs leading-relaxed font-sans">
            {result.scoreReason}
          </p>
        </div>

        {/* Executive summary details - Minimal Card */}
        <div className="lg:col-span-2 p-6 bg-white border border-slate-200 rounded-xl flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2 mb-3">
              <div className="h-1.5 w-1.5 bg-slate-900 rounded-full"></div>
              <h2 className="text-[10px] font-bold uppercase tracking-widest text-[#94a3b8]">
                Executive Summary
              </h2>
            </div>
            <div className="text-xs text-slate-600 leading-relaxed space-y-3 font-sans">
              <p className="leading-relaxed">{result.executiveSummary}</p>
              <p className="text-[10px] border-l border-slate-300 pl-3 text-slate-400 italic bg-slate-50 py-2 pr-2">
                Analisis divalidasi silang terhadap komponen Rencana Anggaran Biaya (RAB) dan acuan standar harga pokok nasional.
              </p>
            </div>
          </div>

          {/* Quick Stats indicators */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-6 pt-5 border-t border-slate-100 text-left">
            <div className="p-3 bg-slate-50 rounded">
              <span className="block text-[9px] uppercase font-bold text-slate-400 tracking-wider">Total Diajukan</span>
              <span className="text-xs font-mono font-medium text-slate-800 tracking-tight">{formatRupiah(result.totalProposedBudget)}</span>
            </div>
            <div className="p-3 bg-slate-50 rounded">
              <span className="block text-[9px] uppercase font-bold text-slate-400 tracking-wider">Batas Wajar Audit</span>
              <span className="text-xs font-mono font-medium text-emerald-700 tracking-tight">{formatRupiah(result.totalEstimatedFairBudget)}</span>
            </div>
            <div className="p-3 bg-slate-900 text-white rounded">
              <span className="block text-[9px] uppercase font-bold text-slate-400 tracking-wider">Potensi Hemat</span>
              <span className="text-xs font-mono font-medium text-red-400 tracking-tight">{formatRupiah(result.totalPotentialSaving)}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Red Flags (If any match) */}
      {result.redFlags && result.redFlags.length > 0 && (
        <div className="p-5 bg-red-50/50 border border-red-100 rounded-xl">
          <div className="flex items-center gap-2 mb-3">
            <AlertTriangle className="w-4 h-4 text-red-600 shrink-0" />
            <h3 className="text-[10px] font-bold uppercase tracking-widest text-red-700">
              🚩 Red Flags Terdeteksi
            </h3>
          </div>
          <ul className="grid grid-cols-1 md:grid-cols-2 gap-2">
            {result.redFlags.map((flag, idx) => (
              <li key={idx} className="flex items-start gap-1.5 text-xs text-red-800 font-medium">
                <span className="shrink-0 text-red-500 font-bold">•</span>
                <span>{flag}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Section 2. MARKUP DETECTOR AND FINANCIAL TABLING */}
      <div className="p-6 bg-white border border-slate-200 rounded-xl space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <div>
              <h2 className="text-[10px] font-bold uppercase tracking-widest text-[#94a3b8]">
                🚩 Financial Findings
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">Analisis perbandingan harga satuan usulan terhadap batas pasar wajar</p>
            </div>
          </div>

          {/* Quick Filters */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative w-48 sm:w-56">
              <Search className="absolute left-3 top-2.5 w-3.5 h-3.5 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari item RAB..."
                className="w-full pl-9 pr-4 py-1.5 bg-white border border-slate-200 rounded text-xs outline-none focus:border-slate-800 transition text-slate-800"
              />
            </div>

            <div className="flex items-center border border-slate-200 rounded bg-slate-50 p-0.5 text-[10px]">
              {["All", "High", "Medium", "Low"].map((level) => (
                <button
                  key={level}
                  onClick={() => setFilterRisk(level)}
                  className={`px-3 py-1 rounded transition outline-none font-bold uppercase tracking-wider ${
                    filterRisk === level
                      ? "bg-white text-slate-900 shadow-xs"
                      : "text-slate-400 hover:text-slate-700"
                  }`}
                >
                  {level === "All" ? "Semua" : level}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Dynamic Responsive Audit Table - Extreme Minimalism */}
        <div className="border border-slate-200 rounded overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-[9px] font-bold text-slate-400 uppercase tracking-widest font-mono">
                  <th className="py-2.5 px-4">Item Description</th>
                  <th className="py-2.5 px-4 text-center">Qty / Vol</th>
                  <th className="py-2.5 px-4 text-right">Proposed Price</th>
                  <th className="py-2.5 px-4 text-right">Estimated Fair</th>
                  <th className="py-2.5 px-4 text-center">Variance</th>
                  <th className="py-2.5 px-4 text-right">Potential Saving</th>
                  <th className="py-2.5 px-4 text-center">Risk</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {filteredFindings.length > 0 ? (
                  filteredFindings.map((item, idx) => {
                    const isMarkedUp = item.markupAmount > 0;
                    return (
                      <tr key={idx} className="hover:bg-slate-50 bg-white transition duration-150 font-mono">
                        <td className="py-3 px-4 font-sans text-slate-900 max-w-[240px] break-words">
                          <div>
                            <span className="font-semibold text-slate-800 block text-xs">{item.itemName}</span>
                            {(isMarkedUp || item.riskLevel === "High" || item.riskLevel === "Medium") ? (
                              <span className={`text-[10px] font-normal block mt-1 leading-relaxed italic p-2 rounded ${
                                item.riskLevel === "High" ? "bg-red-50/40 text-red-600" : "bg-amber-50/40 text-amber-700"
                              }`}>
                                🕵️ {item.reason}
                              </span>
                            ) : (
                              <span className="text-[10px] text-slate-400 block mt-0.5">Wajar: {item.reason}</span>
                            )}
                          </div>
                        </td>
                        <td className="py-3 px-4 text-center text-slate-600 whitespace-nowrap">
                          {item.proposedQty} {item.proposedUnit}
                        </td>
                        <td className="py-3 px-4 text-right text-slate-500 whitespace-nowrap">
                          {formatRupiah(item.proposedPrice)}
                        </td>
                        <td className="py-3 px-4 text-right text-slate-400 whitespace-nowrap">
                          {formatRupiah(item.estimatedFairPrice)}
                        </td>
                        <td className="py-3 px-4 text-center">
                          {isMarkedUp ? (
                            <span className="text-red-600 font-bold">
                              +{item.markupPercentage}%
                            </span>
                          ) : (
                            <span className="text-slate-400">
                              0%
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-4 text-right text-slate-900 font-bold whitespace-nowrap">
                          {isMarkedUp ? formatRupiah(item.markupAmount) : "-"}
                        </td>
                        <td className="py-3 px-4 text-center whitespace-nowrap">
                          <span
                            className={`px-1.5 py-0.5 text-[8px] uppercase tracking-wider font-bold rounded ${
                              item.riskLevel === "High"
                                ? "bg-red-50 text-red-600 border border-red-100"
                                : item.riskLevel === "Medium"
                                ? "bg-amber-50 text-amber-700 border border-amber-100"
                                : "bg-emerald-50 text-emerald-700 border border-emerald-100"
                            }`}
                          >
                            {item.riskLevel}
                          </span>
                        </td>
                      </tr>
                    );
                  })
                ) : (
                  <tr>
                    <td colSpan={7} className="py-8 text-center text-slate-400 font-medium">
                      Tidak ada temuan yang cocok dengan filter atau pencarian.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Section 3. WEAK LOGIC & TIMELINES WARNINGS */}
      <div className="p-6 bg-white border border-slate-200 rounded-xl space-y-4">
        <div className="flex items-center gap-2">
          <div className="h-1.5 w-1.5 bg-slate-900 rounded-full"></div>
          <h2 className="text-[10px] font-bold uppercase tracking-widest text-slate-400">
            ⚠️ Logic & Operations
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {result.operationalFindings.map((finding, idx) => (
            <div
              key={idx}
              className="p-4 rounded border border-slate-200 bg-white hover:bg-slate-50 transition duration-150 flex gap-3 text-left"
            >
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="text-[9px] uppercase font-black bg-amber-50 text-amber-800 px-1.5 py-0.5 rounded">
                    {finding.type}
                  </span>
                </div>
                <h4 className="text-xs font-bold text-slate-800 pt-1 leading-normal">
                  {finding.finding}
                </h4>
                <p className="text-[11px] text-slate-500 leading-relaxed font-sans">
                  <strong className="text-slate-600 font-semibold block mt-1">Impact:</strong>
                  {finding.impact}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Section 5. PROBING QUESTIONS (REKOMENDASI TINDAKAN) */}
      <div className="p-6 bg-white border border-slate-200 rounded-xl space-y-4">
        <div className="flex items-center gap-2">
          <div className="h-1.5 w-1.5 bg-slate-900 rounded-full"></div>
          <h2 className="text-[10px] font-bold uppercase tracking-widest text-[#94a3b8]">
            Probing Questions & Audit Verdict
          </h2>
        </div>

        <div className="space-y-3">
          {result.probingQuestions.map((prob, idx) => (
            <div
              key={idx}
              className="p-4 border border-slate-200 bg-slate-50/45 hover:bg-white transition rounded flex flex-col sm:flex-row sm:items-start justify-between gap-4 text-left"
            >
              <div className="space-y-2 flex-1">
                <div className="flex items-center gap-2">
                  <span className="text-[9px] font-mono font-bold text-slate-400">QUEST 0{idx + 1}</span>
                  <span className="text-[9px] font-bold uppercase py-0.5 px-2 bg-slate-100 border border-slate-200 rounded text-slate-700">
                    Target: {prob.target}
                  </span>
                </div>
                <p className="text-xs font-medium text-slate-950 leading-relaxed italic pr-4">
                  "{prob.question}"
                </p>
                <p className="text-[11px] text-slate-400 leading-normal">
                  <span className="font-semibold text-slate-500 uppercase text-[9px] tracking-wider">Misi Klarifikasi:</span> {prob.reason}
                </p>
              </div>

              <button
                onClick={() => handleCopyQuestion(prob.question, idx)}
                className="self-start sm:self-center px-3 py-1.5 bg-white border border-slate-200 hover:border-slate-400 transition rounded text-[9px] font-bold uppercase tracking-widest text-slate-500 hover:text-slate-800 flex items-center gap-1 shrink-0 cursor-pointer outline-none"
              >
                {copiedIndex === idx ? (
                  <>
                    <Check className="w-3 h-3 text-emerald-600" />
                    Copied
                  </>
                ) : (
                  <>
                    <Copy className="w-3 h-3" />
                    Copy Quote
                  </>
                )}
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
