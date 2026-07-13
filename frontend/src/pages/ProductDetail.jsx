import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import {
  Container, Grid, Typography, Box, Button, Rating, Chip, Divider,
  TextField, Skeleton, Paper, Tab, Tabs,
} from '@mui/material';
import { ShoppingCart, Favorite } from '@mui/icons-material';
import { useStoreActions, useStoreState } from 'easy-peasy';
import { productAPI, reviewAPI, aiAPI } from '../services/api';
import ProductCard from '../components/ProductCard';

export default function ProductDetail() {
  const { slug } = useParams();
  const [product, setProduct] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [insights, setInsights] = useState(null);
  const [similar, setSimilar] = useState([]);
  const [tab, setTab] = useState(0);
  const [reviewForm, setReviewForm] = useState({ rating: 5, title: '', comment: '' });
  const { isAuthenticated } = useStoreState((s) => ({ isAuthenticated: s.isAuthenticated }));
  const addToCart = useStoreActions((a) => a.addToCart);

  useEffect(() => {
    productAPI.get(slug).then(({ data }) => {
      setProduct(data);
      reviewAPI.list(data.id).then((r) => setReviews(r.data.results || r.data));
      reviewAPI.insights(data.id).then((r) => setInsights(r.data)).catch(() => {});
      aiAPI.similar(data.id).then((r) => setSimilar(r.data));
    });
  }, [slug]);

  const submitReview = async () => {
    await reviewAPI.create(product.id, reviewForm);
    const { data } = await reviewAPI.list(product.id);
    setReviews(data.results || data);
    setReviewForm({ rating: 5, title: '', comment: '' });
  };

  if (!product) {
    return (
      <Container sx={{ py: 4 }}>
        <Skeleton variant="rectangular" height={400} />
      </Container>
    );
  }

  const image = product.images?.[0]?.image || product.primary_image;

  return (
    <Container maxWidth="lg" sx={{ py: 4 }}>
      <Grid container spacing={4}>
        <Grid size={{ xs: 12, md: 6 }}>
          <Box component="img" src={image || 'https://via.placeholder.com/500'} alt={product.name}
            sx={{ width: '100%', borderRadius: 2, maxHeight: 500, objectFit: 'cover' }} />
          <Box sx={{ display: 'flex', gap: 1, mt: 2 }}>
            {product.images?.map((img) => (
              <Box key={img.id} component="img" src={img.image} alt=""
                sx={{ width: 80, height: 80, objectFit: 'cover', borderRadius: 1, cursor: 'pointer' }} />
            ))}
          </Box>
        </Grid>
        <Grid size={{ xs: 12, md: 6 }}>
          <Typography variant="h4" fontWeight={700}>{product.name}</Typography>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, my: 1 }}>
            <Rating value={product.rating} precision={0.5} readOnly />
            <Typography variant="body2">({product.review_count} reviews)</Typography>
          </Box>
          <Box sx={{ display: 'flex', alignItems: 'baseline', gap: 2, my: 2 }}>
            <Typography variant="h4" color="primary.main" fontWeight={700}>
              ₹{Number(product.effective_price).toLocaleString()}
            </Typography>
            {product.discounted_price && (
              <Typography variant="h6" sx={{ textDecoration: 'line-through', color: 'text.secondary' }}>
                ₹{Number(product.price).toLocaleString()}
              </Typography>
            )}
          </Box>
          <Typography color="text.secondary" paragraph>{product.description}</Typography>
          <Chip label={product.stock > 0 ? `In Stock (${product.stock})` : 'Out of Stock'}
            color={product.stock > 0 ? 'success' : 'error'} sx={{ mb: 2 }} />
          <Box sx={{ display: 'flex', gap: 2 }}>
            <Button variant="contained" size="large" startIcon={<ShoppingCart />}
              disabled={!product.stock}
              onClick={() => isAuthenticated ? addToCart({ productId: product.id }) : window.location.href = '/login'}>
              Add to Cart
            </Button>
            <Button variant="outlined" startIcon={<Favorite />}
              onClick={() => isAuthenticated && productAPI.addWishlist(product.id)}>
              Wishlist
            </Button>
          </Box>
          {product.specifications && Object.keys(product.specifications).length > 0 && (
            <Paper sx={{ p: 2, mt: 3 }}>
              <Typography variant="h6" gutterBottom>Specifications</Typography>
              {Object.entries(product.specifications).map(([k, v]) => (
                <Box key={k} sx={{ display: 'flex', justifyContent: 'space-between', py: 0.5 }}>
                  <Typography color="text.secondary">{k}</Typography>
                  <Typography>{v}</Typography>
                </Box>
              ))}
            </Paper>
          )}
        </Grid>
      </Grid>

      <Box sx={{ mt: 6 }}>
        <Tabs value={tab} onChange={(_, v) => setTab(v)}>
          <Tab label={`Reviews (${reviews.length})`} />
          <Tab label="AI Insights" />
        </Tabs>
        {tab === 0 && (
          <Box sx={{ mt: 3 }}>
            {isAuthenticated && (
              <Paper sx={{ p: 3, mb: 3 }}>
                <Typography variant="h6" gutterBottom>Write a Review</Typography>
                <Rating value={reviewForm.rating} onChange={(_, v) => setReviewForm({ ...reviewForm, rating: v })} sx={{ mb: 2 }} />
                <TextField fullWidth label="Title" sx={{ mb: 2 }} value={reviewForm.title}
                  onChange={(e) => setReviewForm({ ...reviewForm, title: e.target.value })} />
                <TextField fullWidth multiline rows={3} label="Comment" sx={{ mb: 2 }} value={reviewForm.comment}
                  onChange={(e) => setReviewForm({ ...reviewForm, comment: e.target.value })} />
                <Button variant="contained" onClick={submitReview}>Submit Review</Button>
              </Paper>
            )}
            {reviews.map((r) => (
              <Paper key={r.id} sx={{ p: 2, mb: 2 }}>
                <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                  <Typography fontWeight={600}>{r.user?.first_name || r.user?.email}</Typography>
                  <Rating value={r.rating} size="small" readOnly />
                </Box>
                {r.sentiment && <Chip label={r.sentiment} size="small" color={r.sentiment === 'positive' ? 'success' : r.sentiment === 'negative' ? 'error' : 'default'} sx={{ my: 1 }} />}
                <Typography>{r.comment}</Typography>
              </Paper>
            ))}
          </Box>
        )}
        {tab === 1 && insights && (
          <Paper sx={{ p: 3, mt: 3 }}>
            <Typography variant="h6">AI Review Analysis</Typography>
            <Grid container spacing={2} sx={{ mt: 1 }}>
              <Grid size={{ xs: 4 }}><Typography color="success.main">Positive: {insights.sentiment_distribution?.positive}</Typography></Grid>
              <Grid size={{ xs: 4 }}><Typography color="error.main">Negative: {insights.sentiment_distribution?.negative}</Typography></Grid>
              <Grid size={{ xs: 4 }}><Typography>Neutral: {insights.sentiment_distribution?.neutral}</Typography></Grid>
            </Grid>
            {insights.insights?.map((ins, i) => (
              <Typography key={i} sx={{ mt: 1 }}>• {ins}</Typography>
            ))}
          </Paper>
        )}
      </Box>

      {similar.length > 0 && (
        <Box sx={{ mt: 6 }}>
          <Divider sx={{ mb: 3 }} />
          <Typography variant="h5" fontWeight={700} gutterBottom>Similar Products</Typography>
          <Grid container spacing={3}>
            {similar.map((p) => (
              <Grid key={p.id} size={{ xs: 12, sm: 6, md: 3 }}><ProductCard product={p} /></Grid>
            ))}
          </Grid>
        </Box>
      )}
    </Container>
  );
}
