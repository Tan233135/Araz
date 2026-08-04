from django.conf import settings
from django.core.validators import MaxValueValidator, MinValueValidator
from django.db import models


class Review(models.Model):
    """A customer's rating of a product OR a vendor (never both on one row).

    A product review targets a single product; a vendor review targets the
    seller's storefront. Each customer may leave at most one of each. Both
    require a completed purchase — enforced in the serializer, see
    ``reviews.services``.
    """

    customer = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='reviews',
    )
    product = models.ForeignKey(
        'catalog.Product',
        on_delete=models.CASCADE,
        null=True,
        blank=True,
        related_name='reviews',
    )
    vendor = models.ForeignKey(
        'vendors.VendorProfile',
        on_delete=models.CASCADE,
        null=True,
        blank=True,
        related_name='reviews',
    )
    rating = models.PositiveSmallIntegerField(
        validators=[MinValueValidator(1), MaxValueValidator(5)],
    )
    comment = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ('-created_at',)
        constraints = [
            models.UniqueConstraint(
                fields=['customer', 'product'],
                condition=models.Q(product__isnull=False),
                name='uniq_customer_product_review',
            ),
            models.UniqueConstraint(
                fields=['customer', 'vendor'],
                condition=models.Q(vendor__isnull=False),
                name='uniq_customer_vendor_review',
            ),
            models.CheckConstraint(
                condition=models.Q(product__isnull=False) | models.Q(vendor__isnull=False),
                name='review_targets_product_or_vendor',
            ),
        ]

    def __str__(self):
        target = 'vendor' if self.vendor_id else 'product'
        return f'{self.rating}star {target} review by {self.customer_id}'

    @property
    def is_vendor_review(self):
        return self.vendor_id is not None and self.product_id is None
