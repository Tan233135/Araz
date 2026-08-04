import logging

from django.conf import settings
from django.http import HttpResponse, HttpResponseRedirect
from django.views.decorators.csrf import csrf_exempt
from rest_framework import status as http_status
from rest_framework.response import Response
from rest_framework.views import APIView

from accounts.permissions import IsCustomer
from orders.models import Order

from .models import PaymentTransaction
from .services import PaymentError, initiate_payment, verify_and_settle

logger = logging.getLogger(__name__)


class InitiatePaymentView(APIView):
    """POST /api/payments/initiate/ {order_id} — start a hosted checkout.

    Returns the aamarPay ``payment_url`` for the browser to redirect to. A
    fresh transaction (and tran_id) is created on every call, so retries after
    a failed attempt are safe."""

    permission_classes = [IsCustomer]

    def post(self, request):
        order_id = request.data.get('order_id')
        try:
            order = Order.objects.get(pk=order_id, customer=request.user)
        except (Order.DoesNotExist, ValueError, TypeError):
            return Response({'detail': 'Order not found.'},
                            status=http_status.HTTP_404_NOT_FOUND)

        if order.payment_status == Order.Payment.PAID:
            return Response({'detail': 'This order is already paid.'},
                            status=http_status.HTTP_400_BAD_REQUEST)

        try:
            payment_url = initiate_payment(order)
        except PaymentError as exc:
            return Response({'detail': str(exc)},
                            status=http_status.HTTP_502_BAD_GATEWAY)
        return Response({'payment_url': payment_url})


# --- Gateway callbacks --------------------------------------------------
# aamarPay POSTs form data to these (browser-driven) and separately fires the
# IPN. They are unauthenticated and CSRF-exempt by necessity; trust comes from
# the server-side verify inside verify_and_settle, never from these params.

def _extract_tran_id(request):
    return (
        request.POST.get('mer_txnid')
        or request.POST.get('tran_id')
        or request.GET.get('mer_txnid')
        or request.GET.get('tran_id')
    )


def _redirect_to_order(order_id, state):
    base = settings.FRONTEND_URL.rstrip('/')
    target = f'{base}/orders/{order_id}?status={state}' if order_id else f'{base}/orders?status={state}'
    return HttpResponseRedirect(target)


@csrf_exempt
def payment_success(request):
    tran_id = _extract_tran_id(request)
    txn = verify_and_settle(tran_id) if tran_id else None
    if txn and txn.status == PaymentTransaction.Status.SUCCESS:
        return _redirect_to_order(txn.order_id, 'paid')
    return _redirect_to_order(txn.order_id if txn else None, 'failed')


@csrf_exempt
def payment_fail(request):
    tran_id = _extract_tran_id(request)
    txn = verify_and_settle(tran_id) if tran_id else None
    return _redirect_to_order(txn.order_id if txn else None, 'failed')


@csrf_exempt
def payment_cancel(request):
    tran_id = _extract_tran_id(request)
    txn = (
        PaymentTransaction.objects.select_related('order')
        .filter(tran_id=tran_id).first()
        if tran_id else None
    )
    if txn and txn.status == PaymentTransaction.Status.INITIATED:
        txn.status = PaymentTransaction.Status.CANCELLED
        txn.save(update_fields=['status'])
    return _redirect_to_order(txn.order_id if txn else None, 'cancelled')


@csrf_exempt
def payment_ipn(request):
    """Server-to-server notification. Runs the same verify-and-settle path;
    the settlement guard means it's harmless if the redirect already ran."""
    tran_id = _extract_tran_id(request)
    if tran_id:
        verify_and_settle(tran_id)
    return HttpResponse('OK')
