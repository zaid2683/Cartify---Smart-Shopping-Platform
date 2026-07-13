import { useEffect, useState } from 'react';
import { Container, Typography, Grid } from '@mui/material';
import { productAPI } from '../services/api';
import ProductCard from '../components/ProductCard';

export default function Wishlist() {
  const [items, setItems] = useState([]);

  useEffect(() => {
    productAPI.wishlist().then(({ data }) => setItems(data.results || data));
  }, []);

  const remove = async (productId) => {
    await productAPI.removeWishlist(productId);
    setItems((prev) => prev.filter((i) => i.product.id !== productId));
  };

  return (
    <Container maxWidth="lg" sx={{ py: 4 }}>
      <Typography variant="h4" fontWeight={700} gutterBottom>My Wishlist</Typography>
      {items.length === 0 ? (
        <Typography color="text.secondary">Your wishlist is empty.</Typography>
      ) : (
        <Grid container spacing={3}>
          {items.map((item) => (
            <Grid key={item.id} size={{ xs: 12, sm: 6, md: 3 }}>
              <ProductCard
                product={item.product}
                isWishlisted
                onWishlistToggle={() => remove(item.product.id)}
              />
            </Grid>
          ))}
        </Grid>
      )}
    </Container>
  );
}
