from django.conf import settings
from django.db import models


class VendorProfile(models.Model):
    """A vendor's storefront profile, created on vendor registration.

    Awaits admin approval before the vendor's products go public.
    """

    class Verification(models.TextChoices):
        PENDING = 'pending', 'Pending'
        APPROVED = 'approved', 'Approved'
        REJECTED = 'rejected', 'Rejected'

    class Badge(models.TextChoices):
        NEW = 'new', 'New Seller'
        RISING = 'rising', 'Rising'
        TRUSTED = 'trusted', 'Trusted'
        TOP = 'top', 'Top Rated'

    user = models.OneToOneField(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='vendor_profile',
    )
    business_name = models.CharField(max_length=150)
    description = models.TextField(blank=True)
    verification_status = models.CharField(
        max_length=10,
        choices=Verification.choices,
        default=Verification.PENDING,
    )
    shipping_rate = models.DecimalField(max_digits=8, decimal_places=2, default=0)
    return_policy = models.TextField(blank=True)
    badge_level = models.CharField(max_length=10, choices=Badge.choices, default=Badge.NEW)
    avg_rating = models.DecimalField(max_digits=3, decimal_places=2, default=0)
    rating_count = models.PositiveIntegerField(default=0)

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return f'{self.business_name} ({self.verification_status})'

    @property
    def is_approved(self):
        return self.verification_status == self.Verification.APPROVED


class PayoutRequest(models.Model):
    """A vendor's on-demand request to withdraw their available earnings.

    Settlement is simulated for the MVP: an admin marks it paid, no real bank
    transfer happens."""

    class Status(models.TextChoices):
        PENDING = 'pending', 'Pending'
        PAID = 'paid', 'Paid'

    vendor = models.ForeignKey(
        VendorProfile, on_delete=models.CASCADE, related_name='payout_requests',
    )
    amount = models.DecimalField(max_digits=12, decimal_places=2)
    status = models.CharField(max_length=10, choices=Status.choices, default=Status.PENDING)
    requested_at = models.DateTimeField(auto_now_add=True)
    paid_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        ordering = ('-requested_at',)

    def __str__(self):
        return f'Payout {self.amount} to {self.vendor.business_name} ({self.status})'
