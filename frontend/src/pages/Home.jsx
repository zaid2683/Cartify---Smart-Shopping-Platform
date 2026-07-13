import { useEffect, useState } from 'react';
import { Box, Container, Typography, Grid, Button, Chip, Skeleton, Paper } from '@mui/material';
import { AutoAwesome, LocalShipping, Security, Support, ArrowForward } from '@mui/icons-material';
import { Link } from 'react-router-dom';
import { aiAPI } from '../services/api';
import ProductCard from '../components/ProductCard';

const features = [
  { icon: <AutoAwesome />, title: 'AI Recommendations', desc: 'Personalized product suggestions based on your preferences' },
  { icon: <LocalShipping />, title: 'Fast Delivery', desc: 'Free shipping on orders above ₹500' },
  { icon: <Security />, title: 'Secure Payments', desc: 'Razorpay & Stripe powered secure checkout' },
  { icon: <Support />, title: '24/7 AI Assistant', desc: 'Smart chatbot for instant shopping help' },
];

export default function Home() {
  const [recommendations, setRecommendations] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    aiAPI.recommendations()
      .then(({ data }) => setRecommendations(Array.isArray(data) ? data : data.results || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  return (
    <Box>
      <Box
        sx={{
          background: 'linear-gradient(135deg, #004E89 0%, #FF6B35 100%)',
          color: 'white',
          py: { xs: 8, md: 12 },
          position: 'relative',
          overflow: 'hidden',
        }}
      >
        <Box sx={{ position: 'absolute', inset: 0, background: 'radial-gradient(circle at top right, rgba(255,255,255,0.2), transparent 32%)', pointerEvents: 'none' }} />
        <Container maxWidth="lg">
          <Grid container spacing={4} alignItems="center" sx={{ mb: 4 }}>
            <Grid size={{ xs: 12, md: 7 }}>
              <Chip icon={<AutoAwesome sx={{ color: 'white !important' }} />} label="AI-Powered Shopping" sx={{ mb: 2, bgcolor: 'rgba(255,255,255,0.2)', color: 'white', border: '1px solid rgba(255,255,255,0.25)' }} />
              <Typography variant="h3" fontWeight={700} gutterBottom sx={{ letterSpacing: '-0.02em' }}>
                Shop Smarter with AI
              </Typography>
              <Typography variant="h6" sx={{ opacity: 0.92, mb: 4, maxWidth: 650 }}>
                Discover products with natural language search, get personalized recommendations,
                and enjoy a seamless shopping experience tailored to you.
              </Typography>
              <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 2 }}>
                <Button variant="contained" size="large" component={Link} to="/products" sx={{ bgcolor: 'white', color: 'secondary.main', '&:hover': { bgcolor: 'grey.100' } }}>
                  Shop Now
                </Button>
                <Button variant="outlined" size="large" component={Link} to="/register" sx={{ borderColor: 'white', color: 'white' }} endIcon={<ArrowForward />}>
                  Create Account
                </Button>
              </Box>
            </Grid>
            <Grid size={{ xs: 12, md: 5 }}>
              <Paper elevation={0} sx={{ bgcolor: 'rgba(255,255,255,0.16)', backdropFilter: 'blur(10px)', border: '1px solid rgba(255,255,255,0.2)', borderRadius: '24px', p: 3, color: 'white' }}>
                <Typography variant="h6" fontWeight={700} gutterBottom>
                  Why shoppers love Certify
                </Typography>
                <Typography variant="body1" sx={{ opacity: 0.9, mb: 2 }}>
                  From smart recommendations to effortless checkout, every step is designed to feel fast and intuitive.
                </Typography>
                <Box component="ul" sx={{ pl: 2.5, m: 0, display: 'grid', gap: 1.2 }}>
                  <Box component="li">Natural language product discovery</Box>
                  <Box component="li">Personalized suggestions in seconds</Box>
                  <Box component="li">Secure, flexible checkout options</Box>
                </Box>
              </Paper>
            </Grid>
          </Grid>
          
          <Grid container spacing={2}>
            <Grid size={{ xs: 12, sm: 6, md: 4 }}>
              <Box sx={{ bgcolor: 'rgba(255,255,255,0.16)', backdropFilter: 'blur(10px)', border: '1px solid rgba(255,255,255,0.2)', borderRadius: 2, p: 3, textAlign: 'center' }}>
                <Typography variant="h5" fontWeight={700} gutterBottom>
                  10k+
                </Typography>
                <Typography variant="body2" sx={{ opacity: 0.85 }}>
                  Happy Shoppers
                </Typography>
              </Box>
            </Grid>
            <Grid size={{ xs: 12, sm: 6, md: 4 }}>
              <Box sx={{ bgcolor: 'rgba(255,255,255,0.16)', backdropFilter: 'blur(10px)', border: '1px solid rgba(255,255,255,0.2)', borderRadius: 2, p: 3, textAlign: 'center' }}>
                <Typography variant="h5" fontWeight={700} gutterBottom>
                  4.9/5
                </Typography>
                <Typography variant="body2" sx={{ opacity: 0.85 }}>
                  Average Rating
                </Typography>
              </Box>
            </Grid>
            <Grid size={{ xs: 12, sm: 6, md: 4 }}>
              <Box sx={{ bgcolor: 'rgba(255,255,255,0.16)', backdropFilter: 'blur(10px)', border: '1px solid rgba(255,255,255,0.2)', borderRadius: 2, p: 3, textAlign: 'center' }}>
                <Typography variant="h5" fontWeight={700} gutterBottom>
                  24/7
                </Typography>
                <Typography variant="body2" sx={{ opacity: 0.85 }}>
                  AI Support
                </Typography>
              </Box>
            </Grid>
          </Grid>
        </Container>
      </Box>

      <Container maxWidth="lg" sx={{ py: 6 }}>
        <Grid container spacing={3}>
          {features.map((f) => (
            <Grid key={f.title} size={{ xs: 12, sm: 6, md: 3 }}>
              <Box sx={{ textAlign: 'center', p: 3, height: '100%', bgcolor: 'background.paper', borderRadius: '20px', border: '1px solid', borderColor: 'divider', transition: 'transform 0.2s ease, box-shadow 0.2s ease', '&:hover': { transform: 'translateY(-4px)', boxShadow: '0 10px 24px rgba(0,0,0,0.08)' } }}>
                <Box sx={{ color: 'primary.main', mb: 2, '& svg': { fontSize: 40 } }}>{f.icon}</Box>
                <Typography variant="h6" gutterBottom>{f.title}</Typography>
                <Typography color="text.secondary">{f.desc}</Typography>
              </Box>
            </Grid>
          ))}
        </Grid>
      </Container>

      <Container maxWidth="lg" sx={{ pb: 8 }}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
          <Typography variant="h5" fontWeight={700}>
            {recommendations[0]?.recommendation_type ? 'Recommended For You' : 'Trending Products'}
          </Typography>
          <Button component={Link} to="/products" color="secondary" sx={{ fontWeight: 600 }}>
            View all
          </Button>
        </Box>
        <Grid container spacing={3}>
          {loading
            ? [...Array(4)].map((_, i) => (
              <Grid key={i} size={{ xs: 12, sm: 6, md: 3 }}><Skeleton variant="rectangular" height={300} sx={{ borderRadius: 2 }} /></Grid>
            ))
            : recommendations.slice(0, 8).map((p) => (
              <Grid key={p.id} size={{ xs: 12, sm: 6, md: 3 }}>
                <ProductCard product={p} />
              </Grid>
            ))}
        </Grid>
      </Container>
    </Box>
  );
}
