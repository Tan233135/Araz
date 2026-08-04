from django.contrib import admin

from .models import Cart, CartItem, Order, OrderItem, PlatformSetting


@admin.register(PlatformSetting)
class PlatformSettingAdmin(admin.ModelAdmin):
    list_display = ('id', 'commission_percentage', 'updated_at')


class OrderItemInline(admin.TabularInline):
    model = OrderItem
    extra = 0
    readonly_fields = ('product_name', 'vendor', 'price', 'quantity',
                       'commission_amount', 'vendor_earning')


@admin.register(Order)
class OrderAdmin(admin.ModelAdmin):
    list_display = ('id', 'customer', 'total', 'payment_status', 'status',
                    'is_flagged', 'created_at')
    list_filter = ('payment_status', 'status', 'is_flagged')
    search_fields = ('id', 'customer__email', 'shipping_name')
    inlines = [OrderItemInline]


class CartItemInline(admin.TabularInline):
    model = CartItem
    extra = 0


@admin.register(Cart)
class CartAdmin(admin.ModelAdmin):
    list_display = ('id', 'user', 'updated_at')
    inlines = [CartItemInline]
