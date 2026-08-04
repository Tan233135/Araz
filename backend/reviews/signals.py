"""Keep VendorProfile.avg_rating / rating_count in sync with vendor reviews.

Vendor storefront rating is computed from direct vendor reviews (the ones
that target the seller, not an individual product). Product review averages
are computed per-product at read time in the catalog serializer.
"""
from django.db.models import Avg, Count
from django.db.models.signals import post_delete, post_save
from django.dispatch import receiver

from vendors.models import VendorProfile

from .models import Review


def recompute_vendor_rating(vendor_id):
    if not vendor_id:
        return
    stats = (
        Review.objects
        .filter(vendor_id=vendor_id, product__isnull=True)
        .aggregate(avg=Avg('rating'), count=Count('id'))
    )
    VendorProfile.objects.filter(pk=vendor_id).update(
        avg_rating=round(stats['avg'] or 0, 2),
        rating_count=stats['count'] or 0,
    )


@receiver(post_save, sender=Review)
def review_saved(sender, instance, **kwargs):
    recompute_vendor_rating(instance.vendor_id)


@receiver(post_delete, sender=Review)
def review_deleted(sender, instance, **kwargs):
    recompute_vendor_rating(instance.vendor_id)
