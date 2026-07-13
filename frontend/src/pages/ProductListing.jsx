import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Container, Grid, Typography, Box, FormControl, InputLabel, Select,
  MenuItem, Pagination, Skeleton, TextField, Button,
} from '@mui/material';
import { productAPI, aiAPI } from '../services/api';
import ProductCard from '../components/ProductCard';

export default function ProductListing() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [totalPages, setTotalPages] = useState(1);
  const [aiSearch, setAiSearch] = useState(searchParams.get('search') || '');

  const page = parseInt(searchParams.get('page') || '1', 10);
  const category = searchParams.get('category') || '';
  const ordering = searchParams.get('ordering') || '-created_at';
  const search = searchParams.get('search') || '';

  useEffect(() => {
    productAPI.categories().then(({ data }) => setCategories(data.results || data));
  }, []);

  useEffect(() => {
    setLoading(true);
    const fetchProducts = async () => {
      try {
        if (search && search.length > 3) {
          const { data } = await aiAPI.search(search);
          setProducts(data.results || []);
          setTotalPages(1);
        } else {
          const params = { page, ordering };
          if (category) params.category = category;
          if (search) params.search = search;
          const { data } = await productAPI.list(params);
          setProducts(data.results || data);
          setTotalPages(Math.ceil((data.count || data.length) / 20) || 1);
        }
      } catch {
        setProducts([]);
      } finally {
        setLoading(false);
      }
    };
    fetchProducts();
  }, [page, category, ordering, search]);

  const handleAiSearch = () => {
    setSearchParams({ search: aiSearch, page: '1' });
  };

  return (
    <Container maxWidth="lg" sx={{ py: 4 }}>
      <Typography variant="h4" fontWeight={700} gutterBottom>Products</Typography>

      <Box sx={{ display: 'flex', gap: 2, mb: 4, flexWrap: 'wrap' }}>
        <TextField
          size="small" label="AI Search" value={aiSearch}
          onChange={(e) => setAiSearch(e.target.value)}
          placeholder="affordable gaming laptops under 50000"
          sx={{ minWidth: 300 }}
        />
        <Button variant="contained" onClick={handleAiSearch}>Search</Button>
        <FormControl size="small" sx={{ minWidth: 150 }}>
          <InputLabel>Category</InputLabel>
          <Select
            value={category}
            label="Category"
            onChange={(e) => setSearchParams({ ...Object.fromEntries(searchParams), category: e.target.value, page: '1' })}
          >
            <MenuItem value="">All</MenuItem>
            {categories.map((c) => <MenuItem key={c.id} value={c.slug}>{c.name}</MenuItem>)}
          </Select>
        </FormControl>
        <FormControl size="small" sx={{ minWidth: 150 }}>
          <InputLabel>Sort By</InputLabel>
          <Select
            value={ordering}
            label="Sort By"
            onChange={(e) => setSearchParams({ ...Object.fromEntries(searchParams), ordering: e.target.value })}
          >
            <MenuItem value="-created_at">Newest</MenuItem>
            <MenuItem value="price">Price: Low to High</MenuItem>
            <MenuItem value="-price">Price: High to Low</MenuItem>
            <MenuItem value="-rating">Top Rated</MenuItem>
          </Select>
        </FormControl>
      </Box>

      <Grid container spacing={3}>
        {loading
          ? [...Array(8)].map((_, i) => (
            <Grid key={i} size={{ xs: 12, sm: 6, md: 3 }}><Skeleton variant="rectangular" height={300} sx={{ borderRadius: 2 }} /></Grid>
          ))
          : products.map((p) => (
            <Grid key={p.id} size={{ xs: 12, sm: 6, md: 3 }}>
              <ProductCard product={p} />
            </Grid>
          ))}
      </Grid>

      {!loading && products.length === 0 && (
        <Typography textAlign="center" color="text.secondary" sx={{ py: 8 }}>No products found.</Typography>
      )}

      {totalPages > 1 && (
        <Box sx={{ display: 'flex', justifyContent: 'center', mt: 4 }}>
          <Pagination
            count={totalPages}
            page={page}
            onChange={(_, p) => setSearchParams({ ...Object.fromEntries(searchParams), page: String(p) })}
          />
        </Box>
      )}
    </Container>
  );
}
