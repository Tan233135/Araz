"""Root URL configuration for the Araz marketplace API."""
from django.conf import settings
from django.contrib import admin
from django.urls import include, path, re_path
from django.views.static import serve

from accounts.urls import admin_urlpatterns as accounts_admin_urls

urlpatterns = [
    path('admin/', admin.site.urls),
    path('api/auth/', include('accounts.urls')),
    path('api/', include(accounts_admin_urls)),   # /api/admin/users/...
    path('api/', include('vendors.urls')),        # /api/vendor/profile/, /api/admin/vendors/...
    path('api/', include('catalog.urls')),        # /api/catalog/..., /api/vendor/products/
    path('api/', include('reviews.urls')),        # /api/reviews/
    path('api/', include('orders.urls')),         # /api/cart/, /api/checkout/, /api/orders/...
    path('api/payments/', include('payments.urls')),  # initiate + gateway callbacks
]

# Serve user-uploaded media. WhiteNoise only handles static files, so Django
# serves MEDIA itself in both dev and production. On Railway, mount a
# persistent volume at MEDIA_ROOT or these files are lost on every redeploy.
urlpatterns += [
    re_path(r'^media/(?P<path>.*)$', serve, {'document_root': settings.MEDIA_ROOT}),
]
