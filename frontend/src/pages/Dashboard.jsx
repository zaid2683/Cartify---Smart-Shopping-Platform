import { useEffect } from 'react';
import { Container, Typography, Grid, Paper, Button, Box } from '@mui/material';
import { Link } from 'react-router-dom';
import { useStoreState, useStoreActions } from 'easy-peasy';
import { ShoppingBag, Favorite, Receipt, Person } from '@mui/icons-material';

const quickLinks = [
  { to: '/orders', icon: <Receipt />, label: 'My Orders', desc: 'Track and manage orders' },
  { to: '/wishlist', icon: <Favorite />, label: 'Wishlist', desc: 'Saved products' },
  { to: '/cart', icon: <ShoppingBag />, label: 'Cart', desc: 'View cart items' },
  { to: '/profile', icon: <Person />, label: 'Profile', desc: 'Manage account' },
];

export default function Dashboard() {
  const { user, cart } = useStoreState((s) => ({ user: s.user, cart: s.cart }));
  const fetchCart = useStoreActions((a) => a.fetchCart);

  useEffect(() => { fetchCart(); }, [fetchCart]);

  return (
    <Container maxWidth="lg" sx={{ py: 4 }}>
      <Typography variant="h4" fontWeight={700} gutterBottom>
        Welcome, {user?.first_name || user?.email}!
      </Typography>
      <Typography color="text.secondary" sx={{ mb: 4 }}>
        Manage your shopping experience from your dashboard.
      </Typography>
      <Grid container spacing={3}>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <Paper sx={{ p: 3, textAlign: 'center' }}>
            <Typography variant="h4" color="primary.main" fontWeight={700}>{cart.item_count || 0}</Typography>
            <Typography color="text.secondary">Cart Items</Typography>
          </Paper>
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <Paper sx={{ p: 3, textAlign: 'center' }}>
            <Typography variant="h4" color="secondary.main" fontWeight={700}>
              ₹{Number(cart.subtotal || 0).toLocaleString()}
            </Typography>
            <Typography color="text.secondary">Cart Value</Typography>
          </Paper>
        </Grid>
        {quickLinks.map((link) => (
          <Grid key={link.to} size={{ xs: 12, sm: 6, md: 3 }}>
            <Paper sx={{ p: 3, height: '100%' }}>
              <Box sx={{ color: 'primary.main', mb: 1 }}>{link.icon}</Box>
              <Typography variant="h6">{link.label}</Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>{link.desc}</Typography>
              <Button component={Link} to={link.to} size="small">Go</Button>
            </Paper>
          </Grid>
        ))}
      </Grid>
    </Container>
  );
}
