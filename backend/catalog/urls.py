from rest_framework.routers import DefaultRouter

from .views import CategoryViewSet, ProductViewSet, VendorProductViewSet

router = DefaultRouter()
router.register('catalog/categories', CategoryViewSet, basename='category')
router.register('catalog/products', ProductViewSet, basename='product')
router.register('vendor/products', VendorProductViewSet, basename='vendor-product')

urlpatterns = router.urls
