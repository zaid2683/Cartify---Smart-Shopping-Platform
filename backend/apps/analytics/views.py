from datetime import timedelta

from django.db.models import Count, Sum
from django.db.models.functions import TruncDate, TruncMonth
from django.utils import timezone
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.orders.models import Order, OrderItem
from apps.products.models import Category, Product
from apps.users.permissions import IsAdmin, IsSeller


class DashboardAnalyticsView(APIView):
    """GET /api/analytics/dashboard/ - Revenue, orders, trends."""

    def get(self, request):
        user = request.user
        days = int(request.query_params.get('days', 30))
        start_date = timezone.now() - timedelta(days=days)

        orders_qs = Order.objects.filter(created_at__gte=start_date)
        if user.is_seller and not user.is_admin_user:
            orders_qs = orders_qs.filter(items__seller=user).distinct()

        # Revenue over time
        revenue_trend = list(
            orders_qs.filter(status__in=['confirmed', 'shipped', 'delivered'])
            .annotate(date=TruncDate('created_at'))
            .values('date')
            .annotate(revenue=Sum('total_amount'), orders=Count('id'))
            .order_by('date')
        )
        for item in revenue_trend:
            item['date'] = item['date'].isoformat() if item['date'] else None
            item['revenue'] = float(item['revenue'] or 0)

        # Top products
        items_qs = OrderItem.objects.filter(order__created_at__gte=start_date)
        if user.is_seller and not user.is_admin_user:
            items_qs = items_qs.filter(seller=user)

        top_products = list(
            items_qs.values('product__name')
            .annotate(total_sold=Sum('quantity'), revenue=Sum('total_price'))
            .order_by('-revenue')[:10]
        )

        # Top categories
        top_categories = list(
            items_qs.values('product__category__name')
            .annotate(revenue=Sum('total_price'), count=Count('id'))
            .order_by('-revenue')[:10]
        )

        # Summary stats
        total_revenue = orders_qs.filter(
            status__in=['confirmed', 'shipped', 'delivered'],
        ).aggregate(total=Sum('total_amount'))['total'] or 0

        return Response({
            'summary': {
                'total_revenue': float(total_revenue),
                'total_orders': orders_qs.count(),
                'pending_orders': orders_qs.filter(status='pending').count(),
                'delivered_orders': orders_qs.filter(status='delivered').count(),
            },
            'revenue_trend': revenue_trend,
            'top_products': top_products,
            'top_categories': top_categories,
        })


class AdminReportsView(APIView):
    """GET /api/analytics/reports/ - Admin reports."""
    permission_classes = [IsAdmin]

    def get(self, request):
        monthly = list(
            Order.objects.annotate(month=TruncMonth('created_at'))
            .values('month')
            .annotate(revenue=Sum('total_amount'), orders=Count('id'))
            .order_by('month')[:12]
        )
        for m in monthly:
            m['month'] = m['month'].strftime('%Y-%m') if m['month'] else None
            m['revenue'] = float(m['revenue'] or 0)

        return Response({
            'monthly_revenue': monthly,
            'total_users': __import__('django.contrib.auth', fromlist=['get_user_model']).get_user_model().objects.count(),
            'total_products': Product.objects.count(),
            'total_categories': Category.objects.count(),
        })
