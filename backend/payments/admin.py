from django.contrib import admin

from .models import PaymentTransaction


@admin.register(PaymentTransaction)
class PaymentTransactionAdmin(admin.ModelAdmin):
    list_display = ('tran_id', 'order', 'amount', 'status', 'payment_type',
                    'verified_at', 'created_at')
    list_filter = ('status', 'gateway')
    search_fields = ('tran_id', 'pg_txnid', 'order__id')
    readonly_fields = ('raw_response', 'created_at', 'verified_at')
