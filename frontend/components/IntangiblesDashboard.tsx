"use client";

import { useRef, useState } from "react";
import { useReactToPrint } from "react-to-print";
import { PrinterIcon } from "@heroicons/react/24/outline";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { DashboardPayload, ActionItem } from "@/lib/types";
import { toggleActionItem } from "@/lib/api";

type Props = {
  data: DashboardPayload;
};

export default function IntangiblesDashboard({ data }: Props) {
  const componentRef = useRef<HTMLDivElement>(null);
  const [tasks, setTasks] = useState<ActionItem[]>(data.actionable_tasks || []);

  const handleToggleTask = async (taskId: number, currentStatus: boolean) => {
    // Optimistic Update
    setTasks(prev => prev.map(t => t.id === taskId ? { ...t, is_completed: !currentStatus } : t));
    try {
      await toggleActionItem(taskId, !currentStatus);
    } catch (error) {
      console.error("Failed to toggle task", error);
      // Revert Optimistic Update
      setTasks(prev => prev.map(t => t.id === taskId ? { ...t, is_completed: currentStatus } : t));
    }
  };

  const byCategory = data.candidates.reduce<Record<string, number>>((acc, candidate) => {
    acc[candidate.category] = (acc[candidate.category] || 0) + 1;
    return acc;
  }, {});

  const byEvidence = data.candidates.reduce<Record<string, number>>((acc, candidate) => {
    acc[candidate.evidence_status] = (acc[candidate.evidence_status] || 0) + 1;
    return acc;
  }, {});

  const categoryChart = Object.entries(byCategory).map(([name, value]) => ({ name, value }));
  const evidenceChart = Object.entries(byEvidence).map(([name, value]) => ({ name, value }));

  const revenueSeries = data.kpis?.revenue_last_3y ?? [];
  const ebitdaSeries = data.kpis?.ebitda_last_3y ?? [];

  const financialSeries = revenueSeries.map((rev) => {
    const ebitda = ebitdaSeries.find((item) => item.year === rev.year);
    return {
      year: rev.year,
      revenue: rev.value,
      ebitda: ebitda?.value,
    };
  });

  const handlePrint = useReactToPrint({
    contentRef: componentRef,
    documentTitle: `Reporte_Intangibles_${data.company_name}`,
  });

  return (
    <div className="space-y-6">
      <div className="flex justify-end mb-4">
        <button
          onClick={() => handlePrint()}
          className="flex items-center gap-2 rounded bg-slate-900 px-4 py-2 text-sm text-white transition-colors hover:bg-slate-800 shadow-sm print:hidden"
        >
          <PrinterIcon className="w-4 h-4" />
          Exportar como PDF
        </button>
      </div>

      <div ref={componentRef} className="print:p-8 bg-zinc-50 print:bg-white rounded-lg p-2">
        {/* Header Oficial */}
        <div className="mb-6 border-b-2 border-slate-900 pb-4">
          <h1 className="text-3xl font-black tracking-tight text-slate-900 uppercase">Dictamen de Activos Intangibles</h1>
          <p className="text-gray-500 font-medium">Reporte Automático SaaS Empresarial</p>
        </div>

        <section className="grid gap-4 md:grid-cols-3 mb-6">
          <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
            <p className="text-xs font-bold tracking-wider text-slate-500 uppercase">Cliente Evaluado</p>
            <p className="text-xl font-bold text-slate-900 mt-1">{data.company_name}</p>
          </div>
          <div className="rounded-xl border border-blue-200 bg-blue-50 p-5 shadow-sm">
            <p className="text-xs font-bold tracking-wider text-blue-600 uppercase">Score de Evidencia (0-100)</p>
            <p className="text-4xl font-black text-blue-900 mt-1">{Number(data.overall_evidence_score_0_100 || 0).toFixed(1)}</p>
          </div>
          <div className="rounded-xl border border-indigo-200 bg-indigo-50 p-5 shadow-sm">
            <p className="text-xs font-bold tracking-wider text-indigo-600 uppercase">Candidatos Detectados</p>
            <p className="text-4xl font-black text-indigo-900 mt-1">{data.candidates.length}</p>
          </div>
        </section>

        <section className="grid gap-6 lg:grid-cols-2 mb-6">
          <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
            <h3 className="mb-4 font-bold text-slate-800 text-lg border-b pb-2">Candidatos por Categoría</h3>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={categoryChart}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E5E7EB" />
                  <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#6B7280' }} axisLine={false} tickLine={false} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#6B7280' }} axisLine={false} tickLine={false} />
                  <Tooltip cursor={{ fill: '#F3F4F6' }} contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }} />
                  <Bar dataKey="value" fill="#3B82F6" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
            <h3 className="mb-4 font-bold text-slate-800 text-lg border-b pb-2">Estado de Evidencia</h3>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={evidenceChart}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E5E7EB" />
                  <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#6B7280' }} axisLine={false} tickLine={false} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#6B7280' }} axisLine={false} tickLine={false} />
                  <Tooltip cursor={{ fill: '#F3F4F6' }} contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }} />
                  <Bar dataKey="value" fill="#8B5CF6" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </section>

        <section className="grid gap-6 lg:grid-cols-2 mb-6">
          <div className="rounded-xl border border-red-200 bg-red-50/50 p-6 shadow-sm">
            <h3 className="mb-3 font-bold text-red-900 border-b border-red-200 pb-2">Gestión de Riesgos</h3>
            <ul className="list-disc space-y-2 pl-5 text-sm text-red-800">
              {data.main_risks.map((risk, index) => (
                <li key={`${risk}-${index}`} className="leading-relaxed">{risk}</li>
              ))}
            </ul>
          </div>
          <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-6 shadow-sm">
            <h3 className="mb-4 font-bold text-emerald-900 border-b border-emerald-200 pb-2 flex items-center gap-2">
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5">
                <path strokeLinecap="round" strokeLinejoin="round" d="M10.125 2.25h-4.5c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125v-9M10.125 2.25h.375a9 9 0 0 1 9 9v.375M10.125 2.25A3.375 3.375 0 0 1 13.5 5.625v1.5c0 .621.504 1.125 1.125 1.125h1.5a3.375 3.375 0 0 1 3.375 3.375M9 15l2.25 2.25L15 12" />
              </svg>
              Plan de Acción Ejecutable
            </h3>

            {tasks.length > 0 ? (
              <div className="space-y-3">
                {tasks.map((task) => (
                  <label key={task.id} className="flex items-start gap-3 cursor-pointer group">
                    <div className="relative flex items-center pr-1 pt-0.5">
                      <input
                        type="checkbox"
                        checked={task.is_completed}
                        onChange={() => handleToggleTask(task.id, task.is_completed)}
                        className="peer h-5 w-5 cursor-pointer appearance-none rounded border-2 border-emerald-400 checked:border-emerald-600 checked:bg-emerald-600 transition-all"
                      />
                      <span className="absolute text-white opacity-0 peer-checked:opacity-100 top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 pointer-events-none pb-[2px]">
                        <svg className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor" stroke="currentColor" strokeWidth="1">
                          <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                        </svg>
                      </span>
                    </div>
                    <span className={`text-sm leading-relaxed select-none transition-colors ${task.is_completed ? 'text-emerald-700/60 line-through' : 'text-emerald-900 group-hover:text-emerald-700'}`}>
                      {task.description}
                    </span>
                  </label>
                ))}
              </div>
            ) : (
              <ul className="list-disc space-y-2 pl-5 text-sm text-emerald-800">
                {data.next_actions.map((action, index) => (
                  <li key={`${action}-${index}`} className="leading-relaxed">{action}</li>
                ))}
              </ul>
            )}
          </div>
        </section>

        <section className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm mb-6 pb-break-inside-avoid">
          <h3 className="mb-4 font-bold text-slate-800 text-lg border-b pb-2">Top Activos Core a Reconocer</h3>
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead className="bg-slate-50">
                <tr className="text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">
                  <th className="px-4 py-3 rounded-tl-lg">Nombre del Activo</th>
                  <th className="px-4 py-3">Justificación Estratégica</th>
                  <th className="px-4 py-3 rounded-tr-lg">Estatus Evidencia</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 border-t border-gray-100">
                {data.top_intangible_candidates.map((item, index) => (
                  <tr key={`${item.name}-${index}`} className="hover:bg-slate-50 transition-colors">
                    <td className="px-4 py-4 font-medium text-slate-900">{item.name}</td>
                    <td className="px-4 py-4 text-slate-600">{item.why}</td>
                    <td className="px-4 py-4">
                      <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold ${item.evidence_status === 'OK' ? 'bg-green-100 text-green-800' : item.evidence_status === 'PARCIAL' ? 'bg-yellow-100 text-yellow-800' : 'bg-red-100 text-red-800'}`}>
                        {item.evidence_status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm mb-6 pb-break-inside-avoid break-before-page">
          <h3 className="mb-4 font-bold text-slate-800 text-lg border-b pb-2">Matriz Completa de Candidatos Potenciales</h3>
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead className="bg-slate-50">
                <tr className="text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">
                  <th className="px-4 py-3 rounded-tl-lg">ID</th>
                  <th className="px-4 py-3">Descripción / Nombre</th>
                  <th className="px-4 py-3">Categoría NIF</th>
                  <th className="px-4 py-3">Evidencia</th>
                  <th className="px-4 py-3 rounded-tr-lg">Factibilidad</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 border-t border-gray-100">
                {data.candidates.map((candidate) => (
                  <tr key={candidate.candidate_id} className="hover:bg-slate-50 transition-colors">
                    <td className="px-4 py-3 text-slate-500">{candidate.candidate_id}</td>
                    <td className="px-4 py-3 font-medium text-slate-900">{candidate.name}</td>
                    <td className="px-4 py-3 text-slate-600">{candidate.category}</td>
                    <td className="px-4 py-3">
                      <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${candidate.evidence_status === 'OK' ? 'bg-green-100 text-green-800' : candidate.evidence_status === 'PARCIAL' ? 'bg-yellow-100 text-yellow-800' : 'bg-red-100 text-red-800'}`}>
                        {candidate.evidence_status}
                      </span>
                    </td>
                    <td className="px-4 py-3 font-medium">{candidate.recognition_feasibility}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="rounded-xl border border-gray-200 bg-slate-900 p-6 shadow-sm mb-6 text-white pb-break-inside-avoid">
          <h3 className="mb-4 font-bold text-lg border-b border-slate-700 pb-2">Impacto en Ingresos y EBITDA</h3>
          {financialSeries.length > 0 ? (
            <div className="h-72 mt-4 bg-white/5 rounded-lg p-4">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={financialSeries}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#334155" />
                  <XAxis dataKey="year" tick={{ fill: '#94A3B8' }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fill: '#94A3B8' }} axisLine={false} tickLine={false} />
                  <Tooltip cursor={{ stroke: '#475569' }} contentStyle={{ backgroundColor: '#1E293B', border: 'none', borderRadius: '8px', color: '#FFF' }} />
                  <Legend wrapperStyle={{ paddingTop: '10px' }} />
                  <Line type="monotone" dataKey="revenue" name="Ingresos" stroke="#38BDF8" strokeWidth={3} dot={{ r: 4 }} activeDot={{ r: 6 }} />
                  <Line type="monotone" dataKey="ebitda" name="EBITDA" stroke="#34D399" strokeWidth={3} dot={{ r: 4 }} activeDot={{ r: 6 }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <p className="text-sm text-slate-400 p-8 text-center border border-dashed border-slate-700 rounded-lg">No hay serie financiera histórica disponible para cruce de impacto financiero.</p>
          )}
        </section>
      </div>
    </div>
  );
}
