from django.urls import path

from .views import (
    CategoryDetailView,
    CategoryListCreateView,
    CouponListView,
    CouponValidateView,
    ProductDetailView,
    ProductImageUploadView,
    ProductListCreateView,
    WishlistListCreateView,
    WishlistRemoveView,
)

urlpatterns = [
    path('categories/', CategoryListCreateView.as_view(), name='category_list'),
    path('categories/<slug:slug>/', CategoryDetailView.as_view(), name='category_detail'),
    path('', ProductListCreateView.as_view(), name='product_list'),
    path('wishlist/', WishlistListCreateView.as_view(), name='wishlist'),
    path('wishlist/<int:product_id>/', WishlistRemoveView.as_view(), name='wishlist_remove'),
    path('coupons/', CouponListView.as_view(), name='coupon_list'),
    path('coupons/validate/', CouponValidateView.as_view(), name='coupon_validate'),
    path('<slug:slug>/images/', ProductImageUploadView.as_view(), name='product_image_upload'),
    path('<slug:slug>/', ProductDetailView.as_view(), name='product_detail'),
]
