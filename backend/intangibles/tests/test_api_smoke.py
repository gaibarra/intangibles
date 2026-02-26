from unittest.mock import patch

from django.urls import reverse
from rest_framework import status
from rest_framework.test import APITestCase


class IntangiblesAPISmokeTest(APITestCase):
    def _valid_answers(self):
        return {
            "contexto": {
                "sector_industria": "Tecnología",
                "anios_operacion": 10,
                "sucursales_plantas": 1,
                "certificaciones": [],
            },
            "marca_reputacion": {
                "marca_registrada": True,
                "uso_continuo_marca": True,
                "evidencias": [],
            },
            "relacion_clientes": {
                "base_clientes_activa": True,
                "retencion_3y": 80,
                "convenios_empleadores": [],
            },
            "propiedad_intelectual": {
                "software_propio": False,
                "material_didactico_propio": True,
                "registros": [],
            },
            "tecnologia_datos": {
                "plataforma_lms": True,
                "base_datos_historica": True,
                "herramientas_analitica": [],
            },
            "capital_humano": {
                "empleados_clave_contrato": True,
                "manuales_procesos": True,
                "capacitacion_anual": True,
            },
            "finanzas": {
                "revenue_last_3y": [
                    {"year": 2023, "value": 100.0},
                    {"year": 2024, "value": 120.0},
                    {"year": 2025, "value": 140.0},
                ],
                "ebitda_last_3y": [
                    {"year": 2023, "value": 20.0},
                    {"year": 2024, "value": 24.0},
                    {"year": 2025, "value": 28.0},
                ],
            },
        }

    def _valid_summary(self):
        return {
            "company_name": "Empresa Test",
            "overall_evidence_score_0_100": 0,
            "main_risks": [],
            "next_actions": [],
            "top_intangible_candidates": [],
            "candidates": [],
            "kpis": {
                "revenue_last_3y": [],
                "ebitda_last_3y": [],
            },
        }

    @patch("intangibles.views.OpenAIIntangiblesClient.analyze")
    def test_analyze_and_summary_flow(self, mock_analyze):
        mock_analyze.return_value = self._valid_summary()

        analyze_url = reverse("intangibles-analyze")
        summary_url = reverse("intangibles-summary")

        analyze_payload = {
            "company_name": "Empresa Test",
            "version": "v1",
            "answers_json": self._valid_answers(),
        }

        analyze_response = self.client.post(analyze_url, analyze_payload, format="json")
        self.assertEqual(analyze_response.status_code, status.HTTP_200_OK)
        self.assertIn("assessment_id", analyze_response.data)
        self.assertIn("summary", analyze_response.data)

        summary_response = self.client.get(summary_url, {"company_name": "Empresa Test"}, format="json")
        self.assertEqual(summary_response.status_code, status.HTTP_200_OK)
        self.assertEqual(summary_response.data["company_name"], "Empresa Test")

    def test_summary_empty_payload_when_no_done_assessment(self):
        summary_url = reverse("intangibles-summary")
        response = self.client.get(summary_url, {"company_name": "No Existe"}, format="json")

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["company_name"], "No Existe")
        self.assertEqual(response.data["candidates"], [])
