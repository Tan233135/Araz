from rest_framework.test import APITestCase

from accounts.models import User
from vendors.models import VendorProfile

from .models import Category, Product


def make_vendor(email='v@x.com', approved=True):
    user = User.objects.create_user(email=email, password='strongpass123', role='vendor')
    vp = VendorProfile.objects.create(
        user=user, business_name='V Store',
        verification_status='approved' if approved else 'pending',
    )
    return user, vp


class CatalogVisibilityTests(APITestCase):
    def setUp(self):
        self.user, self.vp = make_vendor()
        self.cat = Category.objects.create(name='Gadgets')
        self.p = Product.objects.create(
            vendor=self.vp, category=self.cat, name='Widget', price=100, stock=5,
        )

    def _count(self):
        return self.client.get('/api/catalog/products/').data['count']

    def test_public_list_shows_approved_active(self):
        self.assertEqual(self._count(), 1)

    def test_hidden_when_vendor_pending(self):
        self.vp.verification_status = 'pending'
        self.vp.save()
        self.assertEqual(self._count(), 0)

    def test_hidden_when_vendor_banned(self):
        self.user.is_banned = True
        self.user.save()
        self.assertEqual(self._count(), 0)

    def test_hidden_when_inactive(self):
        self.p.is_active = False
        self.p.save()
        self.assertEqual(self._count(), 0)

    def test_search_and_category_filter(self):
        self.assertEqual(self.client.get('/api/catalog/products/?search=Widget').data['count'], 1)
        self.assertEqual(self.client.get('/api/catalog/products/?search=Nope').data['count'], 0)
        self.assertEqual(self.client.get(f'/api/catalog/products/?category={self.cat.slug}').data['count'], 1)


class VendorProductCrudTests(APITestCase):
    def test_pending_vendor_cannot_create(self):
        user, _ = make_vendor(email='pending@x.com', approved=False)
        self.client.force_authenticate(user)
        r = self.client.post('/api/vendor/products/', {'name': 'X', 'price': 10, 'stock': 1}, format='json')
        self.assertEqual(r.status_code, 403)

    def test_approved_vendor_crud_and_ownership(self):
        user, vp = make_vendor(email='ok@x.com')
        _, other_vp = make_vendor(email='other@x.com')
        Product.objects.create(vendor=other_vp, name='Theirs', price=5, stock=1)

        self.client.force_authenticate(user)
        r = self.client.post('/api/vendor/products/', {'name': 'Mine', 'price': 20, 'stock': 3}, format='json')
        self.assertEqual(r.status_code, 201)
        # Vendor only sees their own product, not the other vendor's.
        listing = self.client.get('/api/vendor/products/').data['results']
        self.assertEqual([p['name'] for p in listing], ['Mine'])
