from rest_framework import serializers

from .models import Category, Product


class CategorySerializer(serializers.ModelSerializer):
    product_count = serializers.IntegerField(read_only=True, required=False)

    class Meta:
        model = Category
        fields = ('id', 'name', 'slug', 'product_count')


class ProductListSerializer(serializers.ModelSerializer):
    """Compact card for public listings and storefronts."""

    vendor_name = serializers.CharField(source='vendor.business_name', read_only=True)
    vendor_id = serializers.IntegerField(source='vendor.id', read_only=True)
    vendor_rating = serializers.DecimalField(
        source='vendor.avg_rating', max_digits=3, decimal_places=2, read_only=True
    )
    category_name = serializers.CharField(source='category.name', read_only=True, default=None)

    class Meta:
        model = Product
        fields = (
            'id', 'name', 'slug', 'price', 'image', 'stock',
            'vendor_id', 'vendor_name', 'vendor_rating', 'category_name',
        )


class ProductDetailSerializer(serializers.ModelSerializer):
    """Full product page payload — includes vendor policy/shipping context."""

    vendor_id = serializers.IntegerField(source='vendor.id', read_only=True)
    vendor_name = serializers.CharField(source='vendor.business_name', read_only=True)
    vendor_rating = serializers.DecimalField(
        source='vendor.avg_rating', max_digits=3, decimal_places=2, read_only=True
    )
    vendor_badge = serializers.CharField(source='vendor.badge_level', read_only=True)
    return_policy = serializers.CharField(source='vendor.return_policy', read_only=True)
    shipping_rate = serializers.DecimalField(
        source='vendor.shipping_rate', max_digits=8, decimal_places=2, read_only=True
    )
    category = CategorySerializer(read_only=True)
    review_avg = serializers.SerializerMethodField()
    review_count = serializers.SerializerMethodField()

    class Meta:
        model = Product
        fields = (
            'id', 'name', 'slug', 'description', 'price', 'stock', 'image',
            'is_active', 'category', 'vendor_id', 'vendor_name', 'vendor_rating',
            'vendor_badge', 'return_policy', 'shipping_rate', 'review_avg',
            'review_count', 'created_at',
        )

    def get_review_avg(self, obj):
        from django.db.models import Avg
        avg = obj.reviews.aggregate(v=Avg('rating'))['v']
        return round(avg, 2) if avg is not None else None

    def get_review_count(self, obj):
        return obj.reviews.count()


class VendorProductSerializer(serializers.ModelSerializer):
    """Vendor-facing CRUD. Vendor is taken from the request, never the body."""

    category_name = serializers.CharField(source='category.name', read_only=True, default=None)

    class Meta:
        model = Product
        fields = (
            'id', 'name', 'slug', 'description', 'price', 'stock', 'image',
            'is_active', 'category', 'category_name', 'created_at', 'updated_at',
        )
        read_only_fields = ('slug', 'created_at', 'updated_at')
