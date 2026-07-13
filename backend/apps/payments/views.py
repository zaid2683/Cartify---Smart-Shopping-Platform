"""Payment gateway helpers for Razorpay and Stripe."""

import hashlib
import hmac

import razorpay
import stripe
from django.conf import settings
from django.views.decorators.csrf import csrf_exempt
from rest_framework import serializers, status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.notifications.services import notify_payment_update
from apps.orders.models import Order
from apps.users.permissions import IsAdmin

from .models import Payment


def _is_mock_payment(gateway_order_id=''):
    return settings.PAYMENT_MOCK_MODE or str(gateway_order_id).startswith(('order_mock_', 'pi_mock_'))


def _mark_payment_success(payment, transaction_id='', gateway_response=None):
    """Mark payment and order as successful."""
    payment.transaction_id = transaction_id or payment.transaction_id
    payment.status = Payment.Status.SUCCESS
    if gateway_response is not None:
        payment.gateway_response = gateway_response
    payment.save()
    if payment.order.status == Order.Status.PENDING:
        payment.order.status = Order.Status.CONFIRMED
        payment.order.save(update_fields=['status'])
    notify_payment_update(payment)


class PaymentSerializer(serializers.ModelSerializer):
    class Meta:
        model = Payment
        fields = (
            'id', 'order', 'gateway', 'transaction_id', 'gateway_order_id',
            'amount', 'currency', 'status', 'created_at',
        )
        read_only_fields = fields


class RazorpayCreateOrderSerializer(serializers.Serializer):
    order_number = serializers.CharField()


class StripeCreateIntentSerializer(serializers.Serializer):
    order_number = serializers.CharField()


class RazorpayVerifySerializer(serializers.Serializer):
    razorpay_order_id = serializers.CharField()
    razorpay_payment_id = serializers.CharField()
    razorpay_signature = serializers.CharField()
    order_number = serializers.CharField()


class StripeConfirmSerializer(serializers.Serializer):
    payment_intent_id = serializers.CharField()
    order_number = serializers.CharField()


class PaymentConfigView(APIView):
    """GET /api/payments/config/ - Payment mode for frontend."""

    permission_classes = [AllowAny]

    def get(self, request):
        return Response({
            'mock_mode': settings.PAYMENT_MOCK_MODE,
            'razorpay_enabled': bool(settings.RAZORPAY_KEY_ID) and not settings.PAYMENT_MOCK_MODE,
            'stripe_enabled': bool(settings.STRIPE_SECRET_KEY) and not settings.PAYMENT_MOCK_MODE,
        })


class RazorpayCreateOrderView(APIView):
    """POST /api/payments/razorpay/create-order/"""

    def post(self, request):
        serializer = RazorpayCreateOrderSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        try:
            order = Order.objects.get(
                order_number=serializer.validated_data['order_number'],
                user=request.user,
            )
        except Order.DoesNotExist:
            return Response({'error': 'Order not found.'}, status=status.HTTP_404_NOT_FOUND)

        if order.payments.filter(status=Payment.Status.SUCCESS).exists():
            return Response({'error': 'Order already paid.'}, status=status.HTTP_400_BAD_REQUEST)

        if settings.PAYMENT_MOCK_MODE:
            mock_order_id = f'order_mock_{order.order_number}'
            payment = Payment.objects.create(
                order=order,
                user=request.user,
                gateway=Payment.Gateway.RAZORPAY,
                gateway_order_id=mock_order_id,
                amount=order.total_amount,
                gateway_response={'mock': True},
            )
            return Response({
                'mock': True,
                'payment_id': payment.id,
                'razorpay_order_id': mock_order_id,
                'amount': int(order.total_amount * 100),
                'currency': 'INR',
                'key_id': settings.RAZORPAY_KEY_ID,
                'order_number': order.order_number,
                'prefill': {
                    'name': request.user.get_full_name() or request.user.username,
                    'email': request.user.email,
                    'contact': request.user.phone or '',
                },
            })

        if not settings.RAZORPAY_KEY_ID or not settings.RAZORPAY_KEY_SECRET:
            return Response({'error': 'Razorpay not configured.'}, status=status.HTTP_503_SERVICE_UNAVAILABLE)

        client = razorpay.Client(auth=(settings.RAZORPAY_KEY_ID, settings.RAZORPAY_KEY_SECRET))
        razorpay_order = client.order.create({
            'amount': int(order.total_amount * 100),
            'currency': 'INR',
            'receipt': order.order_number,
            'notes': {'order_number': order.order_number, 'user_id': str(request.user.id)},
        })

        payment = Payment.objects.create(
            order=order,
            user=request.user,
            gateway=Payment.Gateway.RAZORPAY,
            gateway_order_id=razorpay_order['id'],
            amount=order.total_amount,
            gateway_response=razorpay_order,
        )

        return Response({
            'payment_id': payment.id,
            'razorpay_order_id': razorpay_order['id'],
            'amount': razorpay_order['amount'],
            'currency': razorpay_order['currency'],
            'key_id': settings.RAZORPAY_KEY_ID,
            'order_number': order.order_number,
            'prefill': {
                'name': request.user.get_full_name() or request.user.username,
                'email': request.user.email,
                'contact': request.user.phone or '',
            },
        })


class RazorpayVerifyView(APIView):
    """POST /api/payments/razorpay/verify/"""

    def post(self, request):
        serializer = RazorpayVerifySerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data

        if settings.PAYMENT_MOCK_MODE and data['razorpay_order_id'].startswith('order_mock_'):
            try:
                payment = Payment.objects.get(
                    gateway_order_id=data['razorpay_order_id'],
                    order__order_number=data['order_number'],
                    user=request.user,
                )
            except Payment.DoesNotExist:
                return Response({'error': 'Payment not found.'}, status=status.HTTP_404_NOT_FOUND)

            _mark_payment_success(
                payment,
                transaction_id=data.get('razorpay_payment_id', 'pay_mock'),
                gateway_response={'mock': True, **data},
            )
            return Response({
                'message': 'Mock payment verified successfully.',
                'payment': PaymentSerializer(payment).data,
                'order_number': payment.order.order_number,
            })

        if not settings.RAZORPAY_KEY_SECRET:
            return Response({'error': 'Razorpay not configured.'}, status=status.HTTP_503_SERVICE_UNAVAILABLE)

        generated_signature = hmac.new(
            settings.RAZORPAY_KEY_SECRET.encode(),
            f"{data['razorpay_order_id']}|{data['razorpay_payment_id']}".encode(),
            hashlib.sha256,
        ).hexdigest()

        if generated_signature != data['razorpay_signature']:
            return Response({'error': 'Invalid payment signature.'}, status=status.HTTP_400_BAD_REQUEST)

        try:
            payment = Payment.objects.get(
                gateway_order_id=data['razorpay_order_id'],
                order__order_number=data['order_number'],
                user=request.user,
            )
        except Payment.DoesNotExist:
            return Response({'error': 'Payment not found.'}, status=status.HTTP_404_NOT_FOUND)

        if payment.status == Payment.Status.SUCCESS:
            return Response({'message': 'Payment already verified.', 'payment': PaymentSerializer(payment).data})

        _mark_payment_success(
            payment,
            transaction_id=data['razorpay_payment_id'],
            gateway_response={
                'razorpay_order_id': data['razorpay_order_id'],
                'razorpay_payment_id': data['razorpay_payment_id'],
            },
        )
        return Response({
            'message': 'Payment verified successfully.',
            'payment': PaymentSerializer(payment).data,
            'order_number': payment.order.order_number,
        })


class StripeCreateIntentView(APIView):
    """POST /api/payments/stripe/create-intent/"""

    def post(self, request):
        serializer = StripeCreateIntentSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        try:
            order = Order.objects.get(
                order_number=serializer.validated_data['order_number'],
                user=request.user,
            )
        except Order.DoesNotExist:
            return Response({'error': 'Order not found.'}, status=status.HTTP_404_NOT_FOUND)

        if order.payments.filter(status=Payment.Status.SUCCESS).exists():
            return Response({'error': 'Order already paid.'}, status=status.HTTP_400_BAD_REQUEST)

        if settings.PAYMENT_MOCK_MODE:
            mock_intent_id = f'pi_mock_{order.order_number}'
            payment = Payment.objects.create(
                order=order,
                user=request.user,
                gateway=Payment.Gateway.STRIPE,
                gateway_order_id=mock_intent_id,
                amount=order.total_amount,
                gateway_response={'mock': True},
            )
            return Response({
                'mock': True,
                'payment_id': payment.id,
                'client_secret': f'{mock_intent_id}_secret',
                'publishable_key': settings.STRIPE_PUBLISHABLE_KEY,
                'order_number': order.order_number,
                'amount': int(order.total_amount * 100),
                'currency': 'inr',
            })

        if not settings.STRIPE_SECRET_KEY:
            return Response({'error': 'Stripe not configured.'}, status=status.HTTP_503_SERVICE_UNAVAILABLE)

        stripe.api_key = settings.STRIPE_SECRET_KEY
        intent = stripe.PaymentIntent.create(
            amount=int(order.total_amount * 100),
            currency='inr',
            automatic_payment_methods={'enabled': True},
            metadata={
                'order_number': order.order_number,
                'user_id': str(request.user.id),
            },
        )

        payment = Payment.objects.create(
            order=order,
            user=request.user,
            gateway=Payment.Gateway.STRIPE,
            gateway_order_id=intent.id,
            amount=order.total_amount,
            gateway_response={'client_secret': intent.client_secret},
        )

        return Response({
            'payment_id': payment.id,
            'client_secret': intent.client_secret,
            'publishable_key': settings.STRIPE_PUBLISHABLE_KEY,
            'order_number': order.order_number,
            'amount': int(order.total_amount * 100),
            'currency': 'inr',
        })


class StripeConfirmView(APIView):
    """POST /api/payments/stripe/confirm/ - Verify PaymentIntent after client-side confirmation."""

    def post(self, request):
        serializer = StripeConfirmSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data

        if settings.PAYMENT_MOCK_MODE and data['payment_intent_id'].startswith('pi_mock_'):
            try:
                payment = Payment.objects.get(
                    gateway_order_id=data['payment_intent_id'],
                    order__order_number=data['order_number'],
                    user=request.user,
                )
            except Payment.DoesNotExist:
                return Response({'error': 'Payment not found.'}, status=status.HTTP_404_NOT_FOUND)

            _mark_payment_success(
                payment,
                transaction_id=data['payment_intent_id'],
                gateway_response={'mock': True},
            )
            return Response({
                'message': 'Mock payment confirmed successfully.',
                'payment': PaymentSerializer(payment).data,
                'order_number': payment.order.order_number,
            })

        if not settings.STRIPE_SECRET_KEY:
            return Response({'error': 'Stripe not configured.'}, status=status.HTTP_503_SERVICE_UNAVAILABLE)

        stripe.api_key = settings.STRIPE_SECRET_KEY
        try:
            intent = stripe.PaymentIntent.retrieve(data['payment_intent_id'])
        except stripe.error.StripeError as exc:
            return Response({'error': str(exc)}, status=status.HTTP_400_BAD_REQUEST)

        if intent.status != 'succeeded':
            return Response(
                {'error': f'Payment not completed. Status: {intent.status}'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        try:
            payment = Payment.objects.get(
                gateway_order_id=intent.id,
                order__order_number=data['order_number'],
                user=request.user,
            )
        except Payment.DoesNotExist:
            return Response({'error': 'Payment not found.'}, status=status.HTTP_404_NOT_FOUND)

        if payment.status != Payment.Status.SUCCESS:
            _mark_payment_success(
                payment,
                transaction_id=intent.get('latest_charge', intent.id),
                gateway_response=dict(intent),
            )

        return Response({
            'message': 'Payment confirmed successfully.',
            'payment': PaymentSerializer(payment).data,
            'order_number': payment.order.order_number,
        })


@csrf_exempt
@api_view(['POST'])
@permission_classes([AllowAny])
def stripe_webhook(request):
    """POST /api/payments/stripe/webhook/"""
    payload = request.body
    sig_header = request.META.get('HTTP_STRIPE_SIGNATURE', '')

    if not settings.STRIPE_WEBHOOK_SECRET:
        return Response({'error': 'Webhook secret not configured.'}, status=status.HTTP_503_SERVICE_UNAVAILABLE)

    stripe.api_key = settings.STRIPE_SECRET_KEY
    try:
        event = stripe.Webhook.construct_event(payload, sig_header, settings.STRIPE_WEBHOOK_SECRET)
    except (ValueError, stripe.error.SignatureVerificationError):
        return Response({'error': 'Invalid payload.'}, status=status.HTTP_400_BAD_REQUEST)

    if event['type'] == 'payment_intent.succeeded':
        intent = event['data']['object']
        try:
            payment = Payment.objects.get(gateway_order_id=intent['id'])
            if payment.status != Payment.Status.SUCCESS:
                _mark_payment_success(
                    payment,
                    transaction_id=intent.get('latest_charge', intent['id']),
                    gateway_response=intent,
                )
        except Payment.DoesNotExist:
            pass

    elif event['type'] == 'payment_intent.payment_failed':
        intent = event['data']['object']
        Payment.objects.filter(gateway_order_id=intent['id']).update(
            status=Payment.Status.FAILED,
            gateway_response=intent,
        )

    return Response({'status': 'ok'})


@csrf_exempt
@api_view(['POST'])
@permission_classes([AllowAny])
def razorpay_webhook(request):
    """POST /api/payments/razorpay/webhook/"""
    if not settings.RAZORPAY_KEY_SECRET:
        return Response({'error': 'Razorpay not configured.'}, status=status.HTTP_503_SERVICE_UNAVAILABLE)

    body = request.body
    received_sig = request.META.get('HTTP_X_RAZORPAY_SIGNATURE', '')
    expected_sig = hmac.new(
        settings.RAZORPAY_KEY_SECRET.encode(),
        body,
        hashlib.sha256,
    ).hexdigest()

    if received_sig != expected_sig:
        return Response({'error': 'Invalid signature.'}, status=status.HTTP_400_BAD_REQUEST)

    import json
    event = json.loads(body)
    event_type = event.get('event')

    if event_type == 'payment.captured':
        payment_entity = event['payload']['payment']['entity']
        razorpay_order_id = payment_entity.get('order_id')
        try:
            payment = Payment.objects.get(gateway_order_id=razorpay_order_id)
            if payment.status != Payment.Status.SUCCESS:
                _mark_payment_success(
                    payment,
                    transaction_id=payment_entity.get('id', ''),
                    gateway_response=payment_entity,
                )
        except Payment.DoesNotExist:
            pass

    elif event_type == 'payment.failed':
        payment_entity = event['payload']['payment']['entity']
        razorpay_order_id = payment_entity.get('order_id')
        Payment.objects.filter(gateway_order_id=razorpay_order_id).update(
            status=Payment.Status.FAILED,
            gateway_response=payment_entity,
        )

    return Response({'status': 'ok'})


class PaymentListView(APIView):
    """GET /api/payments/ - Admin payment monitoring."""
    permission_classes = [IsAdmin]

    def get(self, request):
        payments = Payment.objects.select_related('order', 'user').all()[:100]
        return Response(PaymentSerializer(payments, many=True).data)
