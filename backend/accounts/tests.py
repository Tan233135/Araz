from rest_framework.test import APITestCase

from vendors.models import VendorProfile

from .models import User


class AuthTests(APITestCase):
    def test_customer_can_register_and_login(self):
        r = self.client.post('/api/auth/register/', {
            'email': 'c@x.com', 'password': 'strongpass123', 'role': 'customer',
        }, format='json')
        self.assertEqual(r.status_code, 201)
        self.assertEqual(User.objects.get(email='c@x.com').role, 'customer')

        r = self.client.post('/api/auth/login/', {
            'email': 'c@x.com', 'password': 'strongpass123',
        }, format='json')
        self.assertEqual(r.status_code, 200)
        self.assertIn('access', r.data)
        self.assertEqual(r.data['user']['email'], 'c@x.com')

    def test_vendor_register_creates_pending_profile(self):
        r = self.client.post('/api/auth/register/', {
            'email': 'v@x.com', 'password': 'strongpass123',
            'role': 'vendor', 'business_name': 'Vv Store',
        }, format='json')
        self.assertEqual(r.status_code, 201)
        vp = VendorProfile.objects.get(user__email='v@x.com')
        self.assertEqual(vp.verification_status, 'pending')

    def test_vendor_register_requires_business_name(self):
        r = self.client.post('/api/auth/register/', {
            'email': 'v2@x.com', 'password': 'strongpass123', 'role': 'vendor',
        }, format='json')
        self.assertEqual(r.status_code, 400)

    def test_banned_user_cannot_login(self):
        u = User.objects.create_user(email='b@x.com', password='strongpass123')
        u.is_banned = True
        u.save()
        r = self.client.post('/api/auth/login/', {
            'email': 'b@x.com', 'password': 'strongpass123',
        }, format='json')
        self.assertEqual(r.status_code, 400)

    def test_me_requires_auth(self):
        self.assertEqual(self.client.get('/api/auth/me/').status_code, 401)
