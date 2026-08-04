from decimal import Decimal
from unittest.mock import patch

from rest_framework.test import APITestCase

from accounts.models import User
from catalog.models import Product
from orders.models import Order, OrderItem, PlatformSetting
from vendors.models import VendorProfile

from .models import PaymentTransaction
from .services import verify_and_settle


class _FakeResponse:
    def __init__(self, payload):
        self._payload = payload

    def json(self):
        return self._payload


class VerifyAndSettleTests(APITestCase):
    def setUp(self):
        PlatformSetting.objects.update_or_create(pk=1, defaults={'commission_percentage': Decimal('10')})
        self.customer = User.objects.create_user(email='c@x.com', password='strongpass123', role='customer')
        vuser = User.objects.create_user(email='v@x.com', password='strongpass123', role='vendor')
        self.vp = VendorProfile.objects.create(user=vuser, business_name='V', verification_status='approved')
        self.product = Product.objects.create(vendor=self.vp, name='Lamp', price=Decimal('100'), stock=5)
        self.order = Order.objects.create(
            customer=self.customer, subtotal=Decimal('100'), shipping_total=0, total=Decimal('100'),
            shipping_name='C', shipping_phone='0', shipping_address='a', shipping_city='Dhaka',
        )
        OrderItem.objects.create(
            order=self.order, product=self.product, vendor=self.vp,
            product_name='Lamp', price=Decimal('100'), quantity=1,
        )
        self.txn = PaymentTransaction.objects.create(
            order=self.order, tran_id='abc123', amount=Decimal('100'),
        )

    @patch('payments.services.requests.get')
    def test_valid_payment_settles_order(self, mock_get):
        mock_get.return_value = _FakeResponse({'status_code': '2', 'amount': '100.00', 'pg_txnid': 'PG1'})
        txn = verify_and_settle('abc123')
        self.order.refresh_from_db()
        self.assertEqual(txn.status, 'success')
        self.assertEqual(self.order.payment_status, 'paid')
        self.product.refresh_from_db()
        self.assertEqual(self.product.stock, 4)

    @patch('payments.services.requests.get')
    def test_amount_mismatch_rejected(self, mock_get):
        # Gateway says success but for the wrong amount — must NOT settle.
        mock_get.return_value = _FakeResponse({'status_code': '2', 'amount': '1.00'})
        txn = verify_and_settle('abc123')
        self.order.refresh_from_db()
        self.assertEqual(txn.status, 'failed')
        self.assertEqual(self.order.payment_status, 'pending')

    @patch('payments.services.requests.get')
    def test_unsuccessful_status_rejected(self, mock_get):
        mock_get.return_value = _FakeResponse({'status_code': '8', 'amount': '100.00'})
        txn = verify_and_settle('abc123')
        self.order.refresh_from_db()
        self.assertEqual(txn.status, 'failed')
        self.assertEqual(self.order.payment_status, 'pending')

    @patch('payments.services.requests.get')
    def test_raw_response_is_stored(self, mock_get):
        payload = {'status_code': '2', 'amount': '100.00', 'pay_type': 'bkash'}
        mock_get.return_value = _FakeResponse(payload)
        verify_and_settle('abc123')
        self.txn.refresh_from_db()
        self.assertEqual(self.txn.raw_response, payload)
        self.assertEqual(self.txn.payment_type, 'bkash')
