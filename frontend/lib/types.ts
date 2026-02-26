export type EvidenceStatus = "OK" | "PARCIAL" | "FALTA";

export type ActionItem = {
  id: number;
  description: string;
  is_completed: boolean;
};

export type DashboardPayload = {
  company_name: string;
  overall_evidence_score_0_100: number;
  main_risks: string[];
  next_actions: string[];
  actionable_tasks?: ActionItem[];
  assessment_id?: number;
  top_intangible_candidates: Array<{
    name: string;
    why: string;
    evidence_status: EvidenceStatus;
  }>;
  candidates: Array<{
    candidate_id: string;
    name: string;
    category:
    | "Marca"
    | "Relación con clientes"
    | "Propiedad intelectual"
    | "Tecnología y datos"
    | "Know-how"
    | "Convenios y derechos contractuales"
    | "Otros";
    evidence_status: EvidenceStatus;
    recognition_feasibility: "ALTA" | "MEDIA" | "BAJA" | "INFORMACIÓN INSUFICIENTE";
  }>;
  kpis: {
    revenue_last_3y?: Array<{ year: number; value: number }>;
    ebitda_last_3y?: Array<{ year: number; value: number }>;
  };
};

export type AnalyzeRequestBody = {
  company_name: string;
  version: string;
  answers_json: Record<string, unknown>;
};
