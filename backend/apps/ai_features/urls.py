from django.urls import path

from .views import (
    AIInsightsDashboardView,
    AISearchView,
    BoughtTogetherView,
    ChatbotView,
    RecommendationView,
    SalesPredictionView,
    SimilarProductsView,
)

urlpatterns = [
    path('recommendations/', RecommendationView.as_view(), name='recommendations'),
    path('similar/<int:product_id>/', SimilarProductsView.as_view(), name='similar'),
    path('bought-together/<int:product_id>/', BoughtTogetherView.as_view(), name='bought_together'),
    path('search/', AISearchView.as_view(), name='ai_search'),
    path('chatbot/', ChatbotView.as_view(), name='chatbot'),
    path('sales-prediction/', SalesPredictionView.as_view(), name='sales_prediction'),
    path('insights/', AIInsightsDashboardView.as_view(), name='ai_insights'),
]
