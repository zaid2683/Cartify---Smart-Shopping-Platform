"""AI Shopping Assistant Chatbot."""

import re

from apps.orders.models import Order
from apps.products.models import Product

from .recommendations import get_personalized_recommendations
from .search import search_products


FAQS = {
    'return': 'You can return products within 30 days of delivery. Go to Orders > Select Order > Return.',
    'shipping': 'Standard shipping takes 3-5 business days. Free shipping on orders above ₹500.',
    'payment': 'We accept Razorpay (UPI, cards, netbanking) and Stripe (international cards).',
    'track': 'Track your order from Dashboard > Orders. You will receive email updates on status changes.',
    'cancel': 'Orders can be cancelled before they are packed. Go to Orders and click Cancel.',
}


def process_chat_message(message: str, user=None, request=None) -> dict:
    """
    Process chatbot message and return structured response.
    """
    msg = message.lower().strip()
    intent = _detect_intent(msg)
    response = {'intent': intent, 'message': '', 'data': {}}

    if intent == 'greeting':
        response['message'] = 'Hello! I am your AI shopping assistant. How can I help you today?'

    elif intent == 'product_search':
        results = search_products(message, limit=5, request=request)
        response['message'] = f'I found {len(results)} products matching your search.'
        response['data'] = {'products': results}

    elif intent == 'recommendations' and user and user.is_authenticated:
        recs = get_personalized_recommendations(user, limit=6, request=request)
        response['message'] = 'Here are personalized recommendations for you:'
        response['data'] = {'products': recs}

    elif intent == 'order_status' and user and user.is_authenticated:
        order_match = re.search(r'ord-[a-f0-9]{8}', msg, re.I)
        if order_match:
            order_num = order_match.group().upper()
            try:
                order = Order.objects.get(order_number=order_num, user=user)
                response['message'] = f'Order {order.order_number} is currently {order.status}.'
                response['data'] = {'order': {'order_number': order.order_number, 'status': order.status}}
            except Order.DoesNotExist:
                response['message'] = 'Order not found. Please check the order number.'
        else:
            recent = Order.objects.filter(user=user).order_by('-created_at').first()
            if recent:
                response['message'] = f'Your latest order {recent.order_number} is {recent.status}.'
                response['data'] = {'order': {'order_number': recent.order_number, 'status': recent.status}}
            else:
                response['message'] = 'You have no orders yet.'

    elif intent == 'compare':
        product_names = re.findall(r'"([^"]+)"', message)
        if len(product_names) >= 2:
            products = []
            for name in product_names[:3]:
                p = Product.objects.filter(name__icontains=name, is_active=True).first()
                if p:
                    products.append({
                        'name': p.name,
                        'price': str(p.effective_price),
                        'rating': float(p.rating),
                        'stock': p.stock,
                    })
            response['message'] = f'Comparing {len(products)} products.'
            response['data'] = {'comparison': products}
        else:
            response['message'] = 'To compare products, use quotes: compare "Product A" and "Product B"'

    elif intent == 'faq':
        for key, answer in FAQS.items():
            if key in msg:
                response['message'] = answer
                break
        else:
            response['message'] = 'I can help with returns, shipping, payments, tracking, and cancellations.'

    else:
        response['message'] = (
            'I can help you with:\n'
            '- Product search ("affordable gaming laptops")\n'
            '- Recommendations\n'
            '- Order status\n'
            '- Product comparison\n'
            '- FAQs (shipping, returns, payments)'
        )

    return response


def _detect_intent(msg: str) -> str:
    if any(w in msg for w in ['hello', 'hi', 'hey', 'good morning', 'good evening']):
        return 'greeting'
    if any(w in msg for w in ['recommend', 'suggestion', 'suggest', 'best for me']):
        return 'recommendations'
    if any(w in msg for w in ['order', 'track', 'status', 'delivery', 'where is']):
        return 'order_status'
    if 'compare' in msg:
        return 'compare'
    if any(w in msg for w in ['return', 'shipping', 'payment', 'cancel', 'refund', 'how to']):
        return 'faq'
    if any(w in msg for w in ['show', 'find', 'search', 'looking', 'want', 'buy', 'laptop', 'phone', 'affordable']):
        return 'product_search'
    return 'help'
