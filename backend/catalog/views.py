from django.db.models import Count, Q
from rest_framework import permissions, viewsets

from accounts.permissions import IsApprovedVendor

from .filters import ProductFilter
from .models import Category, Product
from .serializers import (
    CategorySerializer,
    ProductDetailSerializer,
    ProductListSerializer,
    VendorProductSerializer,
)

# Products publicly visible: active, vendor approved, vendor not banned.
PUBLIC_PRODUCTS = (
    Q(is_active=True)
    & Q(vendor__verification_status='approved')
    & Q(vendor__user__is_banned=False)
)

# Same predicate, but traversed from Category via the `products` relation,
# for use inside Count(..., filter=...).
PUBLIC_PRODUCTS_FROM_CATEGORY = (
    Q(products__is_active=True)
    & Q(products__vendor__verification_status='approved')
    & Q(products__vendor__user__is_banned=False)
)


class CategoryViewSet(viewsets.ReadOnlyModelViewSet):
    """GET /api/catalog/categories/ — public category list with counts."""

    permission_classes = [permissions.AllowAny]
    serializer_class = CategorySerializer
    pagination_class = None

    def get_queryset(self):
        return Category.objects.annotate(
            product_count=Count('products', filter=PUBLIC_PRODUCTS_FROM_CATEGORY)
        )


class ProductViewSet(viewsets.ReadOnlyModelViewSet):
    """Public catalog: GET /api/catalog/products/ (search + filter) and
    /api/catalog/products/{slug}/ detail."""

    permission_classes = [permissions.AllowAny]
    filterset_class = ProductFilter
    search_fields = ('name', 'description', 'vendor__business_name')
    ordering_fields = ('price', 'created_at')
    lookup_field = 'slug'

    def get_queryset(self):
        return (
            Product.objects.filter(PUBLIC_PRODUCTS)
            .select_related('vendor', 'vendor__user', 'category')
        )

    def get_serializer_class(self):
        return ProductDetailSerializer if self.action == 'retrieve' else ProductListSerializer


class VendorProductViewSet(viewsets.ModelViewSet):
    """Vendor-owned product CRUD: /api/vendor/products/. Approved vendors only."""

    permission_classes = [IsApprovedVendor]
    serializer_class = VendorProductSerializer

    def get_queryset(self):
        return (
            Product.objects.filter(vendor=self.request.user.vendor_profile)
            .select_related('category')
        )

    def perform_create(self, serializer):
        serializer.save(vendor=self.request.user.vendor_profile)
