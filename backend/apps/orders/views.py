from decimal import Decimal

from django.conf import settings
from django.db import transaction
from django.http import FileResponse
from rest_framework import generics, status
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.cart.models import Cart
from apps.products.models import Coupon
from apps.users.models import Address

from .invoice_pdf import generate_invoice_pdf
from .models import Order, OrderItem
from .serializers import CheckoutSerializer, OrderSerializer


def _order_queryset_for_user(user):
    qs = Order.objects.prefetch_related('items__product')
    if user.is_admin_user:
        return qs.all()
    if user.is_seller:
        return qs.filter(items__seller=user).distinct()
    return qs.filter(user=user)


class OrderListView(generics.ListAPIView):
    """GET /api/orders/"""
    serializer_class = OrderSerializer

    def get_queryset(self):
        return _order_queryset_for_user(self.request.user)


class OrderDetailView(generics.RetrieveAPIView):
    """GET /api/orders/<order_number>/"""
    serializer_class = OrderSerializer
    lookup_field = 'order_number'

    def get_queryset(self):
        return _order_queryset_for_user(self.request.user)


class CheckoutView(APIView):
    """POST /api/orders/checkout/"""

    @transaction.atomic
    def post(self, request):
        serializer = CheckoutSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data

        try:
            cart = Cart.objects.prefetch_related('items__product').get(user=request.user)
        except Cart.DoesNotExist:
            return Response({'error': 'Cart is empty.'}, status=status.HTTP_400_BAD_REQUEST)

        if not cart.items.exists():
            return Response({'error': 'Cart is empty.'}, status=status.HTTP_400_BAD_REQUEST)

        try:
            shipping = Address.objects.get(pk=data['shipping_address_id'], user=request.user)
        except Address.DoesNotExist:
            return Response({'error': 'Invalid shipping address.'}, status=status.HTTP_400_BAD_REQUEST)

        billing = shipping
        if data.get('billing_address_id'):
            try:
                billing = Address.objects.get(pk=data['billing_address_id'], user=request.user)
            except Address.DoesNotExist:
                return Response({'error': 'Invalid billing address.'}, status=status.HTTP_400_BAD_REQUEST)

        subtotal = cart.subtotal
        discount = Decimal('0')
        coupon_code = ''

        if data.get('coupon_code'):
            try:
                coupon = Coupon.objects.get(code=data['coupon_code'].upper())
                discount = coupon.calculate_discount(subtotal)
                if discount > 0:
                    coupon_code = coupon.code
                    coupon.used_count += 1
                    coupon.save(update_fields=['used_count'])
            except Coupon.DoesNotExist:
                pass

        tax_rate = Decimal(str(settings.TAX_RATE))
        taxable = subtotal - discount
        tax_amount = taxable * tax_rate
        threshold = Decimal(str(settings.FREE_SHIPPING_THRESHOLD))
        shipping_charge = Decimal('0') if subtotal >= threshold else Decimal(str(settings.SHIPPING_CHARGE))
        total = taxable + tax_amount + shipping_charge

        order = Order.objects.create(
            user=request.user,
            shipping_address={
                'full_name': shipping.full_name,
                'phone': shipping.phone,
                'address_line1': shipping.address_line1,
                'address_line2': shipping.address_line2,
                'city': shipping.city,
                'state': shipping.state,
                'postal_code': shipping.postal_code,
                'country': shipping.country,
            },
            billing_address={
                'full_name': billing.full_name,
                'phone': billing.phone,
                'address_line1': billing.address_line1,
                'city': billing.city,
                'state': billing.state,
                'postal_code': billing.postal_code,
                'country': billing.country,
            },
            subtotal=subtotal,
            tax_amount=tax_amount,
            shipping_charge=shipping_charge,
            discount_amount=discount,
            total_amount=total,
            coupon_code=coupon_code,
            notes=data.get('notes', ''),
        )

        for item in cart.items.select_related('product'):
            if item.quantity > item.product.stock:
                order.delete()
                return Response(
                    {'error': f'Insufficient stock for {item.product.name}.'},
                    status=status.HTTP_400_BAD_REQUEST,
                )
            OrderItem.objects.create(
                order=order,
                product=item.product,
                seller=item.product.seller,
                quantity=item.quantity,
                unit_price=item.product.effective_price,
            )
            item.product.stock -= item.quantity
            item.product.save(update_fields=['stock'])

        cart.items.all().delete()
        return Response(OrderSerializer(order).data, status=status.HTTP_201_CREATED)


class OrderStatusUpdateView(APIView):
    """PATCH /api/orders/<order_number>/status/"""

    def patch(self, request, order_number):
        if not (request.user.is_seller or request.user.is_admin_user):
            return Response({'error': 'Permission denied.'}, status=status.HTTP_403_FORBIDDEN)

        new_status = request.data.get('status')
        try:
            order = Order.objects.get(order_number=order_number)
            if request.user.is_seller and not request.user.is_admin_user:
                if not order.items.filter(seller=request.user).exists():
                    return Response({'error': 'Not your order.'}, status=status.HTTP_403_FORBIDDEN)
            if new_status not in dict(Order.Status.choices):
                return Response({'error': 'Invalid status.'}, status=status.HTTP_400_BAD_REQUEST)
            order.status = new_status
            order.save(update_fields=['status', 'updated_at'])
            return Response(OrderSerializer(order).data)
        except Order.DoesNotExist:
            return Response({'error': 'Order not found.'}, status=status.HTTP_404_NOT_FOUND)


class InvoiceView(APIView):
    """GET /api/orders/<order_number>/invoice/ — returns PDF invoice."""

    def get(self, request, order_number):
        try:
            order = _order_queryset_for_user(request.user).get(order_number=order_number)
        except Order.DoesNotExist:
            return Response({'error': 'Order not found.'}, status=status.HTTP_404_NOT_FOUND)

        pdf_buffer, invoice_number = generate_invoice_pdf(order)
        filename = f'{invoice_number}.pdf'
        return FileResponse(
            pdf_buffer,
            as_attachment=True,
            filename=filename,
            content_type='application/pdf',
        )
