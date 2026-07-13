from rest_framework import permissions, status
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.users.permissions import IsAdmin, IsSeller

from .chatbot import process_chat_message
from .recommendations import (
    get_frequently_bought_together,
    get_personalized_recommendations,
    get_similar_products,
)
from .sales_prediction import (
    get_inventory_requirements,
    get_trending_products,
    predict_future_sales,
)
from .search import find_similar_products, search_products


class RecommendationView(APIView):
    """GET /api/ai/recommendations/ - Personalized product recommendations."""
    permission_classes = [permissions.AllowAny]

    def get(self, request):
        if not request.user.is_authenticated:
            from apps.products.models import Product
            from apps.products.serializers import ProductListSerializer
            trending = Product.objects.filter(is_active=True).order_by('-rating')[:12]
            return Response(ProductListSerializer(trending, many=True, context={'request': request}).data)
        return Response(get_personalized_recommendations(request.user, request=request))


class SimilarProductsView(APIView):
    """GET /api/ai/similar/<product_id>/"""

    permission_classes = [permissions.AllowAny]

    def get(self, request, product_id):
        return Response(get_similar_products(product_id, request=request))


class BoughtTogetherView(APIView):
    """GET /api/ai/bought-together/<product_id>/"""

    permission_classes = [permissions.AllowAny]

    def get(self, request, product_id):
        return Response(get_frequently_bought_together(product_id, request=request))


class AISearchView(APIView):
    """GET /api/ai/search/?q=affordable gaming laptops under 50000"""

    permission_classes = [permissions.AllowAny]

    def get(self, request):
        query = request.query_params.get('q', '')
        if not query:
            return Response({'error': 'Query parameter q is required.'}, status=status.HTTP_400_BAD_REQUEST)
        return Response({
            'query': query,
            'count': len(search_products(query, request=request)),
            'results': search_products(query, request=request),
        })


class ChatbotView(APIView):
    """POST /api/ai/chatbot/ - AI shopping assistant."""
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        message = request.data.get('message', '')
        if not message:
            return Response({'error': 'Message is required.'}, status=status.HTTP_400_BAD_REQUEST)
        user = request.user if request.user.is_authenticated else None
        return Response(process_chat_message(message, user, request))


class SalesPredictionView(APIView):
    """GET /api/ai/sales-prediction/ - Admin/Seller analytics."""

    def get(self, request):
        if not (request.user.is_admin_user or request.user.is_seller):
            return Response({'error': 'Permission denied.'}, status=status.HTTP_403_FORBIDDEN)
        return Response({
            'sales_forecast': predict_future_sales(),
            'trending_products': get_trending_products(),
            'inventory_requirements': get_inventory_requirements(),
        })


class AIInsightsDashboardView(APIView):
    """GET /api/ai/insights/ - Admin AI insights dashboard."""

    permission_classes = [IsAdmin]

    def get(self, request):
        return Response({
            'sales_prediction': predict_future_sales(),
            'trending_products': get_trending_products(),
            'inventory_alerts': get_inventory_requirements(),
        })
