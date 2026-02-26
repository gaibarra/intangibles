from django.contrib import admin

from .models import Company, IntangibleAssessment, Organization


@admin.register(Organization)
class OrganizationAdmin(admin.ModelAdmin):
    list_display = ("id", "name")
    search_fields = ("name",)


@admin.register(Company)
class CompanyAdmin(admin.ModelAdmin):
    list_display = ("id", "name", "organization")
    search_fields = ("name", "organization__name")
    list_filter = ("organization",)


@admin.register(IntangibleAssessment)
class IntangibleAssessmentAdmin(admin.ModelAdmin):
    list_display = ("id", "company", "version", "status", "created_at", "analyzed_at")
    list_filter = ("status", "version")
    search_fields = ("company__name",)
