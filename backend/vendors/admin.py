from django.contrib import admin

from .models import PayoutRequest, VendorProfile


@admin.register(VendorProfile)
class VendorProfileAdmin(admin.ModelAdmin):
    list_display = ('business_name', 'user', 'verification_status', 'avg_rating')
    list_filter = ('verification_status', 'badge_level')
    search_fields = ('business_name', 'user__email')
    autocomplete_fields = ('user',)


@admin.register(PayoutRequest)
class PayoutRequestAdmin(admin.ModelAdmin):
    list_display = ('id', 'vendor', 'amount', 'status', 'requested_at', 'paid_at')
    list_filter = ('status',)
    search_fields = ('vendor__business_name',)
