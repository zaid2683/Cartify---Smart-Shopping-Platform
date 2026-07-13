from django.urls import path

from .views import CartAddView, CartRemoveView, CartUpdateView, CartView

urlpatterns = [
    path('', CartView.as_view(), name='cart'),
    path('add/', CartAddView.as_view(), name='cart_add'),
    path('items/<int:pk>/', CartUpdateView.as_view(), name='cart_update'),
    path('items/<int:pk>/remove/', CartRemoveView.as_view(), name='cart_remove'),
]
