from django.urls import path

from .views import (
    AdminDashboardView,
    AdminDisputesView,
    CartItemDetailView,
    CartItemsView,
    CartView,
    CheckoutView,
    CommissionSettingView,
    CustomerOrderDetailView,
    CustomerOrdersView,
    FlagOrderView,
    ResolveDisputeView,
    VendorOrderItemUpdateView,
    VendorOrdersView,
)

urlpatterns = [
    path('cart/', CartView.as_view(), name='cart'),
    path('cart/items/', CartItemsView.as_view(), name='cart-items'),
    path('cart/items/<int:pk>/', CartItemDetailView.as_view(), name='cart-item-detail'),
    path('checkout/', CheckoutView.as_view(), name='checkout'),
    path('orders/', CustomerOrdersView.as_view(), name='orders'),
    path('orders/<int:pk>/', CustomerOrderDetailView.as_view(), name='order-detail'),
    path('orders/<int:pk>/flag/', FlagOrderView.as_view(), name='order-flag'),
    path('vendor/orders/', VendorOrdersView.as_view(), name='vendor-orders'),
    path('vendor/orders/<int:pk>/', VendorOrderItemUpdateView.as_view(), name='vendor-order-item'),
    # Admin
    path('admin/dashboard/', AdminDashboardView.as_view(), name='admin-dashboard'),
    path('admin/settings/', CommissionSettingView.as_view(), name='admin-settings'),
    path('admin/disputes/', AdminDisputesView.as_view(), name='admin-disputes'),
    path('admin/disputes/<int:pk>/resolve/', ResolveDisputeView.as_view(), name='admin-dispute-resolve'),
]
