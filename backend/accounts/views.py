from rest_framework import generics, permissions, viewsets
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework_simplejwt.views import TokenObtainPairView

from .models import User
from .permissions import IsAdmin
from .serializers import (
    AdminUserSerializer,
    BannedAwareTokenSerializer,
    RegisterSerializer,
    UserSerializer,
)


class RegisterView(generics.CreateAPIView):
    """POST /api/auth/register/ — customer or vendor signup (open)."""

    serializer_class = RegisterSerializer
    permission_classes = [permissions.AllowAny]


class LoginView(TokenObtainPairView):
    """POST /api/auth/login/ — email + password -> JWT pair. Rejects banned users."""

    serializer_class = BannedAwareTokenSerializer


class MeView(generics.RetrieveUpdateAPIView):
    """GET/PATCH /api/auth/me/ — the logged-in user's own profile."""

    serializer_class = UserSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_object(self):
        return self.request.user


class AdminUserViewSet(viewsets.ReadOnlyModelViewSet):
    """Admin account management: list users + ban/unban.

    Admins cannot ban other admins or themselves.
    """

    permission_classes = [IsAdmin]
    serializer_class = AdminUserSerializer
    filterset_fields = ['role', 'is_banned']
    search_fields = ['email', 'first_name', 'last_name']

    def get_queryset(self):
        return User.objects.all().order_by('-date_joined')

    @action(detail=True, methods=['post'])
    def ban(self, request, pk=None):
        target = self.get_object()
        if target.role == User.Role.ADMIN:
            return Response({'detail': 'Admin accounts cannot be banned.'}, status=400)
        target.is_banned = True
        target.ban_reason = request.data.get('reason', '')
        target.save(update_fields=['is_banned', 'ban_reason'])
        return Response(self.get_serializer(target).data)

    @action(detail=True, methods=['post'])
    def unban(self, request, pk=None):
        target = self.get_object()
        target.is_banned = False
        target.ban_reason = ''
        target.save(update_fields=['is_banned', 'ban_reason'])
        return Response(self.get_serializer(target).data)
