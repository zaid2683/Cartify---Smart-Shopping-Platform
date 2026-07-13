from django.urls import path

from .views import (
    CheckoutView,
    InvoiceView,
    OrderDetailView,
    OrderListView,
    OrderStatusUpdateView,
)

urlpatterns = [
    path('', OrderListView.as_view(), name='order_list'),
    path('checkout/', CheckoutView.as_view(), name='checkout'),
    path('<str:order_number>/', OrderDetailView.as_view(), name='order_detail'),
    path('<str:order_number>/status/', OrderStatusUpdateView.as_view(), name='order_status'),
    path('<str:order_number>/invoice/', InvoiceView.as_view(), name='invoice'),
]
