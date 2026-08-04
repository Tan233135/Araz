from rest_framework import serializers

from catalog.models import Product

from .models import Cart, CartItem, Order, OrderItem, PlatformSetting


# --- Cart ---------------------------------------------------------------

class CartItemSerializer(serializers.ModelSerializer):
    """A cart line with enough product/vendor context for the cart UI to
    group by vendor and apply each vendor's shipping rate."""

    name = serializers.CharField(source='product.name', read_only=True)
    slug = serializers.CharField(source='product.slug', read_only=True)
    price = serializers.DecimalField(source='product.price', max_digits=10, decimal_places=2, read_only=True)
    image = serializers.ImageField(source='product.image', read_only=True)
    stock = serializers.IntegerField(source='product.stock', read_only=True)
    vendor_id = serializers.IntegerField(source='product.vendor_id', read_only=True)
    vendor_name = serializers.CharField(source='product.vendor.business_name', read_only=True)
    vendor_shipping = serializers.DecimalField(
        source='product.vendor.shipping_rate', max_digits=8, decimal_places=2, read_only=True,
    )
    line_total = serializers.DecimalField(max_digits=12, decimal_places=2, read_only=True)

    class Meta:
        model = CartItem
        fields = (
            'id', 'product', 'name', 'slug', 'price', 'image', 'stock',
            'quantity', 'vendor_id', 'vendor_name', 'vendor_shipping', 'line_total',
        )
        read_only_fields = ('id',)


class CartSerializer(serializers.ModelSerializer):
    items = CartItemSerializer(many=True, read_only=True)
    subtotal = serializers.DecimalField(max_digits=12, decimal_places=2, read_only=True)

    class Meta:
        model = Cart
        fields = ('id', 'items', 'subtotal')


class AddToCartSerializer(serializers.Serializer):
    product = serializers.PrimaryKeyRelatedField(queryset=Product.objects.all())
    quantity = serializers.IntegerField(min_value=1, default=1)

    def validate(self, attrs):
        product = attrs['product']
        if not product.is_public:
            raise serializers.ValidationError('This product is not available.')
        if product.stock < attrs['quantity']:
            raise serializers.ValidationError(f'Only {product.stock} in stock.')
        return attrs


# --- Orders -------------------------------------------------------------

class OrderItemSerializer(serializers.ModelSerializer):
    slug = serializers.CharField(source='product.slug', read_only=True, default=None)
    image = serializers.ImageField(source='product.image', read_only=True, default=None)
    vendor_name = serializers.CharField(source='vendor.business_name', read_only=True, default=None)

    class Meta:
        model = OrderItem
        fields = (
            'id', 'product', 'slug', 'image', 'product_name', 'vendor', 'vendor_name',
            'price', 'quantity', 'line_total', 'shipping_status',
        )
        read_only_fields = fields


class OrderSerializer(serializers.ModelSerializer):
    items = OrderItemSerializer(many=True, read_only=True)

    class Meta:
        model = Order
        fields = (
            'id', 'subtotal', 'shipping_total', 'total',
            'shipping_name', 'shipping_phone', 'shipping_address', 'shipping_city',
            'status', 'payment_status', 'is_flagged', 'items', 'created_at',
        )
        read_only_fields = fields


class AdminOrderSerializer(serializers.ModelSerializer):
    """Admin/dispute view of an order, with buyer identity and flag reason."""

    customer_email = serializers.EmailField(source='customer.email', read_only=True)
    customer_name = serializers.CharField(source='shipping_name', read_only=True)
    items = OrderItemSerializer(many=True, read_only=True)

    class Meta:
        model = Order
        fields = (
            'id', 'customer_email', 'customer_name', 'total', 'status',
            'payment_status', 'is_flagged', 'flag_reason', 'items', 'created_at',
        )
        read_only_fields = fields


class PlatformSettingSerializer(serializers.ModelSerializer):
    class Meta:
        model = PlatformSetting
        fields = ('commission_percentage', 'updated_at')
        read_only_fields = ('updated_at',)

    def validate_commission_percentage(self, value):
        if not 0 <= value <= 100:
            raise serializers.ValidationError('Commission must be between 0 and 100.')
        return value


class CheckoutSerializer(serializers.Serializer):
    """Input for turning the cart into a pending order."""

    shipping_name = serializers.CharField(max_length=120)
    shipping_phone = serializers.CharField(max_length=20)
    shipping_address = serializers.CharField()
    shipping_city = serializers.CharField(max_length=80)


# --- Vendor-facing ------------------------------------------------------

class VendorOrderItemSerializer(serializers.ModelSerializer):
    """A vendor's view of one of their sold line items, with buyer/order
    context. Only ``shipping_status`` is writable."""

    order_id = serializers.IntegerField(source='order.id', read_only=True)
    customer_name = serializers.CharField(source='order.shipping_name', read_only=True)
    shipping_city = serializers.CharField(source='order.shipping_city', read_only=True)
    ordered_at = serializers.DateTimeField(source='order.created_at', read_only=True)

    class Meta:
        model = OrderItem
        fields = (
            'id', 'order_id', 'product_name', 'price', 'quantity', 'line_total',
            'vendor_earning', 'shipping_status', 'customer_name', 'shipping_city',
            'ordered_at',
        )
        read_only_fields = tuple(f for f in fields if f != 'shipping_status')
