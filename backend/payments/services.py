"""aamarPay sandbox integration.

Two responsibilities:

* ``initiate_payment`` — register a fresh transaction and hand the browser a
  hosted-checkout URL.
* ``verify_and_settle`` — the trust boundary. Never mark an order paid from a
  browser redirect; always re-query aamarPay's Search Transaction API
  server-to-server, check ``status_code == "2"`` AND that the amount matches,
  then commit the commission split and stock decrement exactly once.
"""
import logging
import uuid
from decimal import Decimal

import requests
from django.conf import settings
from django.db import transaction
from django.db.models import F
from django.utils import timezone

from config.notifications import notify
from orders.models import Order, OrderItem, PlatformSetting

from .models import PaymentTransaction

logger = logging.getLogger(__name__)

CFG = settings.AAMARPAY
SUCCESS_STATUS_CODE = '2'  # aamarPay: 2 == successful transaction


def _callback(kind):
    return f'{settings.PUBLIC_BASE_URL.rstrip("/")}/api/payments/callback/{kind}/'


def initiate_payment(order):
    """Create a PaymentTransaction and return the aamarPay hosted payment URL.

    Raises ``PaymentError`` if the gateway declines to start the session.
    """
    tran_id = uuid.uuid4().hex
    txn = PaymentTransaction.objects.create(
        order=order, tran_id=tran_id, amount=order.total,
    )

    payload = {
        'store_id': CFG['STORE_ID'],
        'signature_key': CFG['SIGNATURE_KEY'],
        'tran_id': tran_id,
        'amount': str(order.total),
        'currency': 'BDT',
        'cus_name': order.shipping_name,
        'cus_email': order.customer.email,
        'cus_phone': order.shipping_phone,
        'cus_add1': order.shipping_address,
        'cus_city': order.shipping_city,
        'cus_country': 'Bangladesh',
        'desc': f'Araz order #{order.id}',
        'success_url': _callback('success'),
        'fail_url': _callback('fail'),
        'cancel_url': _callback('cancel'),
        'type': 'json',
    }

    try:
        # jsonpost.php with type="json" expects a JSON body, not form-encoded.
        resp = requests.post(CFG['INITIATE_URL'], json=payload, timeout=30)
        data = resp.json()
    except (requests.RequestException, ValueError) as exc:
        logger.exception('aamarPay initiate failed for order %s', order.id)
        raise PaymentError('Could not reach the payment gateway.') from exc

    payment_url = data.get('payment_url')
    if not payment_url:
        # aamarPay returns {"result":"false","message":...} on rejection.
        txn.status = PaymentTransaction.Status.FAILED
        txn.raw_response = data
        txn.save(update_fields=['status', 'raw_response'])
        raise PaymentError(data.get('message') or 'Payment could not be started.')

    if payment_url.startswith('/'):
        payment_url = CFG['BASE_URL'].rstrip('/') + payment_url
    return payment_url


def verify_and_settle(tran_id):
    """Verify a transaction against aamarPay and settle the order if valid.

    Returns the (possibly updated) PaymentTransaction. Safe to call more than
    once — settlement is guarded so it runs at most once per order.
    """
    try:
        txn = PaymentTransaction.objects.select_related('order').get(tran_id=tran_id)
    except PaymentTransaction.DoesNotExist:
        logger.warning('Verify called for unknown tran_id %s', tran_id)
        return None

    try:
        resp = requests.get(CFG['VERIFY_URL'], params={
            'request_id': tran_id,
            'store_id': CFG['STORE_ID'],
            'signature_key': CFG['SIGNATURE_KEY'],
            'type': 'json',
        }, timeout=30)
        data = resp.json()
    except (requests.RequestException, ValueError):
        logger.exception('aamarPay verify failed for tran_id %s', tran_id)
        return txn

    txn.raw_response = data
    txn.pg_txnid = str(data.get('pg_txnid', ''))[:100]
    txn.payment_type = str(data.get('payment_type') or data.get('pay_type') or '')[:40]

    status_code = str(data.get('status_code', ''))
    paid_amount = _to_decimal(data.get('amount'))
    order = txn.order

    if status_code == SUCCESS_STATUS_CODE and paid_amount == order.total:
        _settle(order, data)
        txn.status = PaymentTransaction.Status.SUCCESS
        txn.verified_at = timezone.now()
    else:
        txn.status = PaymentTransaction.Status.FAILED
        logger.info(
            'Verify rejected tran_id=%s status_code=%s amount=%s expected=%s',
            tran_id, status_code, paid_amount, order.total,
        )

    txn.save()
    return txn


@transaction.atomic
def _settle(order, gateway_data):
    """Commit a verified payment: commission split + stock, exactly once."""
    order = Order.objects.select_for_update().get(pk=order.pk)
    if order.payment_status != Order.Payment.PENDING:
        return  # already settled by the other of {redirect, IPN}

    pct = PlatformSetting.get_solo().commission_percentage
    items = list(order.items.select_related('product', 'vendor'))
    for item in items:
        line = item.price * item.quantity
        commission = (line * pct / Decimal('100')).quantize(Decimal('0.01'))
        item.commission_amount = commission
        item.vendor_earning = line - commission
        item.save(update_fields=['commission_amount', 'vendor_earning'])
        if item.product_id:
            # F() keeps the decrement atomic under concurrent orders.
            item.product.__class__.objects.filter(pk=item.product_id).update(
                stock=F('stock') - item.quantity,
            )

    order.payment_status = Order.Payment.PAID
    order.save(update_fields=['payment_status', 'updated_at'])

    transaction.on_commit(lambda: _notify_paid(order, items))


def _notify_paid(order, items):
    notify(
        order.customer.email,
        f'Your Araz order #{order.id} is confirmed',
        f'Thanks {order.shipping_name}! We received your payment of BDT {order.total}. '
        'You can track it from your order history.',
    )
    vendor_emails = {
        it.vendor.user.email for it in items if it.vendor_id and it.vendor.user_id
    }
    for email in vendor_emails:
        notify(
            email,
            f'New sale on Araz — order #{order.id}',
            'You have a new paid order. Open your dashboard to arrange shipping.',
        )


def _to_decimal(value):
    try:
        return Decimal(str(value)).quantize(Decimal('0.01'))
    except (TypeError, ValueError, ArithmeticError):
        return Decimal('-1')


class PaymentError(Exception):
    """Raised when the gateway can't start or process a payment."""
