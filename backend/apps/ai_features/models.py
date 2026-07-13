from django.conf import settings
from django.db import models


class AIRecommendation(models.Model):
    class RecommendationType(models.TextChoices):
        BROWSING = 'browsing', 'Browsing History'
        PURCHASE = 'purchase', 'Purchase History'
        SIMILAR = 'similar', 'Similar Products'
        BOUGHT_TOGETHER = 'bought_together', 'Frequently Bought Together'
        TRENDING = 'trending', 'Trending'

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='ai_recommendations',
        null=True,
        blank=True,
    )
    product = models.ForeignKey('products.Product', on_delete=models.CASCADE, related_name='ai_recommendations')
    recommendation_type = models.CharField(max_length=30, choices=RecommendationType.choices)
    score = models.FloatField(default=0.0)
    metadata = models.JSONField(default=dict, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'ai_recommendations'
        ordering = ['-score']
        indexes = [
            models.Index(fields=['user', 'recommendation_type']),
        ]
