from rest_framework import serializers

from catalog.models import Product
from vendors.models import VendorProfile

from .models import Review
from .services import has_purchased_from_vendor, has_purchased_product


class ReviewSerializer(serializers.ModelSerializer):
    """Read representation of a review, with the reviewer's display name."""

    customer_name = serializers.SerializerMethodField()

    class Meta:
        model = Review
        fields = (
            'id', 'rating', 'comment', 'customer_name',
            'product', 'vendor', 'created_at',
        )
        read_only_fields = fields

    def get_customer_name(self, obj):
        c = obj.customer
        return f'{c.first_name} {c.last_name}'.strip() or c.email.split('@')[0]


class ReviewCreateSerializer(serializers.ModelSerializer):
    """Write path: a customer reviews exactly one of a product or a vendor,
    and only after they have purchased it."""

    product = serializers.PrimaryKeyRelatedField(
        queryset=Product.objects.all(), required=False, allow_null=True,
    )
    vendor = serializers.PrimaryKeyRelatedField(
        queryset=VendorProfile.objects.all(), required=False, allow_null=True,
    )

    class Meta:
        model = Review
        fields = ('id', 'rating', 'comment', 'product', 'vendor', 'created_at')
        read_only_fields = ('id', 'created_at')

    def validate_rating(self, value):
        if not 1 <= value <= 5:
            raise serializers.ValidationError('Rating must be between 1 and 5.')
        return value

    def validate(self, attrs):
        product = attrs.get('product')
        vendor = attrs.get('vendor')
        if bool(product) == bool(vendor):
            raise serializers.ValidationError(
                'Provide exactly one of product or vendor to review.'
            )

        customer = self.context['request'].user

        if product is not None:
            if Review.objects.filter(customer=customer, product=product).exists():
                raise serializers.ValidationError(
                    'You have already reviewed this product.'
                )
            if not has_purchased_product(customer, product):
                raise serializers.ValidationError(
                    'You can only review a product you have purchased.'
                )
        else:
            if Review.objects.filter(customer=customer, vendor=vendor).exists():
                raise serializers.ValidationError(
                    'You have already reviewed this seller.'
                )
            if not has_purchased_from_vendor(customer, vendor):
                raise serializers.ValidationError(
                    'You can only review a seller you have purchased from.'
                )
        return attrs

    def create(self, validated_data):
        validated_data['customer'] = self.context['request'].user
        return super().create(validated_data)
