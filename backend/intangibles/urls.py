from django.urls import path

from .views import (
    AnalyzeIntangiblesAPIView,
    IntangiblesSummaryAPIView,
    OrganizationCompaniesAPIView,
    DataRoomEvidenceAPIView,
    ActionItemAPIView,
    OrganizationInvitationsAPIView,
)

urlpatterns = [
    path("companies/", OrganizationCompaniesAPIView.as_view(), name="intangibles-companies"),
    path("companies/<int:company_id>/evidence/", DataRoomEvidenceAPIView.as_view(), name="intangibles-evidence"),
    path("action-items/<int:item_id>/", ActionItemAPIView.as_view(), name="intangibles-action-items"),
    path("analyze/", AnalyzeIntangiblesAPIView.as_view(), name="intangibles-analyze"),
    path("summary/", IntangiblesSummaryAPIView.as_view(), name="intangibles-summary"),
    path("invitations/", OrganizationInvitationsAPIView.as_view(), name="intangibles-invitations"),
]
