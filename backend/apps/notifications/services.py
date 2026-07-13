from django.conf import settings
from django.core.mail import send_mail
from django.template.loader import render_to_string

from .models import Notification


def create_notification(user, notification_type, title, message, metadata=None, send_email=True):
    """Create in-app notification and optionally send email."""
    notification = Notification.objects.create(
        user=user,
        notification_type=notification_type,
        title=title,
        message=message,
        metadata=metadata or {},
    )

    if send_email:
        send_mail(
            title,
            message,
            settings.DEFAULT_FROM_EMAIL,
            [user.email],
            fail_silently=True,
        )

    return notification


def notify_order_update(order):
    """Send order status update notification."""
    create_notification(
        user=order.user,
        notification_type='order',
        title=f'Order {order.order_number} Updated',
        message=f'Your order status has been updated to: {order.status.title()}',
        metadata={'order_number': order.order_number, 'status': order.status},
    )


def notify_payment_update(payment):
    """Send payment status notification."""
    create_notification(
        user=payment.user,
        notification_type='payment',
        title='Payment Update',
        message=f'Payment of ₹{payment.amount} via {payment.gateway} is {payment.status}.',
        metadata={'payment_id': payment.id, 'status': payment.status},
    )
