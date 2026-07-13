import {
  Card, CardMedia, CardContent, CardActions, Typography, Button,
  Chip, Box, Rating, IconButton,
} from '@mui/material';
import { Favorite, ShoppingCart, FavoriteBorder } from '@mui/icons-material';
import { Link, useNavigate } from 'react-router-dom';
import { useStoreActions, useStoreState } from 'easy-peasy';

export default function ProductCard({ product, onWishlistToggle, isWishlisted }) {
  const navigate = useNavigate();
  const { isAuthenticated } = useStoreState((s) => ({ isAuthenticated: s.isAuthenticated }));
  const addToCart = useStoreActions((a) => a.addToCart);

  const image = product.primary_image || 'https://via.placeholder.com/300x200?text=No+Image';
  const price = product.effective_price || product.price;
  const hasDiscount = product.discounted_price && product.discount_percentage > 0;

  return (
    <Card sx={{ height: '100%', display: 'flex', flexDirection: 'column', borderRadius: '20px', overflow: 'hidden', transition: 'transform 0.2s ease, box-shadow 0.2s ease', '&:hover': { transform: 'translateY(-6px)', boxShadow: '0 14px 30px rgba(0,0,0,0.12)' } }}>
      <Box sx={{ position: 'relative', overflow: 'hidden', bgcolor: 'grey.100', height: 180, minHeight: 180, display: 'flex', alignItems: 'center', justifyContent: 'center', borderBottom: '1px solid rgba(0,0,0,0.06)' }}>
        <CardMedia
          component="img"
          image={image}
          alt={product.name}
          sx={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'center', cursor: 'pointer', display: 'block', transition: 'transform 0.35s ease', maxWidth: '100%', maxHeight: '100%' }}
          onClick={() => navigate(`/products/${product.slug}`)}
        />
        {hasDiscount && (
          <Chip label={`${product.discount_percentage}% OFF`} color="error" size="small"
            sx={{ position: 'absolute', top: 8, left: 8 }} />
        )}
        {isAuthenticated && onWishlistToggle && (
          <IconButton
            sx={{ position: 'absolute', top: 4, right: 4, bgcolor: 'white', boxShadow: 1 }}
            size="small"
            onClick={() => onWishlistToggle(product.id)}
          >
            {isWishlisted ? <Favorite color="error" /> : <FavoriteBorder />}
          </IconButton>
        )}
      </Box>
      <CardContent sx={{ flexGrow: 1 }}>
        <Typography variant="subtitle2" color="text.secondary" gutterBottom>
          {product.category_name}
        </Typography>
        <Typography
          variant="h6"
          component={Link}
          to={`/products/${product.slug}`}
          sx={{ textDecoration: 'none', color: 'text.primary', fontSize: '1rem', mb: 1,
            display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}
        >
          {product.name}
        </Typography>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
          <Rating value={product.rating || 0} precision={0.5} size="small" readOnly />
          <Typography variant="caption">({product.review_count || 0})</Typography>
        </Box>
        <Box sx={{ display: 'flex', alignItems: 'baseline', gap: 1 }}>
          <Typography variant="h6" color="primary.main" fontWeight={700}>
            ₹{Number(price).toLocaleString()}
          </Typography>
          {hasDiscount && (
            <Typography variant="body2" sx={{ textDecoration: 'line-through', color: 'text.secondary' }}>
              ₹{Number(product.price).toLocaleString()}
            </Typography>
          )}
        </Box>
      </CardContent>
      <CardActions sx={{ p: 2, pt: 0 }}>
        <Button
          fullWidth
          variant="contained"
          startIcon={<ShoppingCart />}
          disabled={!product.stock}
          onClick={() => isAuthenticated ? addToCart({ productId: product.id }) : navigate('/login')}
        >
          {product.stock ? 'Add to Cart' : 'Out of Stock'}
        </Button>
      </CardActions>
    </Card>
  );
}
