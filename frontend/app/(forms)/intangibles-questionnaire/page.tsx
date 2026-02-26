"use client";

import { useMemo, useState } from "react";
import { analyzeIntangibles } from "@/lib/api";
import { questionnaireSchema } from "@/lib/questionnaire";
import ProtectedRoute from "@/components/ProtectedRoute";

const currentYear = new Date().getFullYear();

function buildInitialFormState() {
  return {
    contexto: {
      sector_industria: "",
      anios_operacion: "",
      sucursales_plantas: "",
      certificaciones: "",
    },
    marca_reputacion: {
      marca_registrada: "",
      uso_continuo_marca: "",
      evidencias: "",
    },
    relacion_clientes: {
      base_clientes_activa: "",
      retencion_3y: "",
      convenios_empleadores: "",
    },
    propiedad_intelectual: {
      software_propio: "",
      material_didactico_propio: "",
      registros: "",
    },
    tecnologia_datos: {
      plataforma_lms: "",
      base_datos_historica: "",
      herramientas_analitica: "",
    },
    capital_humano: {
      empleados_clave_contrato: "",
      manuales_procesos: "",
      capacitacion_anual: "",
    },
    finanzas: {
      revenue_last_3y: [
        { year: currentYear - 2, value: "" },
        { year: currentYear - 1, value: "" },
        { year: currentYear, value: "" },
      ],
      ebitda_last_3y: [
        { year: currentYear - 2, value: "" },
        { year: currentYear - 1, value: "" },
        { year: currentYear, value: "" },
      ],
    },
  };
}

function parseCsv(text: string): string[] {
  return text
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}

function parseBoolean(value: string): boolean {
  return value === "true";
}

export default function IntangiblesQuestionnairePage() {
  const [companyName, setCompanyName] = useState("");
  const [version, setVersion] = useState("v1");
  const [formState, setFormState] = useState(buildInitialFormState);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const financeYears = useMemo(() => formState.finanzas.revenue_last_3y.map((row) => row.year), [formState.finanzas.revenue_last_3y]);

  const getSectionState = (sectionKey: (typeof questionnaireSchema.sections)[number]["key"]): Record<string, string> => {
    switch (sectionKey) {
      case "contexto":
        return formState.contexto;
      case "marca_reputacion":
        return formState.marca_reputacion;
      case "relacion_clientes":
        return formState.relacion_clientes;
      case "propiedad_intelectual":
        return formState.propiedad_intelectual;
      case "tecnologia_datos":
        return formState.tecnologia_datos;
      case "capital_humano":
        return formState.capital_humano;
      default:
        return {};
    }
  };

  const updateField = (section: keyof typeof formState, key: string, value: string) => {
    setFormState((prev) => ({
      ...prev,
      [section]: {
        ...prev[section],
        [key]: value,
      },
    }));
  };

  const updateFinance = (kind: "revenue_last_3y" | "ebitda_last_3y", index: number, value: string) => {
    setFormState((prev) => {
      const rows = [...prev.finanzas[kind]];
      rows[index] = { ...rows[index], value };
      return {
        ...prev,
        finanzas: {
          ...prev.finanzas,
          [kind]: rows,
        },
      };
    });
  };

  const buildAnswersJson = () => ({
    contexto: {
      sector_industria: formState.contexto.sector_industria.trim(),
      anios_operacion: Number(formState.contexto.anios_operacion),
      sucursales_plantas: Number(formState.contexto.sucursales_plantas),
      certificaciones: parseCsv(formState.contexto.certificaciones),
    },
    marca_reputacion: {
      marca_registrada: parseBoolean(formState.marca_reputacion.marca_registrada),
      uso_continuo_marca: parseBoolean(formState.marca_reputacion.uso_continuo_marca),
      evidencias: parseCsv(formState.marca_reputacion.evidencias),
    },
    relacion_clientes: {
      base_clientes_activa: parseBoolean(formState.relacion_clientes.base_clientes_activa),
      retencion_3y: Number(formState.relacion_clientes.retencion_3y),
      convenios_empleadores: parseCsv(formState.relacion_clientes.convenios_empleadores),
    },
    propiedad_intelectual: {
      software_propio: parseBoolean(formState.propiedad_intelectual.software_propio),
      material_didactico_propio: parseBoolean(formState.propiedad_intelectual.material_didactico_propio),
      registros: parseCsv(formState.propiedad_intelectual.registros),
    },
    tecnologia_datos: {
      plataforma_lms: parseBoolean(formState.tecnologia_datos.plataforma_lms),
      base_datos_historica: parseBoolean(formState.tecnologia_datos.base_datos_historica),
      herramientas_analitica: parseCsv(formState.tecnologia_datos.herramientas_analitica),
    },
    capital_humano: {
      empleados_clave_contrato: parseBoolean(formState.capital_humano.empleados_clave_contrato),
      manuales_procesos: parseBoolean(formState.capital_humano.manuales_procesos),
      capacitacion_anual: formState.capital_humano.capacitacion_anual ? parseBoolean(formState.capital_humano.capacitacion_anual) : false,
    },
    finanzas: {
      revenue_last_3y: formState.finanzas.revenue_last_3y.map((item) => ({ year: item.year, value: Number(item.value) })),
      ebitda_last_3y: formState.finanzas.ebitda_last_3y.map((item) => ({ year: item.year, value: Number(item.value) })),
    },
  });

  const validateClient = () => {
    if (!companyName.trim()) return "company_name es requerido";

    for (const section of questionnaireSchema.sections) {
      for (const field of section.fields) {
        if (!("required" in field) || !field.required) continue;
        const value = getSectionState(section.key)[field.key];
        if (value === "" || value === null || value === undefined) {
          return `Falta ${section.key}.${field.key}`;
        }
      }
    }

    for (const row of formState.finanzas.revenue_last_3y) {
      if (row.value === "") return "finanzas.revenue_last_3y requiere 3 valores";
    }
    for (const row of formState.finanzas.ebitda_last_3y) {
      if (row.value === "") return "finanzas.ebitda_last_3y requiere 3 valores";
    }

    return null;
  };

  const onSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);
    setSuccess(null);

    const clientError = validateClient();
    if (clientError) {
      setError(clientError);
      return;
    }

    setSubmitting(true);
    try {
      const result = await analyzeIntangibles({
        company_name: companyName.trim(),
        version: version.trim() || "v1",
        answers_json: buildAnswersJson(),
      });
      setSuccess(`Análisis completado. assessment_id=${result.assessment_id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error al analizar cuestionario");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ProtectedRoute>
      <div className="space-y-4">
        <h1 className="text-2xl font-bold">Cuestionario de Activos Intangibles</h1>
        <form className="space-y-6" onSubmit={onSubmit}>
          <section className="rounded border bg-white p-4">
            <h2 className="mb-3 font-semibold">Encabezado</h2>
            <div className="grid gap-3 md:grid-cols-2">
              <div>
                <label className="mb-1 block text-sm">company_name *</label>
                <input
                  className="w-full rounded border px-3 py-2"
                  value={companyName}
                  onChange={(e) => setCompanyName(e.target.value)}
                />
              </div>
              <div>
                <label className="mb-1 block text-sm">version *</label>
                <input className="w-full rounded border px-3 py-2" value={version} onChange={(e) => setVersion(e.target.value)} />
              </div>
            </div>
          </section>

          {questionnaireSchema.sections.map((section) => (
            <section key={section.key} className="rounded border bg-white p-4">
              <h2 className="mb-3 font-semibold">{section.label}</h2>
              <div className="grid gap-3 md:grid-cols-2">
                {section.fields.map((field) => {
                  const fieldValue = getSectionState(section.key)[field.key] || "";
                  const isRequired = "required" in field && field.required;
                  if (field.type === "boolean") {
                    return (
                      <div key={field.key}>
                        <label className="mb-1 block text-sm">
                          {field.label} {isRequired ? "*" : ""}
                        </label>
                        <select
                          className="w-full rounded border px-3 py-2"
                          value={fieldValue}
                          onChange={(e) => updateField(section.key as keyof typeof formState, field.key, e.target.value)}
                        >
                          <option value="">Selecciona</option>
                          <option value="true">Sí</option>
                          <option value="false">No</option>
                        </select>
                      </div>
                    );
                  }

                  return (
                    <div key={field.key}>
                      <label className="mb-1 block text-sm">
                        {field.label} {isRequired ? "*" : ""}
                      </label>
                      <input
                        type={field.type === "number" ? "number" : "text"}
                        className="w-full rounded border px-3 py-2"
                        value={fieldValue}
                        onChange={(e) => updateField(section.key as keyof typeof formState, field.key, e.target.value)}
                      />
                    </div>
                  );
                })}
              </div>
            </section>
          ))}

          <section className="rounded border bg-white p-4">
            <h2 className="mb-3 font-semibold">Finanzas (últimos 3 años)</h2>
            <div className="grid gap-4 md:grid-cols-2">
              <div>
                <h3 className="mb-2 text-sm font-semibold">Ingresos</h3>
                <div className="space-y-2">
                  {financeYears.map((year, index) => (
                    <div key={`rev-${year}`} className="flex items-center gap-2">
                      <span className="w-16 text-sm">{year}</span>
                      <input
                        type="number"
                        className="w-full rounded border px-3 py-2"
                        value={formState.finanzas.revenue_last_3y[index].value}
                        onChange={(e) => updateFinance("revenue_last_3y", index, e.target.value)}
                      />
                    </div>
                  ))}
                </div>
              </div>
              <div>
                <h3 className="mb-2 text-sm font-semibold">EBITDA</h3>
                <div className="space-y-2">
                  {financeYears.map((year, index) => (
                    <div key={`ebi-${year}`} className="flex items-center gap-2">
                      <span className="w-16 text-sm">{year}</span>
                      <input
                        type="number"
                        className="w-full rounded border px-3 py-2"
                        value={formState.finanzas.ebitda_last_3y[index].value}
                        onChange={(e) => updateFinance("ebitda_last_3y", index, e.target.value)}
                      />
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </section>

          {error && <p className="rounded border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</p>}
          {success && <p className="rounded border border-green-200 bg-green-50 p-3 text-sm text-green-700">{success}</p>}

          <button className="rounded bg-slate-900 px-4 py-2 text-white disabled:opacity-50" disabled={submitting} type="submit">
            {submitting ? "Analizando..." : "Enviar y analizar"}
          </button>
        </form>
      </div>
    </ProtectedRoute>
  );
}
