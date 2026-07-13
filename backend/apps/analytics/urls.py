from django.urls import path

from .views import AdminReportsView, DashboardAnalyticsView

urlpatterns = [
    path('dashboard/', DashboardAnalyticsView.as_view(), name='analytics_dashboard'),
    path('reports/', AdminReportsView.as_view(), name='admin_reports'),
]
