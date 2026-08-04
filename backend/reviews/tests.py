from rest_framework.test import APITestCase

from accounts.models import User
from catalog.models import Product
from orders.models import Order, OrderItem
from vendors.models import VendorProfile

from .models import Review


class ReviewTests(APITestCase):
    def setUp(self):
        self.customer = User.objects.create_user(email='c@x.com', password='strongpass123', role='customer')
        vuser = User.objects.create_user(email='v@x.com', password='strongpass123', role='vendor')
        self.vp = VendorProfile.objects.create(user=vuser, business_name='V', verification_status='approved')
        self.product = Product.objects.create(vendor=self.vp, name='Widget', price=100, stock=5)

    def _buy(self):
        order = Order.objects.create(
            customer=self.customer, subtotal=100, shipping_total=0, total=100,
            shipping_name='C', shipping_phone='0', shipping_address='a',
            shipping_city='Dhaka', payment_status='paid',
        )
        OrderItem.objects.create(
            order=order, product=self.product, vendor=self.vp,
            product_name='Widget', price=100, quantity=1,
        )

    def test_review_blocked_without_purchase(self):
        self.client.force_authenticate(self.customer)
        r = self.client.post('/api/reviews/', {'product': self.product.id, 'rating': 5}, format='json')
        self.assertEqual(r.status_code, 400)

    def test_review_allowed_after_purchase(self):
        self._buy()
        self.client.force_authenticate(self.customer)
        r = self.client.post('/api/reviews/', {'product': self.product.id, 'rating': 5}, format='json')
        self.assertEqual(r.status_code, 201)

    def test_cannot_review_twice(self):
        self._buy()
        self.client.force_authenticate(self.customer)
        self.client.post('/api/reviews/', {'product': self.product.id, 'rating': 5}, format='json')
        r = self.client.post('/api/reviews/', {'product': self.product.id, 'rating': 3}, format='json')
        self.assertEqual(r.status_code, 400)

    def test_must_target_exactly_one(self):
        self._buy()
        self.client.force_authenticate(self.customer)
        r = self.client.post('/api/reviews/', {'rating': 5}, format='json')
        self.assertEqual(r.status_code, 400)

    def test_vendor_rating_recomputed_on_save(self):
        other = User.objects.create_user(email='c2@x.com', password='strongpass123', role='customer')
        Review.objects.create(customer=self.customer, vendor=self.vp, rating=4)
        Review.objects.create(customer=other, vendor=self.vp, rating=2)
        self.vp.refresh_from_db()
        self.assertEqual(self.vp.rating_count, 2)
        self.assertEqual(float(self.vp.avg_rating), 3.0)

    def test_reviews_list_filtered_by_target(self):
        Review.objects.create(customer=self.customer, product=self.product, rating=5)
        r = self.client.get(f'/api/reviews/?product={self.product.id}')
        self.assertEqual(len(r.data), 1)
        # No target filter → empty (a bare dump isn't exposed).
        self.assertEqual(len(self.client.get('/api/reviews/').data), 0)
