from decimal import Decimal

from rest_framework.test import APITestCase

from accounts.models import User
from catalog.models import Product
from payments.services import _settle
from vendors.models import VendorProfile

from .models import Order, OrderItem, PlatformSetting


def approved_vendor(email, shipping):
    u = User.objects.create_user(email=email, password='strongpass123', role='vendor')
    return VendorProfile.objects.create(
        user=u, business_name=email.split('@')[0], verification_status='approved',
        shipping_rate=Decimal(shipping),
    )


class CheckoutTests(APITestCase):
    def setUp(self):
        self.customer = User.objects.create_user(email='c@x.com', password='strongpass123', role='customer')
        self.v1 = approved_vendor('v1@x.com', '60')
        self.v2 = approved_vendor('v2@x.com', '120')
        self.p1 = Product.objects.create(vendor=self.v1, name='Lamp', price=Decimal('4200'), stock=8)
        self.p2 = Product.objects.create(vendor=self.v2, name='Table', price=Decimal('5600'), stock=6)

    def _address(self):
        return {'shipping_name': 'C', 'shipping_phone': '01', 'shipping_address': 'a', 'shipping_city': 'Dhaka'}

    def test_checkout_applies_shipping_per_vendor_once(self):
        self.client.force_authenticate(self.customer)
        self.client.post('/api/cart/items/', {'product': self.p1.id, 'quantity': 2}, format='json')
        self.client.post('/api/cart/items/', {'product': self.p2.id, 'quantity': 1}, format='json')
        r = self.client.post('/api/checkout/', self._address(), format='json')
        self.assertEqual(r.status_code, 201)
        # subtotal 4200*2 + 5600 = 14000, shipping 60+120 = 180
        self.assertEqual(Decimal(r.data['subtotal']), Decimal('14000.00'))
        self.assertEqual(Decimal(r.data['shipping_total']), Decimal('180.00'))
        self.assertEqual(Decimal(r.data['total']), Decimal('14180.00'))
        self.assertEqual(r.data['payment_status'], 'pending')

    def test_checkout_empty_cart_fails(self):
        self.client.force_authenticate(self.customer)
        r = self.client.post('/api/checkout/', self._address(), format='json')
        self.assertEqual(r.status_code, 400)

    def test_checkout_clears_cart(self):
        self.client.force_authenticate(self.customer)
        self.client.post('/api/cart/items/', {'product': self.p1.id, 'quantity': 1}, format='json')
        self.client.post('/api/checkout/', self._address(), format='json')
        self.assertEqual(len(self.client.get('/api/cart/').data['items']), 0)


class SettlementTests(APITestCase):
    def setUp(self):
        PlatformSetting.objects.update_or_create(pk=1, defaults={'commission_percentage': Decimal('10')})
        self.customer = User.objects.create_user(email='c@x.com', password='strongpass123', role='customer')
        self.vp = approved_vendor('v@x.com', '0')
        self.product = Product.objects.create(vendor=self.vp, name='Lamp', price=Decimal('4200'), stock=8)
        self.order = Order.objects.create(
            customer=self.customer, subtotal=Decimal('8400'), shipping_total=0, total=Decimal('8400'),
            shipping_name='C', shipping_phone='0', shipping_address='a', shipping_city='Dhaka',
        )
        self.item = OrderItem.objects.create(
            order=self.order, product=self.product, vendor=self.vp,
            product_name='Lamp', price=Decimal('4200'), quantity=2,
        )

    def test_settle_computes_commission_and_decrements_stock(self):
        _settle(self.order, {})
        self.order.refresh_from_db()
        self.item.refresh_from_db()
        self.product.refresh_from_db()
        self.assertEqual(self.order.payment_status, 'paid')
        self.assertEqual(self.item.commission_amount, Decimal('840.00'))   # 10% of 8400
        self.assertEqual(self.item.vendor_earning, Decimal('7560.00'))
        self.assertEqual(self.product.stock, 6)                            # 8 - 2

    def test_settle_is_idempotent(self):
        _settle(self.order, {})
        _settle(self.order, {})  # second call must not double-decrement
        self.product.refresh_from_db()
        self.assertEqual(self.product.stock, 6)


class DisputeTests(APITestCase):
    def setUp(self):
        self.customer = User.objects.create_user(email='c@x.com', password='strongpass123', role='customer')
        self.admin = User.objects.create_user(email='a@x.com', password='strongpass123', role='admin')
        self.vp = approved_vendor('v@x.com', '0')
        self.order = Order.objects.create(
            customer=self.customer, total=100, shipping_name='C', shipping_phone='0',
            shipping_address='a', shipping_city='Dhaka', payment_status='paid',
        )
        OrderItem.objects.create(order=self.order, vendor=self.vp, product_name='X', price=100, quantity=1)

    def test_flag_and_resolve_flow(self):
        self.client.force_authenticate(self.customer)
        r = self.client.post(f'/api/orders/{self.order.id}/flag/', {'reason': 'damaged'}, format='json')
        self.assertEqual(r.status_code, 200)

        self.client.force_authenticate(self.admin)
        self.assertEqual(len(self.client.get('/api/admin/disputes/').data), 1)
        self.client.post(f'/api/admin/disputes/{self.order.id}/resolve/')
        self.assertEqual(len(self.client.get('/api/admin/disputes/').data), 0)

    def test_stranger_cannot_flag(self):
        stranger = User.objects.create_user(email='s@x.com', password='strongpass123', role='customer')
        self.client.force_authenticate(stranger)
        r = self.client.post(f'/api/orders/{self.order.id}/flag/', {'reason': 'x'}, format='json')
        self.assertEqual(r.status_code, 403)
