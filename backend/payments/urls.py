from django.urls import path

from .views import (
    InitiatePaymentView,
    payment_cancel,
    payment_fail,
    payment_ipn,
    payment_success,
)

# Mounted under /api/payments/ (see config.urls).
urlpatterns = [
    path('initiate/', InitiatePaymentView.as_view(), name='payment-initiate'),
    path('callback/success/', payment_success, name='payment-success'),
    path('callback/fail/', payment_fail, name='payment-fail'),
    path('callback/cancel/', payment_cancel, name='payment-cancel'),
    path('ipn/', payment_ipn, name='payment-ipn'),
]
