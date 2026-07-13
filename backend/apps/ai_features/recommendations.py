"""Smart product recommendation engine."""

from collections import Counter, defaultdict

from django.db.models import Count

from apps.orders.models import OrderItem
from apps.products.models import Product
from apps.products.serializers import ProductListSerializer
from apps.users.models import BrowsingHistory

from .models import AIRecommendation


def get_browsing_recommendations(user, limit=10, request=None):
    """Recommend based on recently viewed products."""
    viewed_ids = list(
        BrowsingHistory.objects.filter(user=user)
        .order_by('-viewed_at')
        .values_list('product_id', flat=True)[:20]
    )
    if not viewed_ids:
        return []

    viewed_categories = Product.objects.filter(id__in=viewed_ids).values_list('category_id', flat=True)
    category_counts = Counter(viewed_categories)

    recommendations = Product.objects.filter(
        category_id__in=category_counts.keys(),
        is_active=True,
    ).exclude(id__in=viewed_ids).order_by('-rating')[:limit]

    return ProductListSerializer(recommendations, many=True, context={'request': request}).data


def get_purchase_recommendations(user, limit=10, request=None):
    """Recommend based on purchase history."""
    purchased_ids = OrderItem.objects.filter(
        order__user=user,
    ).values_list('product_id', flat=True)

    if not purchased_ids:
        return get_browsing_recommendations(user, limit, request)

    categories = Product.objects.filter(id__in=purchased_ids).values_list('category_id', flat=True)
    recommendations = Product.objects.filter(
        category_id__in=categories,
        is_active=True,
    ).exclude(id__in=purchased_ids).order_by('-rating')[:limit]

    return ProductListSerializer(recommendations, many=True, context={'request': request}).data


def get_similar_products(product_id, limit=8, request=None):
    """Recommend similar products in same category with comparable price."""
    from .search import find_similar_products
    return find_similar_products(product_id, limit, request)


def get_frequently_bought_together(product_id, limit=6, request=None):
    """Products frequently purchased in same orders."""
    order_ids = OrderItem.objects.filter(product_id=product_id).values_list('order_id', flat=True)
    if not order_ids:
        return []

    co_products = (
        OrderItem.objects.filter(order_id__in=order_ids)
        .exclude(product_id=product_id)
        .values('product_id')
        .annotate(count=Count('product_id'))
        .order_by('-count')[:limit]
    )

    product_ids = [p['product_id'] for p in co_products]
    products = Product.objects.filter(id__in=product_ids, is_active=True)
    return ProductListSerializer(products, many=True, context={'request': request}).data


def get_personalized_recommendations(user, limit=12, request=None):
    """Combined recommendation engine."""
    results = []
    seen_ids = set()

    for rec_fn, rec_type in [
        (get_purchase_recommendations, 'purchase'),
        (get_browsing_recommendations, 'browsing'),
    ]:
        for product in rec_fn(user, limit=limit, request=request):
            if product['id'] not in seen_ids:
                seen_ids.add(product['id'])
                results.append({**product, 'recommendation_type': rec_type})
                AIRecommendation.objects.update_or_create(
                    user=user,
                    product_id=product['id'],
                    recommendation_type=rec_type,
                    defaults={'score': product.get('rating', 0)},
                )

    # Fill with trending if needed
    if len(results) < limit:
        trending = Product.objects.filter(is_active=True).order_by('-rating', '-review_count')[:limit]
        for p in ProductListSerializer(trending, many=True, context={'request': request}).data:
            if p['id'] not in seen_ids:
                results.append({**p, 'recommendation_type': 'trending'})
                seen_ids.add(p['id'])

    return results[:limit]
