from rest_framework import serializers

from .models import PayoutRequest, VendorProfile


class VendorProfileSerializer(serializers.ModelSerializer):
    """Vendor's own editable storefront settings."""

    email = serializers.EmailField(source='user.email', read_only=True)
    product_count = serializers.IntegerField(read_only=True, required=False)

    class Meta:
        model = VendorProfile
        fields = (
            'id', 'email', 'business_name', 'description', 'verification_status',
            'shipping_rate', 'return_policy', 'badge_level', 'avg_rating',
            'rating_count', 'product_count', 'created_at',
        )
        read_only_fields = (
            'verification_status', 'badge_level', 'avg_rating', 'rating_count',
            'created_at',
        )


class PublicVendorSerializer(serializers.ModelSerializer):
    """Public storefront header — vendor info, badge and rating.

    The product grid and review list are fetched separately (via
    /api/catalog/products/?vendor=<id> and /api/reviews/?vendor=<id>)."""

    product_count = serializers.IntegerField(read_only=True, required=False)

    class Meta:
        model = VendorProfile
        fields = (
            'id', 'business_name', 'description', 'badge_level',
            'avg_rating', 'rating_count', 'return_policy', 'shipping_rate',
            'product_count', 'created_at',
        )


class AdminVendorSerializer(serializers.ModelSerializer):
    """Admin view of a vendor application / account."""

    email = serializers.EmailField(source='user.email', read_only=True)
    owner_name = serializers.SerializerMethodField()
    is_banned = serializers.BooleanField(source='user.is_banned', read_only=True)
    user_id = serializers.IntegerField(source='user.id', read_only=True)

    class Meta:
        model = VendorProfile
        fields = (
            'id', 'user_id', 'email', 'owner_name', 'business_name', 'description',
            'verification_status', 'shipping_rate', 'return_policy', 'avg_rating',
            'is_banned', 'created_at',
        )

    def get_owner_name(self, obj):
        return f'{obj.user.first_name} {obj.user.last_name}'.strip() or obj.user.email


class PayoutRequestSerializer(serializers.ModelSerializer):
    """A vendor's own payout requests."""

    class Meta:
        model = PayoutRequest
        fields = ('id', 'amount', 'status', 'requested_at', 'paid_at')
        read_only_fields = fields


class AdminPayoutSerializer(serializers.ModelSerializer):
    """Admin view of every payout request, with vendor context."""

    business_name = serializers.CharField(source='vendor.business_name', read_only=True)
    email = serializers.EmailField(source='vendor.user.email', read_only=True)

    class Meta:
        model = PayoutRequest
        fields = ('id', 'business_name', 'email', 'amount', 'status',
                  'requested_at', 'paid_at')
        read_only_fields = fields
