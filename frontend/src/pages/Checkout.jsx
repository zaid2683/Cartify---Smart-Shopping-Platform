import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Container, Typography, Grid, Paper, Button, TextField, Box, Divider,
  FormControl, InputLabel, Select, MenuItem, Alert, RadioGroup, FormControlLabel, Radio,
} from '@mui/material';
import { useStoreActions, useStoreState } from 'easy-peasy';
import { authAPI, orderAPI, paymentAPI, productAPI } from '../services/api';
import { openRazorpayCheckout } from '../services/paymentGateways';
import StripePaymentDialog from '../components/StripePaymentDialog';

export default function Checkout() {
  const navigate = useNavigate();
  const { cart } = useStoreState((s) => ({ cart: s.cart }));
  const fetchCart = useStoreActions((a) => a.fetchCart);
  const [addresses, setAddresses] = useState([]);
  const [shippingId, setShippingId] = useState('');
  const [couponCode, setCouponCode] = useState('');
  const [discount, setDiscount] = useState(0);
  const [paymentMethod, setPaymentMethod] = useState('razorpay');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [stripeSession, setStripeSession] = useState(null);
  const [mockMode, setMockMode] = useState(false);

  const tax = (cart.subtotal - discount) * 0.18;
  const shipping = cart.subtotal >= 500 ? 0 : 50;
  const total = cart.subtotal - discount + tax + shipping;

  useEffect(() => {
    authAPI.addresses().then(({ data }) => {
      const addrs = data.results || data;
      setAddresses(addrs);
      const defaultAddr = addrs.find((a) => a.is_default);
      if (defaultAddr) setShippingId(defaultAddr.id);
    });
    paymentAPI.config().then(({ data }) => setMockMode(data.mock_mode)).catch(() => {});
  }, []);

  const applyCoupon = async () => {
    const { data } = await productAPI.validateCoupon(couponCode, cart.subtotal);
    if (data.valid) setDiscount(Number(data.discount));
    else setError('Invalid coupon code');
  };

  const processRazorpayPayment = async (order) => {
    const { data: paymentData } = await paymentAPI.razorpayCreate(order.order_number);
    await openRazorpayCheckout({
      paymentData,
      orderNumber: order.order_number,
      onVerify: (payload) => paymentAPI.razorpayVerify(payload),
    });
  };

  const processStripePayment = async (order) => {
    const { data } = await paymentAPI.stripeCreate(order.order_number);

    if (data.mock) {
      await paymentAPI.stripeConfirm({
        payment_intent_id: data.client_secret.replace('_secret', ''),
        order_number: order.order_number,
      });
      return { completed: true };
    }

    setStripeSession({
      clientSecret: data.client_secret,
      publishableKey: data.publishable_key,
      orderNumber: order.order_number,
    });
    return { completed: false };
  };

  const handleStripeSuccess = async (paymentIntentId) => {
    await paymentAPI.stripeConfirm({
      payment_intent_id: paymentIntentId,
      order_number: stripeSession.orderNumber,
    });
    setStripeSession(null);
    await fetchCart();
    setSuccess('Payment successful! Your order is confirmed.');
    setTimeout(() => navigate('/orders'), 1500);
  };

  const handleCheckout = async () => {
    if (!shippingId) {
      setError('Please select a shipping address');
      return;
    }
    setLoading(true);
    setError('');
    setSuccess('');
    try {
      const { data: order } = await orderAPI.checkout({
        shipping_address_id: shippingId,
        coupon_code: couponCode || undefined,
      });

      if (paymentMethod === 'razorpay') {
        await processRazorpayPayment(order);
        await fetchCart();
        setSuccess('Payment successful! Your order is confirmed.');
        setTimeout(() => navigate('/orders'), 1500);
      } else {
        const { completed } = await processStripePayment(order);
        if (completed) {
          await fetchCart();
          setSuccess('Payment successful! Your order is confirmed.');
          setTimeout(() => navigate('/orders'), 1500);
        }
      }
    } catch (err) {
      const msg = err.response?.data?.error
        || err.message
        || 'Checkout failed';
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Container maxWidth="lg" sx={{ py: 4 }}>
      <Typography variant="h4" fontWeight={700} gutterBottom>Checkout</Typography>
      {error && <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError('')}>{error}</Alert>}
      {success && <Alert severity="success" sx={{ mb: 2 }}>{success}</Alert>}
      {mockMode && (
        <Alert severity="info" sx={{ mb: 2 }}>
          Test payment mode is ON — payments auto-complete without real Razorpay/Stripe charges.
        </Alert>
      )}
      <Grid container spacing={3}>
        <Grid size={{ xs: 12, md: 7 }}>
          <Paper sx={{ p: 3, mb: 3 }}>
            <Typography variant="h6" gutterBottom>Shipping Address</Typography>
            <FormControl fullWidth>
              <InputLabel>Address</InputLabel>
              <Select value={shippingId} label="Address" onChange={(e) => setShippingId(e.target.value)}>
                {addresses.map((a) => (
                  <MenuItem key={a.id} value={a.id}>
                    {a.full_name} - {a.address_line1}, {a.city}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
            {addresses.length === 0 && (
              <Button sx={{ mt: 2 }} onClick={() => navigate('/profile')}>Add Address in Profile</Button>
            )}
          </Paper>
          <Paper sx={{ p: 3, mb: 3 }}>
            <Typography variant="h6" gutterBottom>Coupon Code</Typography>
            <Box sx={{ display: 'flex', gap: 1 }}>
              <TextField size="small" label="Coupon" value={couponCode}
                onChange={(e) => setCouponCode(e.target.value)} />
              <Button variant="outlined" onClick={applyCoupon}>Apply</Button>
            </Box>
          </Paper>
          <Paper sx={{ p: 3 }}>
            <Typography variant="h6" gutterBottom>Payment Method</Typography>
            <RadioGroup value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value)}>
              <FormControlLabel value="razorpay" control={<Radio />} label="Razorpay (UPI, Cards, Netbanking — India)" />
              <FormControlLabel value="stripe" control={<Radio />} label="Stripe (Cards — International)" />
            </RadioGroup>
            <Typography variant="caption" color="text.secondary" sx={{ mt: 1, display: 'block' }}>
              Razorpay opens a secure popup. Stripe shows a card form after placing the order.
            </Typography>
          </Paper>
        </Grid>
        <Grid size={{ xs: 12, md: 5 }}>
          <Paper sx={{ p: 3 }}>
            <Typography variant="h6" gutterBottom>Order Summary</Typography>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
              <Typography>Subtotal</Typography><Typography>₹{Number(cart.subtotal).toLocaleString()}</Typography>
            </Box>
            {discount > 0 && (
              <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
                <Typography color="success.main">Discount</Typography>
                <Typography color="success.main">-₹{discount.toLocaleString()}</Typography>
              </Box>
            )}
            <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
              <Typography>Tax (18%)</Typography><Typography>₹{tax.toFixed(2)}</Typography>
            </Box>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
              <Typography>Shipping</Typography><Typography>{shipping === 0 ? 'FREE' : `₹${shipping}`}</Typography>
            </Box>
            <Divider sx={{ my: 2 }} />
            <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 3 }}>
              <Typography fontWeight={700}>Total</Typography>
              <Typography fontWeight={700} color="primary.main">₹{total.toFixed(2)}</Typography>
            </Box>
            <Button fullWidth variant="contained" size="large" onClick={handleCheckout} disabled={loading || !!stripeSession}>
              {loading ? 'Processing...' : paymentMethod === 'stripe' ? 'Place Order & Pay' : 'Place Order & Pay with Razorpay'}
            </Button>
          </Paper>
        </Grid>
      </Grid>

      {stripeSession && (
        <StripePaymentDialog
          open={Boolean(stripeSession)}
          onClose={() => setStripeSession(null)}
          clientSecret={stripeSession.clientSecret}
          publishableKey={stripeSession.publishableKey}
          orderNumber={stripeSession.orderNumber}
          onSuccess={handleStripeSuccess}
        />
      )}
    </Container>
  );
}
