from decimal import Decimal

from django.conf import settings
from django.db import models


class PlatformSetting(models.Model):
    """Singleton row holding admin-editable marketplace settings.

    Only the commission percentage for now (Phase 5 admin edits it). Always
    stored on pk=1 — use ``PlatformSetting.get_solo()`` to read it.
    """

    commission_percentage = models.DecimalField(
        max_digits=5, decimal_places=2,
        default=settings.DEFAULT_COMMISSION_PERCENTAGE,
    )
    updated_at = models.DateTimeField(auto_now=True)

    def save(self, *args, **kwargs):
        self.pk = 1
        super().save(*args, **kwargs)

    def __str__(self):
        return f'Commission {self.commission_percentage}%'

    @classmethod
    def get_solo(cls):
        obj, _ = cls.objects.get_or_create(
            pk=1,
            defaults={'commission_percentage': settings.DEFAULT_COMMISSION_PERCENTAGE},
        )
        return obj


class Cart(models.Model):
    """A customer's single active cart. Items may span multiple vendors."""

    user = models.OneToOneField(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='cart',
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return f'Cart({self.user.email})'

    @property
    def subtotal(self):
        return sum((i.line_total for i in self.items.all()), Decimal('0'))


class CartItem(models.Model):
    cart = models.ForeignKey(Cart, on_delete=models.CASCADE, related_name='items')
    product = models.ForeignKey('catalog.Product', on_delete=models.CASCADE)
    quantity = models.PositiveIntegerField(default=1)
    added_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        constraints = [
            models.UniqueConstraint(fields=['cart', 'product'], name='uniq_cart_product'),
        ]
        ordering = ('added_at',)

    @property
    def line_total(self):
        return self.product.price * self.quantity


class Order(models.Model):
    """A placed order. May contain items from several vendors; each vendor's
    shipping rate is applied once and tracked per OrderItem."""

    class Status(models.TextChoices):
        PLACED = 'placed', 'Placed'
        SHIPPED = 'shipped', 'Shipped'
        DELIVERED = 'delivered', 'Delivered'

    class Payment(models.TextChoices):
        PENDING = 'pending', 'Pending'
        PAID = 'paid', 'Paid'
        FAILED = 'failed', 'Failed'

    customer = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='orders',
    )
    subtotal = models.DecimalField(max_digits=12, decimal_places=2, default=0)
    shipping_total = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    total = models.DecimalField(max_digits=12, decimal_places=2, default=0)

    # Shipping / contact snapshot (also feeds the aamarPay customer fields).
    shipping_name = models.CharField(max_length=120)
    shipping_phone = models.CharField(max_length=20)
    shipping_address = models.TextField()
    shipping_city = models.CharField(max_length=80)

    status = models.CharField(max_length=10, choices=Status.choices, default=Status.PLACED)
    payment_status = models.CharField(max_length=10, choices=Payment.choices, default=Payment.PENDING)

    # Dispute handling (populated in Phase 5).
    is_flagged = models.BooleanField(default=False)
    flag_reason = models.CharField(max_length=255, blank=True)

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ('-created_at',)

    def __str__(self):
        return f'Order #{self.pk} ({self.payment_status})'

    def recalc_status(self):
        """Aggregate the per-vendor shipping states into one order status."""
        states = list(self.items.values_list('shipping_status', flat=True))
        if states and all(s == OrderItem.Shipping.DELIVERED for s in states):
            self.status = self.Status.DELIVERED
        elif any(s in (OrderItem.Shipping.SHIPPED, OrderItem.Shipping.DELIVERED) for s in states):
            self.status = self.Status.SHIPPED
        else:
            self.status = self.Status.PLACED
        self.save(update_fields=['status', 'updated_at'])


class OrderItem(models.Model):
    """One product line within an order, owned by a single vendor.

    Price/name are snapshotted so the record survives product edits. The
    commission split is written when payment is verified."""

    class Shipping(models.TextChoices):
        PLACED = 'placed', 'Placed'
        SHIPPED = 'shipped', 'Shipped'
        DELIVERED = 'delivered', 'Delivered'

    order = models.ForeignKey(Order, on_delete=models.CASCADE, related_name='items')
    product = models.ForeignKey(
        'catalog.Product', on_delete=models.SET_NULL, null=True, related_name='order_items',
    )
    vendor = models.ForeignKey(
        'vendors.VendorProfile', on_delete=models.SET_NULL, null=True, related_name='order_items',
    )
    product_name = models.CharField(max_length=160)
    price = models.DecimalField(max_digits=10, decimal_places=2)
    quantity = models.PositiveIntegerField()

    commission_amount = models.DecimalField(max_digits=12, decimal_places=2, default=0)
    vendor_earning = models.DecimalField(max_digits=12, decimal_places=2, default=0)

    shipping_status = models.CharField(
        max_length=10, choices=Shipping.choices, default=Shipping.PLACED,
    )

    class Meta:
        ordering = ('id',)

    def __str__(self):
        return f'{self.quantity}x {self.product_name}'

    @property
    def line_total(self):
        return self.price * self.quantity
