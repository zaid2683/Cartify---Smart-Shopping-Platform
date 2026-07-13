import {
  AppBar, Toolbar, Typography, Button, IconButton, Badge, Box, InputBase,
  Menu, MenuItem, Container, alpha,
} from '@mui/material';
import {
  ShoppingCart, Favorite, Person, Search as SearchIcon,
  Storefront, AdminPanelSettings, Dashboard,
} from '@mui/icons-material';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useStoreActions, useStoreState } from 'easy-peasy';

export default function Navbar() {
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const [anchorEl, setAnchorEl] = useState(null);
  const { isAuthenticated, user, cart } = useStoreState((s) => ({
    isAuthenticated: s.isAuthenticated,
    user: s.user,
    cart: s.cart,
  }));
  const logout = useStoreActions((a) => a.logout);

  const handleSearch = (e) => {
    e.preventDefault();
    if (search.trim()) navigate(`/products?search=${encodeURIComponent(search)}`);
  };

  return (
    <AppBar
      position="sticky"
      elevation={0}
      sx={{
        bgcolor: 'secondary.main',
        borderBottom: '1px solid rgba(255,255,255,0.12)',
        backdropFilter: 'blur(10px)',
      }}
    >
      <Container maxWidth="xl">
        <Toolbar disableGutters sx={{ gap: { xs: 1, md: 2 } }}>
          <Box component={Link} to="/" sx={{ display: 'flex', alignItems: 'center', textDecoration: 'none', color: 'white', mr: 1 }}>
            <Storefront sx={{ mr: 1 }} />
            <Typography variant="h6" sx={{ fontWeight: 700 }}>
              Certify
            </Typography>
          </Box>

          <Box
            component="form"
            onSubmit={handleSearch}
            sx={{
              flex: 1,
              display: 'flex',
              alignItems: 'center',
              bgcolor: alpha('#fff', 0.16),
              borderRadius: '24px',
              px: 2,
              py: 0.7,
              border: '1px solid rgba(255,255,255,0.18)',
              minWidth: { xs: 0, md: 280 },
            }}
          >
            <SearchIcon sx={{ color: 'white', mr: 1 }} />
            <InputBase
              placeholder="Search products..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              sx={{ color: 'white', flex: 1, '& input::placeholder': { color: alpha('#fff', 0.72) } }}
            />
          </Box>

          {isAuthenticated ? (
            <>
              <IconButton color="inherit" onClick={() => navigate('/wishlist')} sx={{ '&:hover': { bgcolor: alpha('#fff', 0.12) } }}>
                <Favorite />
              </IconButton>
              <IconButton color="inherit" onClick={() => navigate('/cart')} sx={{ '&:hover': { bgcolor: alpha('#fff', 0.12) } }}>
                <Badge badgeContent={cart.item_count || 0} color="primary">
                  <ShoppingCart />
                </Badge>
              </IconButton>
              <IconButton color="inherit" onClick={(e) => setAnchorEl(e.currentTarget)} sx={{ '&:hover': { bgcolor: alpha('#fff', 0.12) } }}>
                <Person />
              </IconButton>
              <Menu anchorEl={anchorEl} open={Boolean(anchorEl)} onClose={() => setAnchorEl(null)}>
                <MenuItem onClick={() => { navigate('/dashboard'); setAnchorEl(null); }}>
                  <Dashboard sx={{ mr: 1 }} /> Dashboard
                </MenuItem>
                <MenuItem onClick={() => { navigate('/profile'); setAnchorEl(null); }}>
                  Profile
                </MenuItem>
                <MenuItem onClick={() => { navigate('/orders'); setAnchorEl(null); }}>
                  Orders
                </MenuItem>
                {user?.role === 'seller' && (
                  <MenuItem onClick={() => { navigate('/seller'); setAnchorEl(null); }}>
                    Seller Dashboard
                  </MenuItem>
                )}
                {user?.role === 'admin' && (
                  <MenuItem onClick={() => { navigate('/admin'); setAnchorEl(null); }}>
                    <AdminPanelSettings sx={{ mr: 1 }} /> Admin Panel
                  </MenuItem>
                )}
                <MenuItem onClick={() => { logout(); setAnchorEl(null); navigate('/'); }}>
                  Logout
                </MenuItem>
              </Menu>
            </>
          ) : (
            <>
              <Button color="inherit" component={Link} to="/login" sx={{ px: 1.5 }}>
                Login
              </Button>
              <Button variant="contained" color="primary" component={Link} to="/register">
                Register
              </Button>
            </>
          )}
        </Toolbar>
      </Container>
    </AppBar>
  );
}
