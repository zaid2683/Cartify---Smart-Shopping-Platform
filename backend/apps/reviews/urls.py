from django.urls import path

from .views import ProductReviewListCreateView, ReviewInsightsView

urlpatterns = [
    path('product/<int:product_id>/', ProductReviewListCreateView.as_view(), name='product_reviews'),
    path('product/<int:product_id>/insights/', ReviewInsightsView.as_view(), name='review_insights'),
]
