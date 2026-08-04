"""Role-based DRF permission classes used across the marketplace."""
from rest_framework.permissions import BasePermission

from .models import User


class IsCustomer(BasePermission):
    message = 'Customer account required.'

    def has_permission(self, request, view):
        return bool(
            request.user
            and request.user.is_authenticated
            and request.user.role == User.Role.CUSTOMER
        )


class IsVendor(BasePermission):
    message = 'Vendor account required.'

    def has_permission(self, request, view):
        return bool(
            request.user
            and request.user.is_authenticated
            and request.user.role == User.Role.VENDOR
        )


class IsApprovedVendor(BasePermission):
    """Vendor whose profile has been approved by an admin."""

    message = 'Approved vendor account required.'

    def has_permission(self, request, view):
        user = request.user
        if not (user and user.is_authenticated and user.role == User.Role.VENDOR):
            return False
        profile = getattr(user, 'vendor_profile', None)
        return bool(profile and profile.is_approved)


class IsAdmin(BasePermission):
    message = 'Admin account required.'

    def has_permission(self, request, view):
        return bool(
            request.user
            and request.user.is_authenticated
            and request.user.role == User.Role.ADMIN
        )
