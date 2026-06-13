import React, { useState, useRef } from "react";
import { EXAMPLES, ExampleTemplate } from "../examplesData";
import { ProposalInput } from "../types";
import { Upload, HelpCircle, FileText, RefreshCw, AlertCircle, Sparkles, Trash2, Plus, Table, AlignLeft } from "lucide-react";

interface ProposalFormProps {
  onSubmit: (data: ProposalInput) => void;
  loading: boolean;
}

export default function ProposalForm({ onSubmit, loading }: ProposalFormProps) {
  const [selectedExample, setSelectedExample] = useState<string>("");
  const [title, setTitle] = useState<string>("");
  const [proposalText, setProposalText] = useState<string>("");
  const [budgetTableText, setBudgetTableText] = useState<string>("");
  const [customReferenceRules, setCustomReferenceRules] = useState<string>("");
  const [useAiMarketSearch, setUseAiMarketSearch] = useState<boolean>(true);

  interface RabItem {
    id: string;
    name: string;
    qty: string;
    price: string;
  }

  const [rabItems, setRabItems] = useState<RabItem[]>([
    { id: Math.random().toString(36).substring(7), name: "", qty: "", price: "" }
  ]);
  const [inputMode, setInputMode] = useState<"table" | "raw">("table");

  const [dragActive, setDragActive] = useState<boolean>(false);
  const [isParsing, setIsParsing] = useState<boolean>(false);
  const [isExtracting, setIsExtracting] = useState<boolean>(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const syncRawToTable = (text: string) => {
    const lines = text.split('\n').filter(line => line.trim().length > 0 && !line.includes('---'));
    const newItems = lines.map(line => {
      const parts = line.split('|').map(p => p.trim());
      return {
        id: Math.random().toString(36).substring(7),
        name: parts[0] || "",
        qty: parts[1] || "",
        price: parts[2] || ""
      };
    });
    
    if (newItems.length > 0) {
      setRabItems(newItems);
    } else {
      setRabItems([{ id: Math.random().toString(36).substring(7), name: "", qty: "", price: "" }]);
    }
  };

  const autoExtractTable = async () => {
    const textToScan = budgetTableText.trim() ? budgetTableText : proposalText;
    if (!textToScan.trim()) return;
    
    setIsExtracting(true);
    try {
      const res = await fetch("/api/extract-table", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rawText: textToScan })
      });
      if (!res.ok) throw new Error("Failed to extract");
      const data = await res.json();
      
      if (data.items && data.items.length > 0) {
        const extractedItems = data.items.map((it: any) => ({
          id: Math.random().toString(36).substring(7),
          name: it.name || "",
          qty: it.qty || "",
          price: it.price || ""
        }));
        setRabItems(extractedItems);
        
        // Sync back the clean version to the raw text state
        const newRaw = extractedItems
          .map((item: RabItem) => `${item.name} | ${item.qty} | ${item.price}`)
          .join('\n');
        setBudgetTableText(newRaw);
        setInputMode("table");
      }
    } catch (err) {
      console.error(err);
      alert("Gagal melakukan ekstraksi otomatis. Pastikan API key valid atau coba format manual.");
    } finally {
      setIsExtracting(false);
    }
  };

  const handleRabItemChange = (id: string, field: keyof RabItem, value: string) => {
    const newItems = rabItems.map(item => item.id === id ? { ...item, [field]: value } : item);
    setRabItems(newItems);
    
    const newRaw = newItems
      .filter(item => item.name || item.qty || item.price)
      .map(item => `${item.name} | ${item.qty} | ${item.price}`)
      .join('\n');
    setBudgetTableText(newRaw);
  };

  const addRabItem = () => {
    setRabItems([...rabItems, { id: Math.random().toString(36).substring(7), name: "", qty: "", price: "" }]);
  };

  const removeRabItem = (id: string) => {
    const newItems = rabItems.filter(item => item.id !== id);
    if (newItems.length === 0) {
      newItems.push({ id: Math.random().toString(36).substring(7), name: "", qty: "", price: "" });
    }
    setRabItems(newItems);
    
    const newRaw = newItems
      .filter(item => item.name || item.qty || item.price)
      .map(item => `${item.name} | ${item.qty} | ${item.price}`)
      .join('\n');
    setBudgetTableText(newRaw);
  };

  // Load selected template
  const handleLoadExample = (id: string) => {
    const example = EXAMPLES.find((ex) => ex.id === id);
    if (example) {
      setSelectedExample(id);
      setTitle(example.title);
      setProposalText(example.proposalText);
      setBudgetTableText(example.budgetTableText);
      syncRawToTable(example.budgetTableText);
      setCustomReferenceRules(example.customRules);
    }
  };

  const handleClear = () => {
    setSelectedExample("");
    setTitle("");
    setProposalText("");
    setBudgetTableText("");
    setRabItems([{ id: Math.random().toString(36).substring(7), name: "", qty: "", price: "" }]);
    setCustomReferenceRules("");
    setUseAiMarketSearch(true);
  };

  // Drag and drop handlers
  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const parseFileAndFill = async (file: File) => {
    const ext = file.name.substring(file.name.lastIndexOf(".")).toLowerCase();

    if (ext === ".pdf" || ext === ".docx") {
      setIsParsing(true);
      try {
        const formData = new FormData();
        formData.append("file", file);

        const res = await fetch("/api/parse-file", {
          method: "POST",
          body: formData,
        });

        if (!res.ok) throw new Error("Failed to parse file");
        const data = await res.json();
        const text = data.text;

        if (!proposalText) {
          setProposalText(text);
          if (!title) setTitle(file.name.replace(/\.[^/.]+$/, ""));
        } else {
          setBudgetTableText(text);
          syncRawToTable(text);
        }
      } catch (err) {
        console.error(err);
        alert("Gagal membaca file PDF/Word.");
      } finally {
        setIsParsing(false);
      }
      return;
    }

    const reader = new FileReader();
    reader.onload = (e) => {
      const text = e.target?.result as string;
      if (!text) return;

      if (file.name.endsWith(".csv")) {
        // Simple CSV to elegant text table conversion
        const rows = text.split("\n").map(line => line.trim()).filter(line => line.length > 0);
        const markdownLines = rows.map((row, idx) => {
          // split by comma or semi-colon
          const cols = row.split(/,|;/).map(c => c.replace(/^"|"$/g, "").trim());
          if (idx === 1 && rows.length > 1) {
            // Add spacer row after header
            const spacer = cols.map(() => "---").join(" | ");
            return cols.join(" | ") + "\n" + spacer;
          }
          return cols.join(" | ");
        });
        const joinedText = markdownLines.join("\n");
        setBudgetTableText(joinedText);
        syncRawToTable(joinedText);
        if (!title) setTitle(file.name.replace(/\.[^/.]+$/, ""));
      } else {
        // Standard text file
        if (!proposalText) {
          setProposalText(text);
          if (!title) setTitle(file.name.replace(/\.[^/.]+$/, ""));
        } else {
          setBudgetTableText(text);
          syncRawToTable(text);
        }
      }
    };
    reader.readAsText(file);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      parseFileAndFill(e.dataTransfer.files[0]);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      parseFileAndFill(e.target.files[0]);
    }
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit({
      title: title || "Proposal Proyek Tanpa Judul",
      proposalText,
      budgetTableText,
      customReferenceRules,
      useAiMarketSearch,
    });
  };

  return (
    <div className="space-y-8 animate-fadeIn" id="audit-input-form">
      {/* Header Presets / Few-Shot Calibration */}
      <div className="p-6 bg-white border border-slate-200 rounded-xl">
        <div className="flex items-center gap-2 mb-2">
          <div className="h-2 w-2 rounded-full bg-slate-900"></div>
          <span className="text-[10px] font-bold uppercase tracking-widest text-slate-400">
            Few-Shot Pre-calibration Targets (Indonesian Standards)
          </span>
        </div>
        <p className="text-xs text-slate-500 mb-5 max-w-2xl leading-relaxed font-sans">
          Pilih salah satu contoh profil audit di bawah ini untuk melihat bagaimana sistem mengonfirmasi mark-up biaya, ketiadaan redundansi waktu, dan merumuskan klarifikasi taktis.
        </p>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {EXAMPLES.map((example) => (
            <button
              key={example.id}
              type="button"
              onClick={() => handleLoadExample(example.id)}
              className={`p-4 text-left border rounded-lg transition duration-150 outline-none ${
                selectedExample === example.id
                  ? "border-slate-900 bg-slate-50 ring-1 ring-slate-900"
                  : "border-slate-200 hover:border-slate-300 bg-white"
              }`}
            >
              <div className="flex justify-between items-start gap-2 mb-2">
                <span className="font-semibold text-xs tracking-tight text-slate-800 break-words line-clamp-1">
                  {example.title}
                </span>
                <span
                  className={`text-[8px] uppercase tracking-wider px-2 py-0.5 rounded font-bold shrink-0 ${
                    example.expectedStatus === "Aman / Berisiko Rendah"
                      ? "bg-emerald-50 text-emerald-700 border border-emerald-100"
                      : "bg-red-50 text-red-600 border border-red-100"
                  }`}
                >
                  {example.expectedStatus}
                </span>
              </div>
              <p className="text-[11px] text-slate-400 line-clamp-2 leading-relaxed">
                {example.description}
              </p>
            </button>
          ))}
        </div>
      </div>

      <form onSubmit={handleFormSubmit} className="space-y-6">
        <div className="p-6 bg-white border border-slate-200 rounded-xl space-y-6">
          {/* Project Title */}
          <div>
            <label className="block text-[10px] font-bold uppercase tracking-widest text-slate-400 mb-2">
              Judul Proyek / Nama Proposal
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Contoh: Pembuatan Website Portal Dinas Kesehatan..."
              className="w-full px-4 py-2.5 bg-white border border-slate-200 focus:border-slate-950 focus:ring-1 focus:ring-slate-950 rounded transition outline-none text-slate-800 text-xs font-medium"
            />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Proposal Text */}
            <div className="flex flex-col">
              <div className="flex items-center justify-between mb-2">
                <label className="block text-[10px] font-bold uppercase tracking-widest text-slate-400">
                  Narasi & Deskripsi Proposal
                </label>
                <div className="group relative">
                  <HelpCircle className="w-3.5 h-3.5 text-slate-300 cursor-help" />
                  <div className="opacity-0 pointer-events-none group-hover:opacity-100 absolute bottom-full right-0 mb-2 w-64 p-3 bg-slate-900 text-white text-[10px] rounded shadow-lg transition duration-150 z-10 leading-relaxed font-sans">
                    Isi dengan deskripsi, teknologi stack, latar belakang masalah, dan spesifikasi umum proyek.
                  </div>
                </div>
              </div>
              <textarea
                value={proposalText}
                onChange={(e) => setProposalText(e.target.value)}
                placeholder="Tuliskan latar belakang masalah, timeline, dan solusi teknis yang diajukan..."
                className="w-full min-h-[280px] flex-1 p-4 bg-white border border-slate-200 focus:border-slate-950 rounded transition outline-none resize-y text-slate-800 text-xs leading-relaxed font-sans"
                required
              />
            </div>

            {/* Budget/RAB Table */}
            <div className="flex flex-col">
              <div className="flex items-center justify-between mb-2">
                <label className="block text-[10px] font-bold uppercase tracking-widest text-slate-400">
                  Rencana Anggaran Biaya (RAB)
                </label>
                <div className="group relative">
                  <HelpCircle className="w-3.5 h-3.5 text-slate-300 cursor-help" />
                  <div className="opacity-0 pointer-events-none group-hover:opacity-100 absolute bottom-full right-0 mb-2 w-64 p-3 bg-slate-900 text-white text-[10px] rounded shadow-lg transition duration-150 z-10 leading-relaxed font-sans">
                    Format tabel teks (CSV, tanda pipa | atau baris excel). Pisahkan item, jumlah, dan nilai nominal.
                  </div>
                </div>
              </div>

              {/* Premium Drag and Drop Zone */}
              <div
                onDragEnter={handleDrag}
                onDragOver={handleDrag}
                onDragLeave={handleDrag}
                onDrop={handleDrop}
                className={`relative group overflow-hidden border-2 border-dashed rounded-xl p-8 mb-4 transition-all duration-300 ease-in-out flex flex-col items-center justify-center text-center cursor-pointer ${
                  dragActive
                    ? "border-indigo-500 bg-indigo-50/60 shadow-lg shadow-indigo-500/10 scale-[1.01]"
                    : "border-slate-200 hover:border-indigo-300 hover:bg-slate-50/80 hover:shadow-md"
                }`}
                onClick={() => fileInputRef.current?.click()}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".csv,.txt,.pdf,.docx"
                  className="hidden"
                  onChange={handleFileChange}
                  disabled={isParsing}
                />
                
                <div className={`p-4 rounded-full mb-4 transition-transform duration-300 ${dragActive ? 'bg-indigo-100 scale-110' : 'bg-slate-100 group-hover:bg-indigo-50 group-hover:scale-110'}`}>
                  {isParsing ? (
                    <RefreshCw className="w-6 h-6 text-indigo-500 animate-spin" />
                  ) : (
                    <Upload className={`w-6 h-6 transition-colors duration-300 ${dragActive ? 'text-indigo-600' : 'text-slate-500 group-hover:text-indigo-500'}`} />
                  )}
                </div>

                <div className="space-y-1">
                  <p className={`text-sm font-semibold transition-colors duration-300 ${dragActive ? 'text-indigo-700' : 'text-slate-700 group-hover:text-indigo-900'}`}>
                    {dragActive ? "Lepaskan file di sini..." : isParsing ? "Sedang memproses dokumen..." : "Drag & drop file dokumen Anda di sini"}
                  </p>
                  <p className="text-[11px] text-slate-500 font-medium">
                    atau <span className="text-indigo-600 font-semibold group-hover:underline">klik untuk menelusuri komputer Anda</span>
                  </p>
                </div>
                
                <div className="flex items-center gap-2 mt-4 opacity-70">
                  <span className="text-[9px] font-bold uppercase tracking-wider text-slate-400 bg-slate-100 border border-slate-200 px-2 py-0.5 rounded-full">PDF</span>
                  <span className="text-[9px] font-bold uppercase tracking-wider text-slate-400 bg-slate-100 border border-slate-200 px-2 py-0.5 rounded-full">DOCX</span>
                  <span className="text-[9px] font-bold uppercase tracking-wider text-slate-400 bg-slate-100 border border-slate-200 px-2 py-0.5 rounded-full">CSV</span>
                  <span className="text-[9px] font-bold uppercase tracking-wider text-slate-400 bg-slate-100 border border-slate-200 px-2 py-0.5 rounded-full">TXT</span>
                </div>
              </div>

              {/* Premium Textarea / Dynamic Table Toggle */}
              <div className="relative group flex flex-col flex-1 border border-slate-200 rounded-xl overflow-hidden shadow-inner bg-white">
                <div className="w-full px-4 py-2.5 bg-slate-50/90 backdrop-blur border-b border-slate-200 z-10 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <FileText className="w-3.5 h-3.5 text-slate-400" />
                    <span className="text-[10px] font-bold uppercase tracking-widest text-slate-500">Data RAB</span>
                  </div>
                  
                  {/* Mode Toggle */}
                  <div className="flex items-center gap-2">
                    {(budgetTableText.trim().length > 0 || proposalText.trim().length > 0) && (
                      <button
                        type="button"
                        onClick={autoExtractTable}
                        disabled={isExtracting}
                        className="flex items-center gap-1.5 px-3 py-1.5 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 text-indigo-700 rounded-md text-[9px] font-bold uppercase tracking-widest transition-all cursor-pointer disabled:opacity-50 whitespace-nowrap shadow-sm"
                        title="Ekstrak otomatis RAB dari teks proposal/dokumen dengan AI"
                      >
                        {isExtracting ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
                        {isExtracting ? "Memproses..." : "Auto-Format AI"}
                      </button>
                    )}
                    <div className="flex bg-slate-200/70 p-0.5 rounded-md">
                      <button
                        type="button"
                        onClick={() => setInputMode("table")}
                        className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-[9px] font-bold uppercase tracking-widest transition-all ${
                          inputMode === "table" ? "bg-white text-indigo-600 shadow-sm" : "text-slate-500 hover:text-slate-700"
                        }`}
                      >
                        <Table className="w-3.5 h-3.5" /> Tabel
                      </button>
                      <button
                        type="button"
                        onClick={() => setInputMode("raw")}
                        className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-[9px] font-bold uppercase tracking-widest transition-all ${
                          inputMode === "raw" ? "bg-white text-indigo-600 shadow-sm" : "text-slate-500 hover:text-slate-700"
                        }`}
                      >
                        <AlignLeft className="w-3.5 h-3.5" /> Raw Text
                      </button>
                    </div>
                  </div>
                </div>

                {inputMode === "raw" ? (
                  <textarea
                    value={budgetTableText}
                    onChange={(e) => {
                      setBudgetTableText(e.target.value);
                      syncRawToTable(e.target.value);
                    }}
                    placeholder="Contoh format:&#10;Laptop Asus i7 | 5 Unit | Rp 18.000.000&#10;Server Cloud Enterprise | 12 Bulan | Rp 15.000.000"
                    className="w-full min-h-[220px] flex-1 p-4 bg-transparent focus:bg-indigo-50/10 focus:ring-inset focus:ring-2 focus:ring-indigo-500/20 transition-all duration-300 outline-none resize-y text-slate-700 text-[13px] font-mono leading-relaxed"
                    required={rabItems.length <= 1 && !rabItems[0].name}
                  />
                ) : (
                  <div className="flex-1 p-4 flex flex-col gap-1 min-h-[220px]">
                    <div className="grid grid-cols-12 gap-3 mb-2 px-1">
                      <div className="col-span-5 text-[10px] font-bold text-slate-400 uppercase tracking-widest">Nama Item / Pekerjaan</div>
                      <div className="col-span-3 text-[10px] font-bold text-slate-400 uppercase tracking-widest">Kuantitas & Satuan</div>
                      <div className="col-span-3 text-[10px] font-bold text-slate-400 uppercase tracking-widest">Harga Total</div>
                      <div className="col-span-1"></div>
                    </div>
                    
                    <div className="space-y-1.5">
                      {rabItems.map((item) => (
                        <div key={item.id} className="grid grid-cols-12 gap-3 items-center group hover:bg-slate-50 p-1 -mx-1 rounded-lg transition-colors">
                          <div className="col-span-5">
                            <input
                              type="text"
                              value={item.name}
                              onChange={(e) => handleRabItemChange(item.id, "name", e.target.value)}
                              placeholder="Cth: Laptop Asus i7"
                              className="w-full px-3 py-2 text-xs text-slate-700 bg-white border border-slate-200 rounded-md focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 outline-none transition-all shadow-sm"
                              required={inputMode === "table" && rabItems.length === 1}
                            />
                          </div>
                          <div className="col-span-3">
                            <input
                              type="text"
                              value={item.qty}
                              onChange={(e) => handleRabItemChange(item.id, "qty", e.target.value)}
                              placeholder="Cth: 5 Unit"
                              className="w-full px-3 py-2 text-xs text-slate-700 bg-white border border-slate-200 rounded-md focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 outline-none transition-all shadow-sm"
                            />
                          </div>
                          <div className="col-span-3">
                            <input
                              type="text"
                              value={item.price}
                              onChange={(e) => handleRabItemChange(item.id, "price", e.target.value)}
                              placeholder="Cth: Rp 18.000.000"
                              className="w-full px-3 py-2 text-xs font-mono text-slate-700 bg-white border border-slate-200 rounded-md focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 outline-none transition-all shadow-sm"
                            />
                          </div>
                          <div className="col-span-1 flex justify-center">
                            <button
                              type="button"
                              onClick={() => removeRabItem(item.id)}
                              className="p-1.5 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-md transition-colors opacity-50 group-hover:opacity-100"
                              title="Hapus baris"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                    
                    <button
                      type="button"
                      onClick={addRabItem}
                      className="mt-3 w-full py-2.5 flex items-center justify-center gap-1.5 text-[10px] font-bold uppercase tracking-widest text-indigo-600 bg-indigo-50/50 hover:bg-indigo-50 border border-indigo-200 border-dashed rounded-lg transition-colors shadow-sm"
                    >
                      <Plus className="w-4 h-4" /> Tambah Baris RAB
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Core reference pricing rules / policies */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="block text-[10px] font-bold uppercase tracking-widest text-slate-400">
                Standar Harga Acuan Kustom / Kebijakan Kantor (Opsional)
              </label>
              <div className="group relative">
                <HelpCircle className="w-3.5 h-3.5 text-slate-300 cursor-help" />
                <div className="opacity-0 pointer-events-none group-hover:opacity-100 absolute bottom-full right-0 mb-2 w-64 p-3 bg-slate-900 text-white text-[10px] rounded shadow-lg transition duration-150 z-10 leading-relaxed font-sans">
                  Aturan kustomisasi margin. Jika diisi, sistem menyelaraskan kewajaran terhadap parameter ini secara ketat.
                </div>
              </div>
            </div>
            <textarea
              value={customReferenceRules}
              onChange={(e) => setCustomReferenceRules(e.target.value)}
              placeholder="Contoh:&#10;1. Anggaran sewa cloud tidak boleh melebihi Rp 2.000.000 / bulan&#10;2. Pengadaan laptop standard maksimal Rp 15.000.000 per unit"
              className="w-full h-24 p-3 bg-white border border-slate-200 focus:border-slate-950 rounded transition outline-none resize-none text-slate-800 text-xs font-sans leading-relaxed text-slate-600 focus:text-slate-900"
            />
          </div>

          {/* AI Market Scan Dynamic Grounding Option */}
          <div 
            id="ai-market-search-toggle-container"
            className="p-5 bg-slate-50 border border-slate-200 rounded-lg flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition duration-150"
          >
            <div className="space-y-1">
              <div className="flex items-center gap-2 flex-wrap">
                <Sparkles className="w-3.5 h-3.5 text-slate-800" />
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-800">
                  Pindai & Cari Standar Pasar dengan AI (Real-time Market Search)
                </span>
                <span 
                  id="recommended-badge"
                  className="bg-slate-900 text-white text-[8px] font-mono uppercase px-1.5 py-0.5 rounded tracking-widest font-bold"
                >
                  RECOMMENDED
                </span>
              </div>
              <p className="text-[11px] text-slate-500 max-w-2xl leading-relaxed font-sans">
                AI akan secara mandiri mengaktifkan model pencarian web (Web Search Grounding) untuk melacak harga wajar terkini di pasar Indonesia (e.g., e-commerce Tokopedia/Shopee, vendor hardware, cloud service price list, atau indeks gaji developer) terupdate, sehingga Anda tidak perlu mendefinisikan batas standard secara manual.
              </p>
            </div>
            
            <label 
              id="ai-slider-switch-label"
              className="relative inline-flex items-center cursor-pointer select-none shrink-0"
            >
              <input
                id="ai-market-search-checkbox"
                type="checkbox"
                checked={useAiMarketSearch}
                onChange={(e) => setUseAiMarketSearch(e.target.checked)}
                className="sr-only peer"
              />
              <div className="w-10 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[4px] after:left-[4px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-slate-900"></div>
            </label>
          </div>
        </div>

        {/* Buttons */}
        <div className="flex gap-4 items-center justify-end">
          <button
            type="button"
            onClick={handleClear}
            className="px-4 py-2 border border-slate-200 hover:border-slate-400 bg-white text-slate-500 hover:text-slate-800 text-xs font-bold uppercase tracking-widest rounded transition outline-none"
          >
            Bersihkan
          </button>
          <button
            type="submit"
            disabled={loading}
            className="px-5 py-2.5 bg-slate-900 hover:bg-slate-800 disabled:bg-slate-200 text-white font-bold text-xs uppercase tracking-widest rounded transition duration-150 outline-none flex items-center justify-center gap-2 cursor-pointer disabled:cursor-not-allowed"
          >
            {loading ? (
              <>
                <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                Auditing...
              </>
            ) : (
              <>
                Run Financial Audit
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
