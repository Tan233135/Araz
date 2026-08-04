from django.contrib.auth.password_validation import validate_password
from django.db import transaction
from rest_framework import serializers
from rest_framework_simplejwt.serializers import TokenObtainPairSerializer

from vendors.models import VendorProfile

from .models import User


class UserSerializer(serializers.ModelSerializer):
    """Public representation of the logged-in user (the /me payload)."""

    vendor_status = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = (
            'id', 'email', 'first_name', 'last_name', 'phone',
            'role', 'is_banned', 'vendor_status',
        )
        read_only_fields = fields

    def get_vendor_status(self, obj):
        profile = getattr(obj, 'vendor_profile', None)
        return profile.verification_status if profile else None


class RegisterSerializer(serializers.ModelSerializer):
    """Customer or vendor signup. Vendors also supply a business name and
    get a pending VendorProfile."""

    password = serializers.CharField(write_only=True, validators=[validate_password])
    role = serializers.ChoiceField(
        choices=[User.Role.CUSTOMER, User.Role.VENDOR],
        default=User.Role.CUSTOMER,
    )
    business_name = serializers.CharField(required=False, allow_blank=True, write_only=True)

    class Meta:
        model = User
        fields = ('id', 'email', 'password', 'first_name', 'last_name',
                  'phone', 'role', 'business_name')

    def validate(self, attrs):
        if attrs.get('role') == User.Role.VENDOR and not attrs.get('business_name'):
            raise serializers.ValidationError(
                {'business_name': 'Business name is required to register as a vendor.'}
            )
        return attrs

    @transaction.atomic
    def create(self, validated_data):
        business_name = validated_data.pop('business_name', '')
        password = validated_data.pop('password')
        user = User(**validated_data)
        user.set_password(password)
        user.save()
        if user.role == User.Role.VENDOR:
            VendorProfile.objects.create(user=user, business_name=business_name)
        return user


class AdminUserSerializer(serializers.ModelSerializer):
    """Admin view of any account for the moderation table."""

    full_name = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = (
            'id', 'email', 'full_name', 'role', 'phone',
            'is_banned', 'ban_reason', 'date_joined',
        )
        read_only_fields = fields

    def get_full_name(self, obj):
        return f'{obj.first_name} {obj.last_name}'.strip() or obj.email


class BannedAwareTokenSerializer(TokenObtainPairSerializer):
    """JWT login that blocks banned accounts and returns the user profile
    alongside the tokens."""

    @classmethod
    def get_token(cls, user):
        token = super().get_token(user)
        token['role'] = user.role
        return token

    def validate(self, attrs):
        data = super().validate(attrs)  # raises if credentials are wrong
        if self.user.is_banned:
            raise serializers.ValidationError(
                {'detail': 'This account has been suspended.',
                 'reason': self.user.ban_reason or 'Contact support.'}
            )
        data['user'] = UserSerializer(self.user).data
        return data
