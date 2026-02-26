import json
from pathlib import Path

from rest_framework import serializers


CATEGORIES = [
    "Marca",
    "Relación con clientes",
    "Propiedad intelectual",
    "Tecnología y datos",
    "Know-how",
    "Convenios y derechos contractuales",
    "Otros",
]
EVIDENCE_STATUS = ["OK", "PARCIAL", "FALTA"]
RECOGNITION_FEASIBILITY = ["ALTA", "MEDIA", "BAJA", "INFORMACIÓN INSUFICIENTE"]


class KPIItemSerializer(serializers.Serializer):
    year = serializers.IntegerField()
    value = serializers.FloatField()


class CandidateSerializer(serializers.Serializer):
    candidate_id = serializers.CharField()
    name = serializers.CharField()
    category = serializers.ChoiceField(choices=CATEGORIES)
    evidence_status = serializers.ChoiceField(choices=EVIDENCE_STATUS)
    recognition_feasibility = serializers.ChoiceField(choices=RECOGNITION_FEASIBILITY)


class TopCandidateSerializer(serializers.Serializer):
    name = serializers.CharField()
    why = serializers.CharField()
    evidence_status = serializers.ChoiceField(choices=EVIDENCE_STATUS)


class DashboardPayloadSerializer(serializers.Serializer):
    company_name = serializers.CharField()
    overall_evidence_score_0_100 = serializers.FloatField(min_value=0, max_value=100)
    main_risks = serializers.ListField(child=serializers.CharField())
    next_actions = serializers.ListField(child=serializers.CharField())
    top_intangible_candidates = TopCandidateSerializer(many=True)
    candidates = CandidateSerializer(many=True)
    kpis = serializers.DictField()

    def validate_kpis(self, value: dict) -> dict:
        revenue = value.get("revenue_last_3y", [])
        ebitda = value.get("ebitda_last_3y", [])
        rev_serializer = KPIItemSerializer(data=revenue, many=True)
        rev_serializer.is_valid(raise_exception=True)
        ebitda_serializer = KPIItemSerializer(data=ebitda, many=True)
        ebitda_serializer.is_valid(raise_exception=True)
        return {
            "revenue_last_3y": rev_serializer.validated_data,
            "ebitda_last_3y": ebitda_serializer.validated_data,
        }


class AnalyzeRequestSerializer(serializers.Serializer):
    company_name = serializers.CharField(max_length=255)
    version = serializers.CharField(max_length=50)
    answers_json = serializers.JSONField()

    def validate_answers_json(self, value: dict) -> dict:
        schema_path = Path(__file__).resolve().parent / "questionnaire.json"
        with schema_path.open("r", encoding="utf-8") as file:
            schema = json.load(file)

        self._validate_schema_required(data=value, schema=schema, path="answers_json")

        return value

    def _validate_schema_required(self, data, schema: dict, path: str) -> None:
        schema_type = schema.get("type")

        if schema_type == "object":
            if not isinstance(data, dict):
                raise serializers.ValidationError(f"{path} debe ser un objeto")

            required_keys = schema.get("required", [])
            properties = schema.get("properties", {})

            for key in required_keys:
                if key not in data:
                    raise serializers.ValidationError(f"Campo requerido ausente: {path}.{key}")

                value = data.get(key)
                if value is None:
                    raise serializers.ValidationError(f"Campo requerido nulo: {path}.{key}")
                if isinstance(value, str) and value.strip() == "":
                    raise serializers.ValidationError(f"Campo requerido vacío: {path}.{key}")

                child_schema = properties.get(key)
                if child_schema:
                    self._validate_schema_required(value, child_schema, f"{path}.{key}")

            return

        if schema_type == "array":
            if not isinstance(data, list):
                raise serializers.ValidationError(f"{path} debe ser un arreglo")

            min_items = schema.get("minItems")
            if min_items is not None and len(data) < min_items:
                raise serializers.ValidationError(f"{path} requiere al menos {min_items} elementos")

            max_items = schema.get("maxItems")
            if max_items is not None and len(data) > max_items:
                raise serializers.ValidationError(f"{path} permite máximo {max_items} elementos")

            item_schema = schema.get("items")
            if item_schema:
                for index, item in enumerate(data):
                    self._validate_schema_required(item, item_schema, f"{path}[{index}]")


class SummaryQuerySerializer(serializers.Serializer):
    company_name = serializers.CharField(max_length=255)


def empty_dashboard_payload(company_name: str) -> dict:
    return {
        "company_name": company_name,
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
