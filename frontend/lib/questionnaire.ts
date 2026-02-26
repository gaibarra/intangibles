export const questionnaireSchema = {
  title: "Cuestionario de Activos Intangibles",
  version: "1.0",
  sections: [
    {
      key: "contexto",
      label: "Contexto",
      fields: [
        { key: "sector_industria", label: "Sector o Industria", type: "text", required: true },
        { key: "anios_operacion", label: "Años de operación", type: "number", required: true },
        { key: "sucursales_plantas", label: "Número de sucursales o plantas", type: "number", required: true },
        { key: "certificaciones", label: "Certificaciones (ISO, B-Corp...) (separadas por coma)", type: "text" },
      ],
    },
    {
      key: "marca_reputacion",
      label: "Marca y reputación",
      fields: [
        { key: "marca_registrada", label: "¿Marca registrada?", type: "boolean", required: true },
        { key: "uso_continuo_marca", label: "¿Uso continuo de marca?", type: "boolean", required: true },
        { key: "evidencias", label: "Evidencias (separadas por coma)", type: "text" },
      ],
    },
    {
      key: "relacion_clientes",
      label: "Relación con clientes",
      fields: [
        { key: "base_clientes_activa", label: "¿Base de clientes activa o recurrente?", type: "boolean", required: true },
        { key: "retencion_3y", label: "Retención 3 años (%)", type: "number", required: true },
        { key: "convenios_empleadores", label: "Convenios con empleadores (coma)", type: "text" },
      ],
    },
    {
      key: "propiedad_intelectual",
      label: "Propiedad intelectual",
      fields: [
        { key: "software_propio", label: "¿Software propio?", type: "boolean", required: true },
        { key: "material_didactico_propio", label: "¿Material didáctico propio?", type: "boolean", required: true },
        { key: "registros", label: "Registros (coma)", type: "text" },
      ],
    },
    {
      key: "tecnologia_datos",
      label: "Tecnología y datos",
      fields: [
        { key: "plataforma_lms", label: "¿Plataforma LMS?", type: "boolean", required: true },
        { key: "base_datos_historica", label: "¿Base de datos histórica?", type: "boolean", required: true },
        { key: "herramientas_analitica", label: "Herramientas de analítica (coma)", type: "text" },
      ],
    },
    {
      key: "capital_humano",
      label: "Capital humano",
      fields: [
        { key: "empleados_clave_contrato", label: "¿Empleados clave/directivos con contrato?", type: "boolean", required: true },
        { key: "manuales_procesos", label: "¿Manuales de procesos?", type: "boolean", required: true },
        { key: "capacitacion_anual", label: "¿Capacitación anual?", type: "boolean" },
      ],
    },
  ],
} as const;
