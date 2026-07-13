import { useState } from 'react';
import {
  Dialog, DialogTitle, DialogContent, DialogActions, Button, Box, Alert, CircularProgress,
} from '@mui/material';
import { loadStripe } from '@stripe/stripe-js';
import { Elements, PaymentElement, useStripe, useElements } from '@stripe/react-stripe-js';

function StripeCheckoutForm({ orderNumber, onSuccess, onError }) {
  const stripe = useStripe();
  const elements = useElements();
  const [processing, setProcessing] = useState(false);
  const [formError, setFormError] = useState('');

  const handlePay = async () => {
    if (!stripe || !elements) return;
    setProcessing(true);
    setFormError('');
    try {
      const { error, paymentIntent } = await stripe.confirmPayment({
        elements,
        confirmParams: {
          return_url: `${window.location.origin}/orders`,
        },
        redirect: 'if_required',
      });

      if (error) {
        setFormError(error.message || 'Payment failed.');
        onError?.(error.message);
        return;
      }

      if (paymentIntent?.status === 'succeeded') {
        onSuccess(paymentIntent.id);
      } else {
        setFormError(`Payment status: ${paymentIntent?.status || 'unknown'}`);
      }
    } catch (err) {
      setFormError(err.message || 'Payment failed.');
      onError?.(err.message);
    } finally {
      setProcessing(false);
    }
  };

  return (
    <Box>
      {formError && <Alert severity="error" sx={{ mb: 2 }}>{formError}</Alert>}
      <PaymentElement />
      <Button
        fullWidth
        variant="contained"
        size="large"
        sx={{ mt: 3 }}
        onClick={handlePay}
        disabled={!stripe || processing}
      >
        {processing ? <CircularProgress size={24} color="inherit" /> : `Pay for ${orderNumber}`}
      </Button>
    </Box>
  );
}

export default function StripePaymentDialog({
  open,
  onClose,
  clientSecret,
  publishableKey,
  orderNumber,
  onSuccess,
}) {
  const stripePromise = publishableKey ? loadStripe(publishableKey) : null;

  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
      <DialogTitle>Complete Payment — {orderNumber}</DialogTitle>
      <DialogContent>
        {!clientSecret || !publishableKey ? (
          <Alert severity="warning">Stripe is not configured. Add keys to backend .env</Alert>
        ) : (
          <Elements stripe={stripePromise} options={{ clientSecret }}>
            <StripeCheckoutForm
              orderNumber={orderNumber}
              onSuccess={onSuccess}
            />
          </Elements>
        )}
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Cancel</Button>
      </DialogActions>
    </Dialog>
  );
}
