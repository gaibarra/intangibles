from django.db import transaction
from django.utils import timezone
from django.conf import settings
from rest_framework import status
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import Company, IntangibleAssessment, Organization
from .openai_client import OpenAIIntangiblesClient
from .serializers import (
    AnalyzeRequestSerializer,
    DashboardPayloadSerializer,
    SummaryQuerySerializer,
    empty_dashboard_payload,
)
from rest_framework import serializers

class CompanyListSerializer(serializers.ModelSerializer):
    class Meta:
        model = Company
        fields = ["id", "name"]

class OrganizationCompaniesAPIView(APIView):
    def get_permissions(self):
        permission_class = IsAuthenticated if settings.INTANGIBLES_REQUIRE_AUTH else AllowAny
        return [permission_class()]

    def get(self, request):
        user = request.user
        qs = Company.objects.all()
        
        if user.is_authenticated:
            qs = qs.filter(organization__in=user.organizations.all())
        else:
            qs = qs.filter(organization__isnull=True)

        serializer = CompanyListSerializer(qs, many=True)
        return Response(serializer.data, status=status.HTTP_200_OK)


class AnalyzeIntangiblesAPIView(APIView):
    def get_permissions(self):
        permission_class = IsAuthenticated if settings.INTANGIBLES_REQUIRE_AUTH else AllowAny
        return [permission_class()]

    @transaction.atomic
    def post(self, request):
        serializer = AnalyzeRequestSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        validated = serializer.validated_data

        user = request.user
        org = None
        if user.is_authenticated:
            org = user.organizations.first()
            if not org:
                org = Organization.objects.create(name=f"Organización de {user.username}")
                org.users.add(user)

        company, _ = Company.objects.get_or_create(name=validated["company_name"], organization=org)

        assessment = IntangibleAssessment.objects.create(
            company=company,
            version=validated["version"],
            answers_json=validated["answers_json"],
            status=IntangibleAssessment.Status.PENDING,
        )

        try:
            ai_client = OpenAIIntangiblesClient()
            ai_output = ai_client.analyze(
                company_name=validated["company_name"],
                version=validated["version"],
                answers_json=validated["answers_json"],
            )

            summary_serializer = DashboardPayloadSerializer(data=ai_output)
            summary_serializer.is_valid(raise_exception=True)

            assessment.ai_output_json = ai_output
            assessment.summary_cache = summary_serializer.validated_data
            assessment.status = IntangibleAssessment.Status.DONE
            assessment.error_message = ""
            assessment.analyzed_at = timezone.now()
            assessment.save(update_fields=[
                "ai_output_json",
                "summary_cache",
                "status",
                "error_message",
                "analyzed_at",
            ])

            # Auto-create actionable checklist items from AI response
            from .models import ActionItem
            for action_text in summary_serializer.validated_data.get("next_actions", []):
                ActionItem.objects.create(assessment=assessment, description=action_text)

            return Response(
                {
                    "assessment_id": assessment.id,
                    "summary": assessment.summary_cache,
                },
                status=status.HTTP_200_OK,
            )
        except Exception as exc:
            assessment.status = IntangibleAssessment.Status.ERROR
            assessment.error_message = str(exc)
            assessment.analyzed_at = timezone.now()
            assessment.save(update_fields=["status", "error_message", "analyzed_at"])
            return Response(
                {
                    "assessment_id": assessment.id,
                    "detail": "No fue posible analizar respuestas",
                    "error": str(exc),
                },
                status=status.HTTP_502_BAD_GATEWAY,
            )


class IntangiblesSummaryAPIView(APIView):
    def get_permissions(self):
        permission_class = IsAuthenticated if settings.INTANGIBLES_REQUIRE_AUTH else AllowAny
        return [permission_class()]

    def get(self, request):
        serializer = SummaryQuerySerializer(data=request.query_params)
        serializer.is_valid(raise_exception=True)
        company_name = serializer.validated_data["company_name"]

        qs = Company.objects.filter(name=company_name)
        
        user = request.user
        if user.is_authenticated:
            qs = qs.filter(organization__in=user.organizations.all())
        else:
            qs = qs.filter(organization__isnull=True)

        company = qs.first()
        if not company:
            return Response(empty_dashboard_payload(company_name), status=status.HTTP_200_OK)

        latest_done = IntangibleAssessment.objects.filter(
            company=company,
            status=IntangibleAssessment.Status.DONE,
        ).first()

        if not latest_done:
            return Response(empty_dashboard_payload(company_name), status=status.HTTP_200_OK)

        payload_serializer = DashboardPayloadSerializer(data=latest_done.summary_cache)
        payload_serializer.is_valid(raise_exception=True)
        
        response_data = payload_serializer.validated_data
        
        from .models import ActionItem
        action_items = ActionItem.objects.filter(assessment=latest_done).values("id", "description", "is_completed")
        response_data["actionable_tasks"] = list(action_items)
        response_data["assessment_id"] = latest_done.id
        
        return Response(response_data, status=status.HTTP_200_OK)


from rest_framework.parsers import MultiPartParser, FormParser
from .models import DataRoomEvidence

class DataRoomEvidenceSerializer(serializers.ModelSerializer):
    class Meta:
        model = DataRoomEvidence
        fields = ["id", "file", "description", "uploaded_at"]

class DataRoomEvidenceAPIView(APIView):
    parser_classes = (MultiPartParser, FormParser)

    def get_permissions(self):
        permission_class = IsAuthenticated if settings.INTANGIBLES_REQUIRE_AUTH else AllowAny
        return [permission_class()]

    def get_company(self, request, company_id):
        user = request.user
        qs = Company.objects.filter(id=company_id)
        if user.is_authenticated:
            qs = qs.filter(organization__in=user.organizations.all())
        else:
            qs = qs.filter(organization__isnull=True)
        return qs.first()

    def get(self, request, company_id):
        company = self.get_company(request, company_id)
        if not company:
            return Response({"detail": "Empresa no encontrada."}, status=status.HTTP_404_NOT_FOUND)
        
        evidences = DataRoomEvidence.objects.filter(company=company).order_by("-uploaded_at")
        serializer = DataRoomEvidenceSerializer(evidences, many=True)
        return Response(serializer.data, status=status.HTTP_200_OK)

    def post(self, request, company_id):
        company = self.get_company(request, company_id)
        if not company:
            return Response({"detail": "Empresa no encontrada."}, status=status.HTTP_404_NOT_FOUND)

        serializer = DataRoomEvidenceSerializer(data=request.data)
        if serializer.is_valid():
            serializer.save(company=company)
            return Response(serializer.data, status=status.HTTP_201_CREATED)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

class ActionItemAPIView(APIView):
    def get_permissions(self):
        permission_class = IsAuthenticated if settings.INTANGIBLES_REQUIRE_AUTH else AllowAny
        return [permission_class()]

    def put(self, request, item_id):
        from .models import ActionItem
        user = request.user
        
        try:
            item = ActionItem.objects.get(id=item_id)
        except ActionItem.DoesNotExist:
            return Response({"detail": "Tarea no encontrada"}, status=status.HTTP_404_NOT_FOUND)

        # Validate tenant isolation
        company_org = item.assessment.company.organization
        if user.is_authenticated and company_org not in user.organizations.all():
            return Response({"detail": "Permiso denegado."}, status=status.HTTP_403_FORBIDDEN)
        
        item.is_completed = request.data.get("is_completed", item.is_completed)
        item.save(update_fields=["is_completed"])
        
        return Response({"id": item.id, "is_completed": item.is_completed}, status=status.HTTP_200_OK)


from .models import OrganizationInvitation

class OrganizationInvitationSerializer(serializers.ModelSerializer):
    class Meta:
        model = OrganizationInvitation
        fields = ["id", "email", "token", "is_accepted", "created_at"]


class OrganizationInvitationsAPIView(APIView):
    def get_permissions(self):
        permission_class = IsAuthenticated if settings.INTANGIBLES_REQUIRE_AUTH else AllowAny
        return [permission_class()]

    def get(self, request):
        user = request.user
        if not user.is_authenticated:
            return Response([], status=status.HTTP_200_OK)
            
        org = user.organizations.first()
        if not org:
            return Response([], status=status.HTTP_200_OK)
            
        invitations = org.invitations.all().order_by("-created_at")
        serializer = OrganizationInvitationSerializer(invitations, many=True)
        return Response(serializer.data, status=status.HTTP_200_OK)

    def post(self, request):
        user = request.user
        if not user.is_authenticated:
            return Response({"detail": "Autenticación requerida"}, status=status.HTTP_401_UNAUTHORIZED)
            
        org = user.organizations.first()
        if not org:
            return Response({"detail": "No perteneces a ninguna organización"}, status=status.HTTP_400_BAD_REQUEST)

        email = request.data.get("email")
        if not email:
            return Response({"detail": "Email es requerido"}, status=status.HTTP_400_BAD_REQUEST)
        
        # Check if user with that email already exists in org
        if org.users.filter(email=email).exists() or org.users.filter(username=email).exists():
           return Response({"detail": "El usuario ya pertenece a la organización"}, status=status.HTTP_400_BAD_REQUEST)

        invitation, created = OrganizationInvitation.objects.get_or_create(
            organization=org,
            email=email,
            defaults={"created_by": user}
        )
        
        serializer = OrganizationInvitationSerializer(invitation)
        
        if created:
            # TODO: Add celery task to actually send email with link `.../accept-invite?token={invitation.token}`
            pass
            
        return Response(serializer.data, status=status.HTTP_201_CREATED if created else status.HTTP_200_OK)
