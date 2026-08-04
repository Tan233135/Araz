from decimal import Decimal

from rest_framework.test import APITestCase

from accounts.models import User
from catalog.models import Product
from orders.models import Order, OrderItem

from .earnings import compute_earnings
from .models import PayoutRequest, VendorProfile


def paid_order_item(customer, vendor, price, qty, earning):
    order = Order.objects.create(
        customer=customer, total=Decimal(price) * qty, shipping_name='C', shipping_phone='0',
        shipping_address='a', shipping_city='Dhaka', payment_status='paid',
    )
    return OrderItem.objects.create(
        order=order, vendor=vendor, product_name='X', price=Decimal(price),
        quantity=qty, commission_amount=Decimal(price) * qty - Decimal(earning),
        vendor_earning=Decimal(earning),
    )


class EarningsTests(APITestCase):
    def setUp(self):
        self.customer = User.objects.create_user(email='c@x.com', password='strongpass123', role='customer')
        vuser = User.objects.create_user(email='v@x.com', password='strongpass123', role='vendor')
        self.vp = VendorProfile.objects.create(user=vuser, business_name='V', verification_status='approved')

    def test_available_reflects_paid_items_and_payouts(self):
        paid_order_item(self.customer, self.vp, '100', 1, '90')  # earning 90
        self.assertEqual(compute_earnings(self.vp)['net_earnings'], Decimal('90'))
        self.assertEqual(compute_earnings(self.vp)['available'], Decimal('90'))

        PayoutRequest.objects.create(vendor=self.vp, amount=Decimal('90'))  # pending
        self.assertEqual(compute_earnings(self.vp)['available'], Decimal('0'))

    def test_request_payout_endpoint(self):
        paid_order_item(self.customer, self.vp, '100', 1, '90')
        self.client.force_authenticate(self.vp.user)
        r = self.client.post('/api/vendor/payouts/')
        self.assertEqual(r.status_code, 201)
        self.assertEqual(Decimal(r.data['amount']), Decimal('90.00'))
        # No balance left → second request rejected.
        self.assertEqual(self.client.post('/api/vendor/payouts/').status_code, 400)


class AdminActionTests(APITestCase):
    def test_admin_approve_vendor(self):
        admin = User.objects.create_user(email='a@x.com', password='strongpass123', role='admin')
        vuser = User.objects.create_user(email='v@x.com', password='strongpass123', role='vendor')
        vp = VendorProfile.objects.create(user=vuser, business_name='V', verification_status='pending')

        self.client.force_authenticate(admin)
        r = self.client.post(f'/api/admin/vendors/{vp.id}/approve/')
        self.assertEqual(r.status_code, 200)
        vp.refresh_from_db()
        self.assertEqual(vp.verification_status, 'approved')

    def test_non_admin_cannot_approve(self):
        vuser = User.objects.create_user(email='v@x.com', password='strongpass123', role='vendor')
        vp = VendorProfile.objects.create(user=vuser, business_name='V', verification_status='pending')
        self.client.force_authenticate(vuser)
        self.assertEqual(self.client.post(f'/api/admin/vendors/{vp.id}/approve/').status_code, 403)
