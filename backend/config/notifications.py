"""Thin wrapper around Django email so notification sites read cleanly.

Uses the console email backend in development (see EMAIL_BACKEND in .env);
failures never bubble up into the request path.
"""
import logging

from django.conf import settings
from django.core.mail import send_mail

logger = logging.getLogger(__name__)


def notify(to_email, subject, message):
    if not to_email:
        return
    try:
        send_mail(
            subject=subject,
            message=message,
            from_email=settings.DEFAULT_FROM_EMAIL,
            recipient_list=[to_email],
            fail_silently=True,
        )
    except Exception:  # pragma: no cover - notifications are best-effort
        logger.exception('Failed to send notification email to %s', to_email)
