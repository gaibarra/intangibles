from django.db import models
from django.contrib.auth.models import User


class Organization(models.Model):
    name = models.CharField(max_length=255)
    users = models.ManyToManyField(User, related_name="organizations", blank=True)

    def __str__(self) -> str:
        return self.name


class Company(models.Model):
    organization = models.ForeignKey(Organization, on_delete=models.CASCADE, related_name="companies", null=True, blank=True)
    name = models.CharField(max_length=255)

    class Meta:
        constraints = [
            models.UniqueConstraint(fields=["organization", "name"], name="unique_company_per_org")
        ]

    def __str__(self) -> str:
        return self.name


class IntangibleAssessment(models.Model):
    class Status(models.TextChoices):
        PENDING = "PENDING", "Pending"
        DONE = "DONE", "Done"
        ERROR = "ERROR", "Error"

    company = models.ForeignKey(Company, on_delete=models.CASCADE, related_name="assessments")
    version = models.CharField(max_length=50)
    answers_json = models.JSONField()
    ai_output_json = models.JSONField(default=dict, blank=True)
    summary_cache = models.JSONField(default=dict, blank=True)
    status = models.CharField(max_length=20, choices=Status.choices, default=Status.PENDING)
    error_message = models.TextField(blank=True, default="")
    created_at = models.DateTimeField(auto_now_add=True)
    analyzed_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self) -> str:
        return f"{self.company.name} - {self.version} - {self.status}"


class DataRoomEvidence(models.Model):
    company = models.ForeignKey(Company, on_delete=models.CASCADE, related_name="evidences")
    file = models.FileField(upload_to="data_room/%Y/%m/")
    description = models.CharField(max_length=255, blank=True)
    uploaded_at = models.DateTimeField(auto_now_add=True)

    def __str__(self) -> str:
        return f"Evidence {self.id} for {self.company.name}"


class ActionItem(models.Model):
    assessment = models.ForeignKey(IntangibleAssessment, on_delete=models.CASCADE, related_name="action_items")
    description = models.CharField(max_length=500)
    is_completed = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self) -> str:
        status_str = "[X]" if self.is_completed else "[ ]"
        return f"{status_str} {self.description[:50]}"


import uuid

class OrganizationInvitation(models.Model):
    organization = models.ForeignKey(Organization, on_delete=models.CASCADE, related_name="invitations")
    email = models.EmailField()
    token = models.UUIDField(default=uuid.uuid4, editable=False, unique=True)
    is_accepted = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)
    created_by = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, related_name="sent_invitations")

    class Meta:
        constraints = [
            models.UniqueConstraint(fields=["organization", "email"], name="unique_invitation_per_org")
        ]

    def __str__(self) -> str:
        return f"Invite for {self.email} to {self.organization.name}"
