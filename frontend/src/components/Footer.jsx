import { Box, Container, Grid, Typography, Link as MuiLink, Divider } from '@mui/material';
import { Link } from 'react-router-dom';

export default function Footer() {
  return (
    <Box component="footer" sx={{ bgcolor: 'secondary.main', color: 'white', py: 6, mt: 8 }}>
      <Container maxWidth="lg">
        <Grid container spacing={4}>
          <Grid size={{ xs: 12, md: 4 }}>
            <Typography variant="h6" gutterBottom>Certify</Typography>
            <Typography variant="body2" sx={{ opacity: 0.8 }}>
              Your AI-powered shopping destination. Smart recommendations, natural language search,
              and personalized experiences.
            </Typography>
          </Grid>
          <Grid size={{ xs: 6, md: 2 }}>
            <Typography variant="subtitle1" gutterBottom fontWeight={600}>Shop</Typography>
            <MuiLink component={Link} to="/products" color="inherit" display="block" sx={{ mb: 1 }}>Products</MuiLink>
            <MuiLink component={Link} to="/products?category=electronics" color="inherit" display="block" sx={{ mb: 1 }}>Electronics</MuiLink>
            <MuiLink component={Link} to="/products?category=fashion" color="inherit" display="block">Fashion</MuiLink>
          </Grid>
          <Grid size={{ xs: 6, md: 2 }}>
            <Typography variant="subtitle1" gutterBottom fontWeight={600}>Account</Typography>
            <MuiLink component={Link} to="/login" color="inherit" display="block" sx={{ mb: 1 }}>Login</MuiLink>
            <MuiLink component={Link} to="/register" color="inherit" display="block" sx={{ mb: 1 }}>Register</MuiLink>
            <MuiLink component={Link} to="/orders" color="inherit" display="block">Orders</MuiLink>
          </Grid>
          <Grid size={{ xs: 12, md: 4 }}>
            <Typography variant="subtitle1" gutterBottom fontWeight={600}>Contact</Typography>
            <Typography variant="body2" sx={{ opacity: 0.8 }}>
              support@aicommerce.com<br />
              +91 1800-123-4567<br />
              123 Commerce Street, Mumbai, India
            </Typography>
          </Grid>
        </Grid>
        <Divider sx={{ my: 3, borderColor: 'rgba(255,255,255,0.2)' }} />
        <Typography variant="body2" align="center" sx={{ opacity: 0.7 }}>
          © 2026 Certify. All rights reserved.
        </Typography>
      </Container>
    </Box>
  );
}
