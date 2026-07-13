import { Container, Typography, Grid, Paper, IconButton, Button, Box, Divider } from '@mui/material';
import { Delete, Add, Remove } from '@mui/icons-material';
import { useNavigate } from 'react-router-dom';
import { useStoreActions, useStoreState } from 'easy-peasy';
import { useEffect } from 'react';

export default function Cart() {
  const navigate = useNavigate();
  const { cart } = useStoreState((s) => ({ cart: s.cart }));
  const { fetchCart, updateCartItem, removeFromCart } = useStoreActions((a) => ({
    fetchCart: a.fetchCart,
    updateCartItem: a.updateCartItem,
    removeFromCart: a.removeFromCart,
  }));

  useEffect(() => { fetchCart(); }, [fetchCart]);

  if (!cart.items?.length) {
    return (
      <Container sx={{ py: 8, textAlign: 'center' }}>
        <Typography variant="h5" gutterBottom>Your cart is empty</Typography>
        <Button variant="contained" onClick={() => navigate('/products')}>Continue Shopping</Button>
      </Container>
    );
  }

  return (
    <Container maxWidth="lg" sx={{ py: 4 }}>
      <Typography variant="h4" fontWeight={700} gutterBottom>Shopping Cart</Typography>
      <Grid container spacing={3}>
        <Grid size={{ xs: 12, md: 8 }}>
          {cart.items.map((item) => (
            <Paper key={item.id} sx={{ p: 2, mb: 2, display: 'flex', gap: 2, alignItems: 'center' }}>
              <Box component="img" src={item.product?.primary_image || 'https://via.placeholder.com/80'}
                sx={{ width: 80, height: 80, objectFit: 'cover', borderRadius: 1 }} />
              <Box sx={{ flex: 1 }}>
                <Typography fontWeight={600}>{item.product?.name}</Typography>
                <Typography color="primary.main" fontWeight={700}>
                  ₹{Number(item.product?.effective_price).toLocaleString()}
                </Typography>
              </Box>
              <Box sx={{ display: 'flex', alignItems: 'center' }}>
                <IconButton size="small" onClick={() => updateCartItem({ id: item.id, quantity: item.quantity - 1 })}>
                  <Remove />
                </IconButton>
                <Typography sx={{ mx: 1 }}>{item.quantity}</Typography>
                <IconButton size="small" onClick={() => updateCartItem({ id: item.id, quantity: item.quantity + 1 })}>
                  <Add />
                </IconButton>
              </Box>
              <Typography fontWeight={600}>₹{Number(item.line_total).toLocaleString()}</Typography>
              <IconButton color="error" onClick={() => removeFromCart(item.id)}><Delete /></IconButton>
            </Paper>
          ))}
        </Grid>
        <Grid size={{ xs: 12, md: 4 }}>
          <Paper sx={{ p: 3 }}>
            <Typography variant="h6" gutterBottom>Order Summary</Typography>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
              <Typography>Subtotal ({cart.item_count} items)</Typography>
              <Typography>₹{Number(cart.subtotal).toLocaleString()}</Typography>
            </Box>
            <Divider sx={{ my: 2 }} />
            <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 3 }}>
              <Typography fontWeight={700}>Total</Typography>
              <Typography fontWeight={700} color="primary.main">₹{Number(cart.subtotal).toLocaleString()}</Typography>
            </Box>
            <Button fullWidth variant="contained" size="large" onClick={() => navigate('/checkout')}>
              Proceed to Checkout
            </Button>
          </Paper>
        </Grid>
      </Grid>
    </Container>
  );
}
