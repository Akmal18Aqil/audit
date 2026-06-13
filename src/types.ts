export interface ReferencePrice {
  id: string;
  itemName: string;
  maxPrice: number;
  category: "Hardware" | "Software" | "Developer" | "Logistics" | "Others";
}

export interface MarkupFinding {
  itemName: string;
  proposedPrice: number;
  proposedQty: number;
  proposedUnit: string;
  proposedTotal: number;
  estimatedFairPrice: number;
  estimatedFairTotal: number;
  markupAmount: number;
  markupPercentage: number;
  reason: string;
  riskLevel: "Low" | "Medium" | "High";
}

export interface OperationalFinding {
  finding: string;
  impact: string;
  type: "Timeline" | "Sumber Daya" | "Overpromising" | "Solusi-Masalah" | "Lainnya";
}

export interface ProbingQuestion {
  question: string;
  target: string;
  reason: string;
}

export interface AuditResult {
  overallScore: number;
  scoreReason: string;
  status: "Aman" | "Berisiko Rendah" | "Berisiko Tinggi" | "Ditolak";
  executiveSummary: string;
  markupFindings: MarkupFinding[];
  operationalFindings: OperationalFinding[];
  redFlags: string[];
  probingQuestions: ProbingQuestion[];
  totalProposedBudget: number;
  totalEstimatedFairBudget: number;
  totalPotentialSaving: number;
}

export interface ProposalInput {
  title: string;
  proposalText: string;
  budgetTableText: string;
  customReferenceRules: string;
  useAiMarketSearch?: boolean;
}
