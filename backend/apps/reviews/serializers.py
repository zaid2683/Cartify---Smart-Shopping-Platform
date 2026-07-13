from rest_framework import serializers

from apps.users.serializers import UserSerializer
from .models import Review


class ReviewSerializer(serializers.ModelSerializer):
    user = UserSerializer(read_only=True)

    class Meta:
        model = Review
        fields = (
            'id', 'product', 'user', 'rating', 'title', 'comment',
            'sentiment', 'sentiment_score', 'is_verified_purchase', 'created_at',
        )
        read_only_fields = ('id', 'sentiment', 'sentiment_score', 'created_at')


class ReviewCreateSerializer(serializers.ModelSerializer):
    class Meta:
        model = Review
        fields = ('product', 'rating', 'title', 'comment')

    def create(self, validated_data):
        validated_data['user'] = self.context['request'].user
        from apps.orders.models import OrderItem
        validated_data['is_verified_purchase'] = OrderItem.objects.filter(
            order__user=validated_data['user'],
            product=validated_data['product'],
            order__status='delivered',
        ).exists()
        return super().create(validated_data)
