from rest_framework import mixins, permissions, viewsets

from accounts.permissions import IsCustomer

from .models import Review
from .serializers import ReviewCreateSerializer, ReviewSerializer


class ReviewViewSet(mixins.ListModelMixin,
                    mixins.CreateModelMixin,
                    viewsets.GenericViewSet):
    """/api/reviews/

    GET  ?product=<id> or ?vendor=<id> — public list of reviews for that target.
    POST — a signed-in customer leaves a review (purchase-gated in the serializer).
    """

    filterset_fields = ['product', 'vendor']
    pagination_class = None

    def get_queryset(self):
        qs = Review.objects.select_related('customer').all()
        # A bare list of every review isn't useful; require a target filter.
        if not (self.request.query_params.get('product')
                or self.request.query_params.get('vendor')):
            return qs.none()
        return qs

    def get_serializer_class(self):
        return ReviewCreateSerializer if self.action == 'create' else ReviewSerializer

    def get_permissions(self):
        if self.action == 'create':
            return [IsCustomer()]
        return [permissions.AllowAny()]
