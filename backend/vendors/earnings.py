"""Vendor earnings computation, shared by the earnings view and payout logic.

All figures derive from OrderItems on *paid* orders — the commission split is
written at payment settlement, so these are always consistent with what the
customer actually paid.
"""
from decimal import Decimal

from django.db.models import DecimalField, F, Sum

from orders.models import Order, OrderItem

from .models import PayoutRequest


def compute_earnings(vendor):
    paid_items = OrderItem.objects.filter(
        vendor=vendor, order__payment_status=Order.Payment.PAID,
    )
    agg = paid_items.aggregate(
        gross=Sum(F('price') * F('quantity'), output_field=DecimalField()),
        commission=Sum('commission_amount'),
        net=Sum('vendor_earning'),
    )
    gross = agg['gross'] or Decimal('0')
    commission = agg['commission'] or Decimal('0')
    net = agg['net'] or Decimal('0')

    payouts = PayoutRequest.objects.filter(vendor=vendor)
    paid_out = payouts.filter(status=PayoutRequest.Status.PAID).aggregate(
        s=Sum('amount'))['s'] or Decimal('0')
    pending = payouts.filter(status=PayoutRequest.Status.PENDING).aggregate(
        s=Sum('amount'))['s'] or Decimal('0')

    return {
        'gross_sales': gross,
        'commission': commission,
        'net_earnings': net,
        'paid_out': paid_out,
        'pending_payout': pending,
        'available': net - paid_out - pending,
        'order_count': paid_items.values('order').distinct().count(),
        'items_sold': paid_items.count(),
    }
