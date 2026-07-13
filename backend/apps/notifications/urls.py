from django.urls import path

from .views import MarkAllReadView, MarkNotificationReadView, NotificationListView

urlpatterns = [
    path('', NotificationListView.as_view(), name='notifications'),
    path('<int:pk>/read/', MarkNotificationReadView.as_view(), name='notification_read'),
    path('mark-all-read/', MarkAllReadView.as_view(), name='mark_all_read'),
]
