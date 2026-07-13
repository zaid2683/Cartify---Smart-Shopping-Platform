"""Sales prediction and analytics ML pipeline."""

from datetime import timedelta

import numpy as np
import pandas as pd
from django.db.models import Count, Sum
from django.db.models.functions import TruncDate
from django.utils import timezone
from sklearn.linear_model import LinearRegression

from apps.orders.models import Order, OrderItem
from apps.products.models import Product


def get_sales_dataframe(days=90):
    """Build sales DataFrame from order data."""
    start_date = timezone.now() - timedelta(days=days)
    daily_sales = (
        Order.objects.filter(created_at__gte=start_date, status__in=['confirmed', 'delivered', 'shipped'])
        .annotate(date=TruncDate('created_at'))
        .values('date')
        .annotate(revenue=Sum('total_amount'), orders=Count('id'))
        .order_by('date')
    )

    if not daily_sales:
        return pd.DataFrame(columns=['date', 'revenue', 'orders', 'day_num'])

    df = pd.DataFrame(list(daily_sales))
    df['date'] = pd.to_datetime(df['date'])
    df['day_num'] = (df['date'] - df['date'].min()).dt.days
    return df


def predict_future_sales(days_ahead=30):
    """
    Predict future sales using linear regression on historical data.
    Returns forecast and trend analysis.
    """
    df = get_sales_dataframe()

    if len(df) < 7:
        return {
            'forecast': [],
            'trend': 'insufficient_data',
            'message': 'Need at least 7 days of sales data for predictions.',
        }

    X = df[['day_num']].values
    y_revenue = df['revenue'].astype(float).values
    y_orders = df['orders'].values

    model_revenue = LinearRegression()
    model_orders = LinearRegression()
    model_revenue.fit(X, y_revenue)
    model_orders.fit(X, y_orders)

    last_day = df['day_num'].max()
    future_days = np.array([[last_day + i] for i in range(1, days_ahead + 1)])
    future_dates = [df['date'].max() + timedelta(days=i) for i in range(1, days_ahead + 1)]

    revenue_pred = model_revenue.predict(future_days)
    orders_pred = model_orders.predict(future_days)

    forecast = [
        {
            'date': d.strftime('%Y-%m-%d'),
            'predicted_revenue': round(max(0, float(r)), 2),
            'predicted_orders': round(max(0, float(o)), 1),
        }
        for d, r, o in zip(future_dates, revenue_pred, orders_pred)
    ]

    slope = model_revenue.coef_[0]
    trend = 'growing' if slope > 0 else 'declining' if slope < 0 else 'stable'

    return {
        'forecast': forecast,
        'trend': trend,
        'total_predicted_revenue': round(sum(f['predicted_revenue'] for f in forecast), 2),
        'model_score': round(model_revenue.score(X, y_revenue), 3),
    }


def get_trending_products(limit=10):
    """Identify trending products by recent order volume."""
    start_date = timezone.now() - timedelta(days=30)
    trending = (
        OrderItem.objects.filter(order__created_at__gte=start_date)
        .values('product_id', 'product__name')
        .annotate(total_sold=Sum('quantity'), revenue=Sum('total_price'))
        .order_by('-total_sold')[:limit]
    )
    return list(trending)


def get_inventory_requirements():
    """Predict inventory needs based on sales velocity."""
    start_date = timezone.now() - timedelta(days=30)
    velocity = (
        OrderItem.objects.filter(order__created_at__gte=start_date)
        .values('product_id', 'product__name', 'product__stock')
        .annotate(sold=Sum('quantity'))
    )

    requirements = []
    for item in velocity:
        daily_rate = item['sold'] / 30
        days_remaining = item['product__stock'] / daily_rate if daily_rate > 0 else 999
        if days_remaining < 14:
            requirements.append({
                'product_id': item['product_id'],
                'product_name': item['product__name'],
                'current_stock': item['product__stock'],
                'daily_sales_rate': round(daily_rate, 2),
                'days_until_stockout': round(days_remaining, 1),
                'recommended_restock': max(0, int(daily_rate * 30) - item['product__stock']),
            })

    return sorted(requirements, key=lambda x: x['days_until_stockout'])
