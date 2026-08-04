from decimal import Decimal

from django.db import transaction
from django.db.models import DecimalField, F, Sum
from django.shortcuts import get_object_or_404
from rest_framework import status
from rest_framework.generics import ListAPIView, RetrieveAPIView
from rest_framework.response import Response
from rest_framework.views import APIView

from accounts.permissions import IsAdmin, IsApprovedVendor, IsCustomer
from vendors.models import VendorProfile

from .models import Cart, CartItem, Order, OrderItem, PlatformSetting
from .serializers import (
    AddToCartSerializer,
    AdminOrderSerializer,
    CartSerializer,
    CheckoutSerializer,
    OrderSerializer,
    PlatformSettingSerializer,
    VendorOrderItemSerializer,
)


def _get_cart(user):
    cart, _ = Cart.objects.get_or_create(user=user)
    return cart


def _cart_response(cart):
    cart = Cart.objects.prefetch_related('items__product__vendor').get(pk=cart.pk)
    return Response(CartSerializer(cart).data)


class CartView(APIView):
    """GET /api/cart/ — the signed-in customer's cart."""

    permission_classes = [IsCustomer]

    def get(self, request):
        return _cart_response(_get_cart(request.user))


class CartItemsView(APIView):
    """POST /api/cart/items/ — add a product (or bump quantity)."""

    permission_classes = [IsCustomer]

    def post(self, request):
        serializer = AddToCartSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        product = serializer.validated_data['product']
        qty = serializer.validated_data['quantity']

        cart = _get_cart(request.user)
        item, created = CartItem.objects.get_or_create(
            cart=cart, product=product, defaults={'quantity': qty},
        )
        if not created:
            item.quantity = min(item.quantity + qty, product.stock)
            item.save(update_fields=['quantity'])
        return _cart_response(cart)


class CartItemDetailView(APIView):
    """PATCH/DELETE /api/cart/items/<id>/ — set quantity or remove."""

    permission_classes = [IsCustomer]

    def get_item(self, request, pk):
        return get_object_or_404(CartItem, pk=pk, cart__user=request.user)

    def patch(self, request, pk):
        item = self.get_item(request, pk)
        qty = int(request.data.get('quantity', item.quantity))
        if qty < 1:
            item.delete()
        else:
            item.quantity = min(qty, item.product.stock)
            item.save(update_fields=['quantity'])
        return _cart_response(item.cart)

    def delete(self, request, pk):
        item = self.get_item(request, pk)
        cart = item.cart
        item.delete()
        return _cart_response(cart)


class CheckoutView(APIView):
    """POST /api/checkout/ — turn the cart into a pending Order.

    Per-vendor shipping is applied once per distinct vendor. Commission and
    stock changes happen later, only after the payment is verified."""

    permission_classes = [IsCustomer]

    @transaction.atomic
    def post(self, request):
        serializer = CheckoutSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        cart = _get_cart(request.user)
        items = list(cart.items.select_related('product', 'product__vendor'))
        if not items:
            return Response({'detail': 'Your cart is empty.'},
                            status=status.HTTP_400_BAD_REQUEST)

        for it in items:
            if not it.product.is_public:
                return Response({'detail': f'"{it.product.name}" is no longer available.'},
                                status=status.HTTP_400_BAD_REQUEST)
            if it.product.stock < it.quantity:
                return Response(
                    {'detail': f'Only {it.product.stock} of "{it.product.name}" left.'},
                    status=status.HTTP_400_BAD_REQUEST,
                )

        subtotal = sum((it.line_total for it in items), Decimal('0'))
        vendor_rates = {it.product.vendor_id: it.product.vendor.shipping_rate for it in items}
        shipping_total = sum(vendor_rates.values(), Decimal('0'))

        order = Order.objects.create(
            customer=request.user,
            subtotal=subtotal,
            shipping_total=shipping_total,
            total=subtotal + shipping_total,
            **serializer.validated_data,
        )
        OrderItem.objects.bulk_create([
            OrderItem(
                order=order,
                product=it.product,
                vendor=it.product.vendor,
                product_name=it.product.name,
                price=it.product.price,
                quantity=it.quantity,
            )
            for it in items
        ])
        cart.items.all().delete()
        return Response(OrderSerializer(order).data, status=status.HTTP_201_CREATED)


class CustomerOrdersView(ListAPIView):
    """GET /api/orders/ — the customer's order history."""

    permission_classes = [IsCustomer]
    serializer_class = OrderSerializer
    pagination_class = None

    def get_queryset(self):
        return (
            Order.objects.filter(customer=self.request.user)
            .prefetch_related('items__product', 'items__vendor')
        )


class CustomerOrderDetailView(RetrieveAPIView):
    """GET /api/orders/<id>/ — a single order the customer owns."""

    permission_classes = [IsCustomer]
    serializer_class = OrderSerializer

    def get_queryset(self):
        return (
            Order.objects.filter(customer=self.request.user)
            .prefetch_related('items__product', 'items__vendor')
        )


class VendorOrdersView(ListAPIView):
    """GET /api/vendor/orders/ — line items sold by this vendor (paid orders)."""

    permission_classes = [IsApprovedVendor]
    serializer_class = VendorOrderItemSerializer
    pagination_class = None

    def get_queryset(self):
        return (
            OrderItem.objects
            .filter(vendor=self.request.user.vendor_profile,
                    order__payment_status=Order.Payment.PAID)
            .select_related('order')
        )


class VendorOrderItemUpdateView(APIView):
    """PATCH /api/vendor/orders/<id>/ — vendor advances shipping status."""

    permission_classes = [IsApprovedVendor]

    def patch(self, request, pk):
        item = get_object_or_404(
            OrderItem, pk=pk, vendor=request.user.vendor_profile,
        )
        new_status = request.data.get('shipping_status')
        valid = {c[0] for c in OrderItem.Shipping.choices}
        if new_status not in valid:
            return Response({'detail': 'Invalid shipping status.'},
                            status=status.HTTP_400_BAD_REQUEST)
        item.shipping_status = new_status
        item.save(update_fields=['shipping_status'])
        item.order.recalc_status()
        return Response(VendorOrderItemSerializer(item).data)


class FlagOrderView(APIView):
    """POST /api/orders/<id>/flag/ {reason} — customer (owner) or a vendor with
    an item in the order raises a dispute for admin review."""

    def post(self, request, pk):
        user = request.user
        order = get_object_or_404(Order, pk=pk)
        is_owner = order.customer_id == user.id
        is_seller = (
            user.role == 'vendor'
            and hasattr(user, 'vendor_profile')
            and order.items.filter(vendor=user.vendor_profile).exists()
        )
        if not (is_owner or is_seller):
            return Response({'detail': 'You cannot flag this order.'},
                            status=status.HTTP_403_FORBIDDEN)
        order.is_flagged = True
        order.flag_reason = (request.data.get('reason') or '').strip()[:255]
        order.save(update_fields=['is_flagged', 'flag_reason', 'updated_at'])
        return Response({'is_flagged': True, 'flag_reason': order.flag_reason})


class AdminDashboardView(APIView):
    """GET /api/admin/dashboard/ — marketplace-wide sales/commission summary."""

    permission_classes = [IsAdmin]

    def get(self, request):
        paid = Order.objects.filter(payment_status=Order.Payment.PAID)
        paid_items = OrderItem.objects.filter(order__payment_status=Order.Payment.PAID)

        totals = paid.aggregate(sales=Sum('total'))
        commission = paid_items.aggregate(c=Sum('commission_amount'))['c'] or Decimal('0')

        top_vendors = list(
            VendorProfile.objects
            .filter(order_items__order__payment_status=Order.Payment.PAID)
            .annotate(
                sales=Sum(
                    F('order_items__price') * F('order_items__quantity'),
                    output_field=DecimalField(),
                ),
                earnings=Sum('order_items__vendor_earning'),
            )
            .order_by('-sales')
            .values('id', 'business_name', 'sales', 'earnings')[:5]
        )

        return Response({
            'total_orders': Order.objects.count(),
            'paid_orders': paid.count(),
            'total_sales': totals['sales'] or Decimal('0'),
            'total_commission': commission,
            'vendor_count': VendorProfile.objects.filter(
                verification_status=VendorProfile.Verification.APPROVED).count(),
            'pending_vendors': VendorProfile.objects.filter(
                verification_status=VendorProfile.Verification.PENDING).count(),
            'flagged_orders': Order.objects.filter(is_flagged=True).count(),
            'commission_percentage': PlatformSetting.get_solo().commission_percentage,
            'top_vendors': top_vendors,
        })


class CommissionSettingView(APIView):
    """GET/PATCH /api/admin/settings/ — the platform commission percentage."""

    permission_classes = [IsAdmin]

    def get(self, request):
        return Response(PlatformSettingSerializer(PlatformSetting.get_solo()).data)

    def patch(self, request):
        setting = PlatformSetting.get_solo()
        serializer = PlatformSettingSerializer(setting, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(serializer.data)


class AdminDisputesView(ListAPIView):
    """GET /api/admin/disputes/ — orders flagged for dispute review."""

    permission_classes = [IsAdmin]
    serializer_class = AdminOrderSerializer
    pagination_class = None

    def get_queryset(self):
        return (
            Order.objects.filter(is_flagged=True)
            .select_related('customer')
            .prefetch_related('items__vendor')
        )


class ResolveDisputeView(APIView):
    """POST /api/admin/disputes/<id>/resolve/ — clear an order's flag."""

    permission_classes = [IsAdmin]

    def post(self, request, pk):
        order = get_object_or_404(Order, pk=pk)
        order.is_flagged = False
        order.flag_reason = ''
        order.save(update_fields=['is_flagged', 'flag_reason', 'updated_at'])
        return Response({'id': order.id, 'is_flagged': False})
