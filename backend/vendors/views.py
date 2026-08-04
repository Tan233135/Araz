from decimal import Decimal

from django.db.models import Count, Q
from django.utils import timezone
from rest_framework import generics, permissions, status, viewsets
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.views import APIView

from accounts.permissions import IsAdmin, IsApprovedVendor, IsVendor
from config.notifications import notify

from .earnings import compute_earnings
from .models import PayoutRequest, VendorProfile
from .serializers import (
    AdminPayoutSerializer,
    AdminVendorSerializer,
    PayoutRequestSerializer,
    PublicVendorSerializer,
    VendorProfileSerializer,
)

# Count only products that would show publicly on the storefront.
PUBLIC_PRODUCTS = Q(products__is_active=True)


class MyVendorProfileView(generics.RetrieveUpdateAPIView):
    """GET/PATCH /api/vendor/profile/ — the vendor's own storefront settings."""

    permission_classes = [IsVendor]
    serializer_class = VendorProfileSerializer

    def get_object(self):
        return (
            VendorProfile.objects
            .annotate(product_count=Count('products'))
            .get(pk=self.request.user.vendor_profile.pk)
        )


class PublicVendorView(generics.RetrieveAPIView):
    """GET /api/vendors/<id>/ — public storefront header for an approved,
    non-banned vendor."""

    permission_classes = [permissions.AllowAny]
    serializer_class = PublicVendorSerializer

    def get_queryset(self):
        return (
            VendorProfile.objects
            .filter(
                verification_status=VendorProfile.Verification.APPROVED,
                user__is_banned=False,
            )
            .annotate(product_count=Count('products', filter=PUBLIC_PRODUCTS))
        )


class AdminVendorViewSet(viewsets.ReadOnlyModelViewSet):
    """Admin vendor queue + approve/reject actions."""

    permission_classes = [IsAdmin]
    serializer_class = AdminVendorSerializer
    filterset_fields = ['verification_status']
    search_fields = ['business_name', 'user__email']

    def get_queryset(self):
        return VendorProfile.objects.select_related('user').all()

    @action(detail=True, methods=['post'])
    def approve(self, request, pk=None):
        vendor = self.get_object()
        vendor.verification_status = VendorProfile.Verification.APPROVED
        vendor.save(update_fields=['verification_status', 'updated_at'])
        notify(
            vendor.user.email,
            'Your Araz store is approved',
            f'Good news — "{vendor.business_name}" has been approved. '
            'You can now list products and receive orders.',
        )
        return Response(self.get_serializer(vendor).data)

    @action(detail=True, methods=['post'])
    def reject(self, request, pk=None):
        vendor = self.get_object()
        vendor.verification_status = VendorProfile.Verification.REJECTED
        vendor.save(update_fields=['verification_status', 'updated_at'])
        reason = request.data.get('reason', '')
        notify(
            vendor.user.email,
            'Update on your Araz store application',
            f'Your application for "{vendor.business_name}" was not approved. '
            + (f'Reason: {reason}' if reason else 'Please contact support for details.'),
        )
        return Response(self.get_serializer(vendor).data)


class VendorEarningsView(APIView):
    """GET /api/vendor/earnings/ — gross sales, commission, net, and the
    balance available to withdraw, plus this vendor's payout history."""

    permission_classes = [IsApprovedVendor]

    def get(self, request):
        vendor = request.user.vendor_profile
        data = compute_earnings(vendor)
        data['payouts'] = PayoutRequestSerializer(
            vendor.payout_requests.all(), many=True,
        ).data
        return Response(data)


class MyPayoutsView(APIView):
    """POST /api/vendor/payouts/ — request a payout of the available balance."""

    permission_classes = [IsApprovedVendor]

    def post(self, request):
        vendor = request.user.vendor_profile
        available = compute_earnings(vendor)['available']
        if available <= Decimal('0'):
            return Response({'detail': 'No balance available to withdraw.'},
                            status=status.HTTP_400_BAD_REQUEST)
        payout = PayoutRequest.objects.create(vendor=vendor, amount=available)
        return Response(PayoutRequestSerializer(payout).data,
                        status=status.HTTP_201_CREATED)


class AdminPayoutViewSet(viewsets.ReadOnlyModelViewSet):
    """Admin payout queue + mark-as-paid action."""

    permission_classes = [IsAdmin]
    serializer_class = AdminPayoutSerializer
    filterset_fields = ['status']

    def get_queryset(self):
        return PayoutRequest.objects.select_related('vendor', 'vendor__user').all()

    @action(detail=True, methods=['post'])
    def mark_paid(self, request, pk=None):
        payout = self.get_object()
        if payout.status != PayoutRequest.Status.PAID:
            payout.status = PayoutRequest.Status.PAID
            payout.paid_at = timezone.now()
            payout.save(update_fields=['status', 'paid_at'])
            notify(
                payout.vendor.user.email,
                'Your Araz payout has been processed',
                f'Your payout of BDT {payout.amount} has been marked as paid.',
            )
        return Response(self.get_serializer(payout).data)
