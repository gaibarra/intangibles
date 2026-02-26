"use client";

import { useState, useEffect } from "react";
import IntangiblesDashboard from "@/components/IntangiblesDashboard";
import ProtectedRoute from "@/components/ProtectedRoute";
import { fetchSummary, fetchCompanies } from "@/lib/api";
import { DashboardPayload } from "@/lib/types";
import { BuildingOfficeIcon, DocumentTextIcon, ChartBarIcon } from "@heroicons/react/24/outline";
import Link from "next/link";
import DataRoomPanel from "@/components/DataRoomPanel";

export default function IntangiblesPage() {
  const [companies, setCompanies] = useState<{ id: number; name: string }[]>([]);
  const [selectedCompany, setSelectedCompany] = useState<string>("");
  const [activeTab, setActiveTab] = useState<"dashboard" | "dataroom">("dashboard");
  const [data, setData] = useState<DashboardPayload | null>(null);
  const [loading, setLoading] = useState(false);
  const [initialLoad, setInitialLoad] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function loadCompanies() {
      try {
        const data = await fetchCompanies();
        setCompanies(data);
      } catch (err) {
        console.error("Error fetching companies:", err);
      } finally {
        setInitialLoad(false);
      }
    }
    loadCompanies();
  }, []);

  const handleSelectCompany = async (companyName: string) => {
    setSelectedCompany(companyName);
    setLoading(true);
    setError(null);
    setData(null);
    try {
      const summary = await fetchSummary(companyName.trim());
      setData(summary);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error al obtener resumen");
    } finally {
      setLoading(false);
    }
  };

  return (
    <ProtectedRoute>
      <div className="flex flex-col md:flex-row gap-6 min-h-[80vh]">
        {/* Sidebar CRM / Kanban */}
        <div className="w-full md:w-1/4 flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-bold text-gray-800">Tus Clientes</h2>
            <Link
              href="/intangibles-questionnaire"
              className="text-sm rounded bg-slate-900 px-3 py-1.5 text-white hover:bg-slate-800 transition-colors"
            >
              + Nuevo
            </Link>
          </div>

          <div className="bg-white rounded-lg border shadow-sm h-full flex flex-col">
            <div className="p-3 border-b bg-gray-50 flex items-center justify-between">
              <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider">
                Compañía
              </span>
              <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider bg-gray-200 px-2 py-0.5 rounded-full">
                {companies.length}
              </span>
            </div>

            <div className="flex-1 overflow-y-auto p-2 space-y-2">
              {initialLoad ? (
                <div className="p-4 flex justify-center">
                  <div className="h-5 w-5 animate-spin rounded-full border-2 border-slate-200 border-t-slate-900"></div>
                </div>
              ) : companies.length === 0 ? (
                <div className="p-4 text-center text-sm text-gray-500">
                  No tienes clientes registrados aún. Carga un cuestionario para empezar.
                </div>
              ) : (
                companies.map((company) => (
                  <button
                    key={company.id}
                    onClick={() => handleSelectCompany(company.name)}
                    className={`w-full text-left px-3 py-3 rounded-md border transition-all flex items-center gap-3 ${selectedCompany === company.name
                      ? "bg-slate-50 border-slate-900 shadow-sm ring-1 ring-slate-900"
                      : "bg-white border-gray-200 hover:border-slate-400 hover:shadow-sm"
                      }`}
                  >
                    <div className={`p-2 rounded-md ${selectedCompany === company.name ? "bg-slate-900 text-white" : "bg-gray-100 text-gray-500"}`}>
                      <BuildingOfficeIcon className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="font-medium text-sm text-gray-900">{company.name}</div>
                      <div className="text-xs text-gray-500 mt-0.5">Ver diagnóstico &rarr;</div>
                    </div>
                  </button>
                ))
              )}
            </div>
          </div>
        </div>

        {/* Dashboard Content */}
        <div className="w-full md:w-3/4 flex flex-col gap-4">
          <div className="bg-white rounded-lg border shadow-sm p-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <h1 className="text-2xl font-bold">Dashboard Analítico</h1>
              <p className="text-sm text-gray-500 mt-1">Selecciona una empresa del panel lateral para ver sus datos.</p>
            </div>

            {/* Fallback search/input if needed */}
            <div className="flex gap-2">
              <input
                className="w-full rounded border px-3 py-2 text-sm md:w-64"
                placeholder="Buscar por nombre..."
                value={selectedCompany}
                onChange={(e) => setSelectedCompany(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleSelectCompany(selectedCompany)}
              />
              <button
                className="rounded bg-slate-900 px-4 py-2 text-white text-sm disabled:opacity-50"
                onClick={() => handleSelectCompany(selectedCompany)}
                disabled={loading || !selectedCompany.trim()}
              >
                {loading ? "..." : "Consultar"}
              </button>
            </div>
          </div>

          <div className="flex-1">
            {error && <p className="rounded border border-red-200 bg-red-50 p-4 text-sm text-red-700">{error}</p>}

            {loading ? (
              <div className="bg-white rounded-lg border shadow-sm p-12 flex flex-col items-center justify-center gap-4">
                <div className="h-8 w-8 animate-spin rounded-full border-4 border-slate-200 border-t-slate-900"></div>
                <p className="text-gray-500 font-medium">Cargando datos de la empresa...</p>
              </div>
            ) : data ? (
              <>
                <div className="mb-4 flex gap-4 border-b pb-2">
                  <button
                    onClick={() => setActiveTab("dashboard")}
                    className={`flex items-center gap-2 px-3 py-1 border-b-2 font-medium transition-colors ${activeTab === "dashboard" ? "border-slate-900 text-slate-900" : "border-transparent text-gray-500 hover:text-gray-800"}`}
                  >
                    <ChartBarIcon className="w-5 h-5" /> Resultados IA
                  </button>
                  <button
                    onClick={() => setActiveTab("dataroom")}
                    className={`flex items-center gap-2 px-3 py-1 border-b-2 font-medium transition-colors ${activeTab === "dataroom" ? "border-slate-900 text-slate-900" : "border-transparent text-gray-500 hover:text-gray-800"}`}
                  >
                    <DocumentTextIcon className="w-5 h-5" /> Data Room
                  </button>
                </div>

                {activeTab === "dashboard" ? (
                  <IntangiblesDashboard data={data} />
                ) : (
                  <DataRoomPanel companyId={companies.find(c => c.name === selectedCompany)?.id || 0} companyName={selectedCompany} />
                )}
              </>
            ) : (
              <div className="bg-slate-50 border border-dashed border-gray-300 rounded-lg p-12 flex flex-col items-center justify-center text-center">
                <BuildingOfficeIcon className="w-12 h-12 text-gray-300 mb-3" />
                <h3 className="text-lg font-medium text-gray-900">Sin empresa seleccionada</h3>
                <p className="mt-1 text-sm text-gray-500 max-w-sm">
                  Selecciona un cliente de la lista para visualizar su evaluación de activos intangibles y oportunidades de negocio.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </ProtectedRoute>
  );
}
