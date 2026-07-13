from django.db.models import Avg
from rest_framework import generics, permissions, status
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.ai_features.sentiment import analyze_sentiment
from apps.products.models import Product

from .models import Review
from .serializers import ReviewCreateSerializer, ReviewSerializer


class ProductReviewListCreateView(generics.ListCreateAPIView):
    """GET/POST /api/reviews/product/<product_id>/"""

    def get_serializer_class(self):
        if self.request.method == 'POST':
            return ReviewCreateSerializer
        return ReviewSerializer

    def get_permissions(self):
        if self.request.method == 'POST':
            return [permissions.IsAuthenticated()]
        return [permissions.AllowAny()]

    def get_queryset(self):
        return Review.objects.filter(
            product_id=self.kwargs['product_id'],
        ).select_related('user')

    def perform_create(self, serializer):
        review = serializer.save()
        sentiment, score = analyze_sentiment(review.comment)
        review.sentiment = sentiment
        review.sentiment_score = score
        review.save(update_fields=['sentiment', 'sentiment_score'])
        self._update_product_rating(review.product)

    def _update_product_rating(self, product):
        stats = Review.objects.filter(product=product).aggregate(avg=Avg('rating'))
        product.rating = stats['avg'] or 0
        product.review_count = Review.objects.filter(product=product).count()
        product.save(update_fields=['rating', 'review_count'])


class ReviewInsightsView(APIView):
    """GET /api/reviews/product/<product_id>/insights/"""

    def get(self, request, product_id):
        reviews = Review.objects.filter(product_id=product_id)
        total = reviews.count()
        if total == 0:
            return Response({'message': 'No reviews yet.'})

        sentiments = {
            'positive': reviews.filter(sentiment='positive').count(),
            'negative': reviews.filter(sentiment='negative').count(),
            'neutral': reviews.filter(sentiment='neutral').count(),
        }
        avg_score = reviews.exclude(sentiment_score__isnull=True).aggregate(
            avg=Avg('sentiment_score'),
        )['avg']

        return Response({
            'total_reviews': total,
            'average_rating': reviews.aggregate(avg=Avg('rating'))['avg'],
            'sentiment_distribution': sentiments,
            'average_sentiment_score': avg_score,
            'insights': self._generate_insights(sentiments, total),
        })

    def _generate_insights(self, sentiments, total):
        insights = []
        pos_pct = (sentiments['positive'] / total) * 100
        neg_pct = (sentiments['negative'] / total) * 100
        if pos_pct > 70:
            insights.append('Customers overwhelmingly love this product.')
        if neg_pct > 30:
            insights.append('Significant negative feedback detected - review quality issues.')
        if sentiments['neutral'] > total * 0.4:
            insights.append('Many neutral reviews - product may meet expectations without delighting.')
        return insights
