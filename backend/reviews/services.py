"""Purchase verification for reviews.

The PRD requires that a customer may review a product or vendor only after
they have actually bought from them. Orders arrive in Phase 4, so these
helpers look the ``orders`` models up lazily: until that app ships its
``OrderItem`` model the gate simply returns ``False`` (no unverified reviews
can be created through the API). Demo review content is seeded directly at
the model level, which bypasses this gate on purpose.
"""


def _paid_order_items(customer):
    """OrderItems the customer has paid for, or None if orders don't exist yet."""
    try:
        from orders.models import OrderItem  # noqa: PLC0415 — deliberate lazy import
    except (ImportError, RuntimeError):
        return None
    return OrderItem.objects.filter(
        order__customer=customer,
        order__payment_status='paid',
    )


def has_purchased_product(customer, product):
    items = _paid_order_items(customer)
    if items is None:
        return False
    return items.filter(product=product).exists()


def has_purchased_from_vendor(customer, vendor):
    items = _paid_order_items(customer)
    if items is None:
        return False
    return items.filter(vendor=vendor).exists()
