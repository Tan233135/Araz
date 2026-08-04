from django.db import models


class PaymentTransaction(models.Model):
    """One payment attempt against an order via a gateway.

    A fresh row (with a fresh ``tran_id``) is created for every attempt, so a
    retry after failure never reuses an id. The gateway's full verify JSON is
    kept in ``raw_response`` for debugging failed demos.
    """

    class Status(models.TextChoices):
        INITIATED = 'initiated', 'Initiated'
        SUCCESS = 'success', 'Success'
        FAILED = 'failed', 'Failed'
        CANCELLED = 'cancelled', 'Cancelled'

    order = models.ForeignKey(
        'orders.Order', on_delete=models.CASCADE, related_name='transactions',
    )
    tran_id = models.CharField(max_length=64, unique=True)
    gateway = models.CharField(max_length=20, default='aamarpay')
    amount = models.DecimalField(max_digits=12, decimal_places=2)
    status = models.CharField(max_length=10, choices=Status.choices, default=Status.INITIATED)

    pg_txnid = models.CharField(max_length=100, blank=True)
    payment_type = models.CharField(max_length=40, blank=True)
    raw_response = models.JSONField(default=dict, blank=True)
    verified_at = models.DateTimeField(null=True, blank=True)

    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ('-created_at',)

    def __str__(self):
        return f'{self.tran_id} ({self.status})'
