from django.urls import path
from rest_framework.routers import DefaultRouter

from .views import (
    AdminPayoutViewSet,
    AdminVendorViewSet,
    MyPayoutsView,
    MyVendorProfileView,
    PublicVendorView,
    VendorEarningsView,
)

router = DefaultRouter()
router.register('admin/vendors', AdminVendorViewSet, basename='admin-vendor')
router.register('admin/payouts', AdminPayoutViewSet, basename='admin-payout')

urlpatterns = [
    path('vendor/profile/', MyVendorProfileView.as_view(), name='vendor-profile'),
    path('vendor/earnings/', VendorEarningsView.as_view(), name='vendor-earnings'),
    path('vendor/payouts/', MyPayoutsView.as_view(), name='vendor-payouts'),
    path('vendors/<int:pk>/', PublicVendorView.as_view(), name='vendor-storefront'),
    *router.urls,
]
