import { AnalyzeRequestBody, DashboardPayload } from "@/lib/types";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8000/api";

function getAuthHeaders(): HeadersInit {
  const token = typeof window !== "undefined" ? localStorage.getItem("accessToken") : null;
  return {
    "Content-Type": "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

function getAuthHeadersMultiPart(): HeadersInit {
  const token = typeof window !== "undefined" ? localStorage.getItem("accessToken") : null;
  return {
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

async function parseJsonOrThrow(response: Response) {
  const contentType = response.headers.get("content-type") || "";
  const body = contentType.includes("application/json") ? await response.json() : await response.text();

  if (!response.ok) {
    const detail = typeof body === "string" ? body : body?.detail || body?.error || "Error inesperado";
    throw new Error(`HTTP ${response.status}: ${detail}`);
  }

  return body;
}

export async function fetchSummary(companyName: string): Promise<DashboardPayload> {
  const url = new URL(`${API_BASE_URL}/intangibles/summary/`);
  url.searchParams.set("company_name", companyName);

  const response = await fetch(url.toString(), {
    method: "GET",
    headers: getAuthHeaders(),
    cache: "no-store",
  });

  return parseJsonOrThrow(response);
}

export async function analyzeIntangibles(body: AnalyzeRequestBody): Promise<{ assessment_id: number; summary: DashboardPayload }> {
  const response = await fetch(`${API_BASE_URL}/intangibles/analyze/`, {
    method: "POST",
    headers: getAuthHeaders(),
    body: JSON.stringify(body),
  });

  return parseJsonOrThrow(response);
}

export async function fetchCompanies(): Promise<{ id: number; name: string }[]> {
  const url = new URL(`${API_BASE_URL}/intangibles/companies/`);

  const response = await fetch(url.toString(), {
    method: "GET",
    headers: getAuthHeaders(),
    cache: "no-store",
  });

  return parseJsonOrThrow(response);
}

export interface Evidence {
  id: number;
  file: string;
  description: string;
  uploaded_at: string;
}

export async function fetchEvidence(companyId: number): Promise<Evidence[]> {
  const url = `${API_BASE_URL}/intangibles/companies/${companyId}/evidence/`;
  const response = await fetch(url, { headers: getAuthHeaders(), cache: "no-store", method: "GET" });
  return parseJsonOrThrow(response);
}

export async function uploadEvidence(companyId: number, file: File, description: string = ""): Promise<Evidence> {
  const url = `${API_BASE_URL}/intangibles/companies/${companyId}/evidence/`;
  const formData = new FormData();
  formData.append("file", file);
  formData.append("description", description);

  const response = await fetch(url, {
    method: "POST",
    headers: getAuthHeadersMultiPart(),
    body: formData
  });
  return parseJsonOrThrow(response);
}

export async function toggleActionItem(itemId: number, isCompleted: boolean): Promise<any> {
  const url = `${API_BASE_URL}/intangibles/action-items/${itemId}/`;
  const response = await fetch(url, {
    method: "PUT",
    headers: getAuthHeaders(),
    body: JSON.stringify({ is_completed: isCompleted }),
  });
  return parseJsonOrThrow(response);
  return parseJsonOrThrow(response);
}

export interface OrganizationInvitation {
  id: number;
  email: string;
  token: string;
  is_accepted: boolean;
  created_at: string;
}

export async function fetchInvitations(): Promise<OrganizationInvitation[]> {
  const url = `${API_BASE_URL}/intangibles/invitations/`;
  const response = await fetch(url, {
    method: "GET",
    headers: getAuthHeaders(),
    cache: "no-store",
  });
  return parseJsonOrThrow(response);
}

export async function createInvitation(email: string): Promise<OrganizationInvitation> {
  const url = `${API_BASE_URL}/intangibles/invitations/`;
  const response = await fetch(url, {
    method: "POST",
    headers: getAuthHeaders(),
    body: JSON.stringify({ email }),
  });
  return parseJsonOrThrow(response);
}
