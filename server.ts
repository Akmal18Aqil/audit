import express from "express";
import path from "path";
import { fileURLToPath } from "url";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";
import dotenv from "dotenv";
import multer from "multer";
import { PDFParse } from "pdf-parse";
import mammoth from "mammoth";

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.use(express.json({ limit: "50mb" }));

// Initialize Gemini Client safely using the server-side environment key
const apiKey = process.env.GEMINI_API_KEY;
let aiClient: GoogleGenAI | null = null;

function getAiClient(): GoogleGenAI {
  if (!aiClient) {
    if (!apiKey) {
      throw new Error("GEMINI_API_KEY environment variable is not configured. Please set it in Settings > Secrets.");
    }
    aiClient = new GoogleGenAI({
      apiKey: apiKey,
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        },
      },
    });
  }
  return aiClient;
}

// API Routes
app.post("/api/audit", async (req, res) => {
  try {
    const { proposalText, budgetTableText, customReferenceRules, useAiMarketSearch } = req.body;

    if (!proposalText && !budgetTableText) {
      return res.status(400).json({ error: "Proposal text or budget table text is required." });
    }

    const ai = getAiClient();

    const systemInstruction = `Anda adalah seorang Auditor Senior, Analis Keuangan, dan Procurement Manager yang sangat berpengalaman dan bermata elang (eagle-eyed).
Keahlian khusus Anda adalah mendeteksi markup harga, hidden costs, duplikasi anggaran, ketidaksesuaian logis, dan inefisiensi anggaran dalam proposal proyek dan rencana anggaran biaya (RAB).

Tugas Anda adalah:
1. Menganalisis teks proposal untuk mengevaluasi timeline, keselarasan solusi dengan masalah, risiko (misalnya spesifikasi mengunci merek, vendor tunggal), dan kualifikasi tim.
2. Memeriksa detail RAB baris demi baris. Bandingkan dengan standar harga pasar wajar di Indonesia. 
   - Deteksi item yang harganya tidak wajar (markup) atau volumenya berlebihan.
   - Deteksi biaya tersembunyi (hidden costs) atau tumpang tindih anggaran.
   - Untuk SETIAP item RAB yang terdeteksi, tentukan estimasi harga wajar unitnya (dalam mata uang Rupiah IDR) secara objektif dan tulis alasan auditnya secara logis dalam bahasa Indonesia yang profesional.
3. Berikan penilaian Skor Kelayakan (0 - 100) dan klasifikasi Status Kelayakan: "Aman", "Berisiko Rendah", "Berisiko Tinggi", atau "Ditolak".
4. Berikan pertanyaan klarifikasi/probing taktis (3-5 baris) untuk memvalidasi kejanggalan atau menekan harga negosiasi.

PENTING:
- Sediakan hasil analisis finansial dengan mencocokkan setiap item yang diinput. Jika harga dirasa wajar, tetap masukkan ke dalam markupFindings tetapi set estimasi harga wajar (estimatedFairPrice) sama dengan harga proposal (proposedPrice) dan beri tanda RiskLevel "Low" dengan alasan harga wajar.
- Sediakan output dalam format JSON yang valid sesuai dengan skema yang didefinisikan.`;

    let prompt = `Berikut adalah detail Proposal Proyek dan Rencana Anggaran Biaya (RAB) yang perlu diaudit secara menyeluruh:

=== TEKS PROPOSAL ===
${proposalText || "Tidak ada teks proposal terlampir."}

=== DETAIL BIROKRASI / BUDGET RAB ===
${budgetTableText || "Tidak ada rincian anggaran terlampir."}

=== ACUAN ATURAN / HARGA STANDAR KUSTOM (OPSIONAL) ===
${customReferenceRules || "Gunakan patokan harga pasar wajar Indonesia standar."}

Lakukan analisis mendalam dan hasilkan evaluasi dalam format JSON yang terstruktur. Pastikan harga wajar diestimasi secara logis dan realistis dalam Rupiah (IDR). Semua mata uang adalah numerik tanpa format pemisah titik/koma (e.g., 15000000).`;

    if (useAiMarketSearch) {
      prompt += `\n\nPENTING: Gunakan kemampuan pencarian web (Web Search Grounding) untuk mencari harga pasaran riil terbaru di pasar Indonesia (misal Tokopedia, Shopee, Asus/Lenovo Indonesia, harga sewa AWS/GCP, atau standar gaji dev lokal). Masukkan hasil referensi/kisaran harga terkini dari pencarian Anda tersebut ke dalam properti "reason" tiap item agar transparan!`;
    }

    const config: any = {
      systemInstruction: systemInstruction,
      responseMimeType: "application/json",
      responseSchema: {
          type: Type.OBJECT,
          required: [
            "overallScore",
            "scoreReason",
            "status",
            "executiveSummary",
            "markupFindings",
            "operationalFindings",
            "redFlags",
            "probingQuestions",
          ],
          properties: {
            overallScore: {
              type: Type.INTEGER,
              description: "Skor kelayakan proposal dari skala 0 (sangat buruk/fraud tinggi) hingga 100 (sangat wajar, efisien, transparan).",
            },
            scoreReason: {
              type: Type.STRING,
              description: "Penjelasan ringkas mengapa angka skor tersebut diberikan.",
            },
            status: {
              type: Type.STRING,
              description: "Klasifikasi kelayakan proyek: harus bernilai salah satu dari 'Aman' | 'Berisiko Rendah' | 'Berisiko Tinggi' | 'Ditolak'",
            },
            executiveSummary: {
              type: Type.STRING,
              description: "Ringkasan eksekutif sepanjang 1-2 paragraf mengenai hasil temuan audit dari sudut pandang Procurement Manager senior.",
            },
            markupFindings: {
              type: Type.ARRAY,
              description: "Rincian audit baris-demi-baris atas komponen biaya yang tercantum di RAB.",
              items: {
                type: Type.OBJECT,
                required: [
                  "itemName",
                  "proposedPrice",
                  "proposedQty",
                  "proposedUnit",
                  "estimatedFairPrice",
                  "reason",
                  "riskLevel",
                ],
                properties: {
                  itemName: {
                    type: Type.STRING,
                    description: "Nama barang atau jasa atau jasa tenaga ahli dari RAB.",
                  },
                  proposedPrice: {
                    type: Type.NUMBER,
                    description: "Harga satuan yang diajukan oleh pembuat proposal.",
                  },
                  proposedQty: {
                    type: Type.NUMBER,
                    description: "Jumlah/volume penawaran.",
                  },
                  proposedUnit: {
                    type: Type.STRING,
                    description: "Satuan ukuran (misalnya: unit, bulan, paket, orang-hari, lisensi).",
                  },
                  estimatedFairPrice: {
                    type: Type.NUMBER,
                    description: "Estimasi harga satuan yang wajar di pasar Indonesia menurut audit.",
                  },
                  reason: {
                    type: Type.STRING,
                    description: "Alasan audit penentuan kewajaran, rincian kejanggalan, atau justifikasi penyetujuan.",
                  },
                  riskLevel: {
                    type: Type.STRING,
                    description: "Tingkat risiko markup: 'Low' (jika harga wajar), 'Medium' (markup < 30%), atau 'High' (markup ekstrem > 30% atau mencurigakan).",
                  },
                },
              },
            },
            operationalFindings: {
              type: Type.ARRAY,
              description: "Kejanggalan logika, timeline yang aneh, tumpang tindih peran, atau taktik overpromising.",
              items: {
                type: Type.OBJECT,
                required: ["finding", "impact", "type"],
                properties: {
                  finding: {
                    type: Type.STRING,
                    description: "Deskripsi kejanggalan logika/operasional yang diidentifikasi.",
                  },
                  impact: {
                    type: Type.STRING,
                    description: "Dampak buruk dari kejanggalan ini terhadap keberhasilan proyek atau efisiensi pengeluaran.",
                  },
                  type: {
                    type: Type.STRING,
                    description: "Kategori kejanggalan: 'Timeline' | 'Sumber Daya' | 'Overpromising' | 'Solusi-Masalah' | 'Lainnya'",
                  },
                },
              },
            },
            redFlags: {
              type: Type.ARRAY,
              description: "Daftar singkat indikasi red flag kritis (misalnya: vendor lock-in, spesifikasi mengunci merek, jaminan tidak realistis).",
              items: { type: Type.STRING },
            },
            probingQuestions: {
              type: Type.ARRAY,
              description: "Pertanyaan konfrontatif taktis untuk melakukan konfirmasi terhadap pembuat proposal.",
              items: {
                type: Type.OBJECT,
                required: ["question", "target", "reason"],
                properties: {
                  question: {
                    type: Type.STRING,
                    description: "Pertanyaan probing yang tajam tetapi sopan.",
                  },
                  target: {
                    type: Type.STRING,
                    description: "Elemen target pertanyaan (misalnya: 'Infrastruktur Cloud', 'Lisensi Software', 'Dev Team', 'Operasional').",
                  },
                  reason: {
                    type: Type.STRING,
                    description: "Latar belakang mengapa auditor wajib mengajukan pertanyaan ini.",
                  },
                },
              },
            },
          },
        },
    };

    if (useAiMarketSearch) {
      config.tools = [{ googleSearch: {} }];
    }

    let response;
    try {
      response = await ai.models.generateContent({
        model: "gemini-3.5-flash",
        contents: prompt,
        config: config,
      });
    } catch (e: any) {
      if (e.message && e.message.includes("429") && useAiMarketSearch) {
        console.warn("Google Search Grounding quota exceeded (429). Retrying without search...");
        delete config.tools;
        // Adjust the prompt to not explicitly require web search anymore since it failed
        const fallbackPrompt = prompt.replace(
          "PENTING: Gunakan kemampuan pencarian web (Web Search Grounding) untuk mencari harga pasaran riil terbaru di pasar Indonesia (misal Tokopedia, Shopee, Asus/Lenovo Indonesia, harga sewa AWS/GCP, atau standar gaji dev lokal). Masukkan hasil referensi/kisaran harga terkini dari pencarian Anda tersebut ke dalam properti \"reason\" tiap item agar transparan!",
          "Catatan: Pencarian web dinonaktifkan karena limit API. Gunakan pengetahuan internal terbaik Anda untuk mengestimasi harga wajar di pasar Indonesia."
        );
        
        response = await ai.models.generateContent({
          model: "gemini-3.5-flash",
          contents: fallbackPrompt,
          config: config,
        });
      } else {
        throw e;
      }
    }

    const resultText = response.text;
    if (!resultText) {
      throw new Error("No response text received from Gemini API");
    }

    // Parse output
    const parsedResult = JSON.parse(resultText);

    // Enforce proper math and calculations server-side to guarantee precision
    let totalProposedBudget = 0;
    let totalEstimatedFairBudget = 0;

    const formattedMarkupFindings = parsedResult.markupFindings.map((finding: any) => {
      const qty = Number(finding.proposedQty) || 1;
      const proposedPrice = Number(finding.proposedPrice) || 0;
      const estimatedFairPrice = Number(finding.estimatedFairPrice) || proposedPrice;
      
      const proposedTotal = proposedPrice * qty;
      const estimatedFairTotal = estimatedFairPrice * qty;
      const markupAmount = Math.max(0, proposedTotal - estimatedFairTotal);
      
      // Calculate markup percentage from unit prices
      const markupPercentage = proposedPrice > estimatedFairPrice 
        ? Math.round(((proposedPrice - estimatedFairPrice) / estimatedFairPrice) * 100)
        : 0;

      totalProposedBudget += proposedTotal;
      totalEstimatedFairBudget += estimatedFairTotal;

      return {
        ...finding,
        proposedPrice,
        proposedQty: qty,
        estimatedFairPrice,
        proposedTotal,
        estimatedFairTotal,
        markupAmount,
        markupPercentage,
      };
    });

    const totalPotentialSaving = Math.max(0, totalProposedBudget - totalEstimatedFairBudget);

    const fullResult = {
      ...parsedResult,
      markupFindings: formattedMarkupFindings,
      totalProposedBudget,
      totalEstimatedFairBudget,
      totalPotentialSaving,
    };

    res.json(fullResult);
  } catch (error: any) {
    console.error("Audit error:", error);
    res.status(500).json({ error: error.message || "Internal server error during auditing" });
  }
});
// Endpoint to automatically extract unstructured raw text into structured RAB items
app.post("/api/extract-table", async (req, res) => {
  try {
    const { rawText } = req.body;
    if (!rawText) return res.status(400).json({ error: "Raw text is required" });

    const ai = getAiClient();
    const prompt = `Ekstrak rincian/item anggaran dari teks mentah berikut ini dan kembalikan sebagai array JSON. 
Format JSON yang diharapkan adalah array of object dengan 3 kunci:
1. "name": Nama Item/Pekerjaan
2. "qty": Kuantitas dan satuan (cth: "5 Unit", "12 Bulan")
3. "price": Harga total atau harga satuan (termasuk prefix Rp jika ada, cth: "Rp 10.000.000")

PENTING:
- Seringkali hasil copas/pdf memiliki baris-baris berurutan misal: Harga, lalu Qty, lalu Nama. Gabungkan ke dalam satu object yang benar secara logis.
- Abaikan baris yang tidak memiliki konteks anggaran.
- JIKA teks benar-benar tidak jelas, lakukan best-effort.

=== RAW TEXT ===
${rawText}`;

    const config: any = {
      systemInstruction: "Anda adalah asisten data entry AI. Tugas Anda mengubah raw text (hasil copas PDF/Word) yang berantakan menjadi struktur tabel anggaran (RAB) yang rapi dalam format JSON.",
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          required: ["name", "qty", "price"],
          properties: {
            name: { type: Type.STRING },
            qty: { type: Type.STRING },
            price: { type: Type.STRING }
          }
        }
      }
    };

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt,
      config: config,
    });

    const items = JSON.parse(response.text || "[]");
    res.json({ items });
  } catch (error: any) {
    console.error("Extract table error:", error);
    res.status(500).json({ error: error.message || "Failed to extract table" });
  }
});

// File parsing endpoint for PDF and Word
const upload = multer({ storage: multer.memoryStorage() });

app.post("/api/parse-file", upload.single("file"), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: "No file uploaded" });
    }

    const { originalname, buffer } = req.file;
    const ext = path.extname(originalname).toLowerCase();

    let extractedText = "";

    if (ext === ".pdf") {
      const parser = new PDFParse(new Uint8Array(buffer));
      const data = await parser.getText();
      extractedText = data.text;
    } else if (ext === ".docx") {
      const result = await mammoth.extractRawText({ buffer });
      extractedText = result.value;
    } else if (ext === ".txt" || ext === ".csv") {
      extractedText = buffer.toString("utf-8");
    } else {
      return res.status(400).json({ error: "Unsupported file type. Please upload .pdf, .docx, .txt, or .csv" });
    }

    res.json({ text: extractedText });
  } catch (error: any) {
    console.error("File parse error:", error);
    res.status(500).json({ error: error.message || "Failed to parse file" });
  }
});

// Setup Vite & static assets
async function startServer() {
  const PORT = 3000;

  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
