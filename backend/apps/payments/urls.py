from django.urls import path

from .views import (
    PaymentConfigView,
    PaymentListView,
    RazorpayCreateOrderView,
    RazorpayVerifyView,
    StripeConfirmView,
    StripeCreateIntentView,
    razorpay_webhook,
    stripe_webhook,
)

urlpatterns = [
    path('config/', PaymentConfigView.as_view(), name='payment_config'),
    path('', PaymentListView.as_view(), name='payment_list'),
    path('razorpay/create-order/', RazorpayCreateOrderView.as_view(), name='razorpay_create'),
    path('razorpay/verify/', RazorpayVerifyView.as_view(), name='razorpay_verify'),
    path('razorpay/webhook/', razorpay_webhook, name='razorpay_webhook'),
    path('stripe/create-intent/', StripeCreateIntentView.as_view(), name='stripe_create'),
    path('stripe/confirm/', StripeConfirmView.as_view(), name='stripe_confirm'),
    path('stripe/webhook/', stripe_webhook, name='stripe_webhook'),
]
