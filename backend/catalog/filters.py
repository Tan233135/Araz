import django_filters as df

from .models import Product


class ProductFilter(df.FilterSet):
    category = df.CharFilter(field_name='category__slug', lookup_expr='iexact')
    min_price = df.NumberFilter(field_name='price', lookup_expr='gte')
    max_price = df.NumberFilter(field_name='price', lookup_expr='lte')
    vendor = df.NumberFilter(field_name='vendor_id')
    in_stock = df.BooleanFilter(method='filter_in_stock')

    class Meta:
        model = Product
        fields = ['category', 'min_price', 'max_price', 'vendor']

    def filter_in_stock(self, queryset, name, value):
        return queryset.filter(stock__gt=0) if value else queryset
