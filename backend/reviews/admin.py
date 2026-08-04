from django.contrib import admin

from .models import Review


@admin.register(Review)
class ReviewAdmin(admin.ModelAdmin):
    list_display = ('id', 'rating', 'customer', 'product', 'vendor', 'created_at')
    list_filter = ('rating', 'created_at')
    search_fields = ('customer__email', 'product__name', 'vendor__business_name', 'comment')
    autocomplete_fields = ('customer', 'product', 'vendor')
