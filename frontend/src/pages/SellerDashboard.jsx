import { useEffect, useState } from 'react';
import {
  Container, Typography, Grid, Paper, Button, Table, TableBody, TableCell,
  TableContainer, TableHead, TableRow, Chip, Box, IconButton, Alert,
} from '@mui/material';
import { Edit } from '@mui/icons-material';
import { productAPI, orderAPI, analyticsAPI } from '../services/api';
import { RevenueChart, TopProductsChart } from '../components/Charts';
import ProductFormDialog from '../components/ProductFormDialog';

export default function SellerDashboard() {
  const [products, setProducts] = useState([]);
  const [orders, setOrders] = useState([]);
  const [analytics, setAnalytics] = useState(null);
  const [categories, setCategories] = useState([]);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const loadProducts = () =>
    productAPI.list({ mine: true }).then(({ data }) => setProducts(data.results || data));

  useEffect(() => {
    loadProducts();
    orderAPI.list().then(({ data }) => setOrders(data.results || data));
    analyticsAPI.dashboard().then(({ data }) => setAnalytics(data));
    productAPI.categories().then(({ data }) => setCategories(data.results || data));
  }, []);

  const openAddDialog = () => {
    setEditingProduct(null);
    setError('');
    setDialogOpen(true);
  };

  const openEditDialog = async (product) => {
    setError('');
    try {
      const { data } = await productAPI.get(product.slug);
      setEditingProduct(data);
      setDialogOpen(true);
    } catch {
      setError('Failed to load product details.');
    }
  };

  const closeDialog = () => {
    setDialogOpen(false);
    setEditingProduct(null);
  };

  const saveProduct = async (payload, imageFiles = []) => {
    setSaving(true);
    setError('');
    try {
      let slug;
      if (editingProduct) {
        await productAPI.update(editingProduct.slug, payload);
        slug = editingProduct.slug;
      } else {
        const { data } = await productAPI.create(payload);
        slug = data.slug;
      }

      const hasExistingImages = editingProduct?.images?.length > 0;
      for (let i = 0; i < imageFiles.length; i++) {
        await productAPI.uploadImage(slug, imageFiles[i], {
          is_primary: !hasExistingImages && i === 0,
          alt_text: payload.name,
        });
      }

      await loadProducts();
      closeDialog();
    } catch (err) {
      setError(err.response?.data ? JSON.stringify(err.response.data) : 'Failed to save product.');
    } finally {
      setSaving(false);
    }
  };

  const updateOrderStatus = async (orderNumber, status) => {
    await orderAPI.updateStatus(orderNumber, status);
    const { data } = await orderAPI.list();
    setOrders(data.results || data);
  };

  return (
    <Container maxWidth="lg" sx={{ py: 4 }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 4 }}>
        <Typography variant="h4" fontWeight={700}>Seller Dashboard</Typography>
        <Button variant="contained" onClick={openAddDialog}>Add Product</Button>
      </Box>

      {error && <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError('')}>{error}</Alert>}

      {analytics && (
        <Grid container spacing={3} sx={{ mb: 4 }}>
          <Grid size={{ xs: 6, md: 3 }}>
            <Paper sx={{ p: 2, textAlign: 'center' }}>
              <Typography variant="h5" color="primary.main">₹{analytics.summary?.total_revenue?.toLocaleString()}</Typography>
              <Typography variant="body2">Revenue</Typography>
            </Paper>
          </Grid>
          <Grid size={{ xs: 6, md: 3 }}>
            <Paper sx={{ p: 2, textAlign: 'center' }}>
              <Typography variant="h5">{analytics.summary?.total_orders}</Typography>
              <Typography variant="body2">Orders</Typography>
            </Paper>
          </Grid>
          <Grid size={{ xs: 12, md: 6 }}>
            <RevenueChart data={analytics.revenue_trend} />
          </Grid>
          <Grid size={{ xs: 12, md: 6 }}>
            <TopProductsChart data={analytics.top_products} />
          </Grid>
        </Grid>
      )}

      <Typography variant="h6" gutterBottom>My Products ({products.length})</Typography>
      <TableContainer component={Paper} sx={{ mb: 4 }}>
        <Table size="small">
          <TableHead>
            <TableRow>
              <TableCell>Name</TableCell>
              <TableCell>SKU</TableCell>
              <TableCell>Price</TableCell>
              <TableCell>Stock</TableCell>
              <TableCell>Status</TableCell>
              <TableCell align="right">Actions</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {products.map((p) => (
              <TableRow key={p.id}>
                <TableCell>{p.name}</TableCell>
                <TableCell>{p.sku}</TableCell>
                <TableCell>₹{p.effective_price}</TableCell>
                <TableCell>{p.stock}</TableCell>
                <TableCell>
                  <Chip label={p.is_active ? 'Active' : 'Inactive'} size="small" color={p.is_active ? 'success' : 'default'} />
                </TableCell>
                <TableCell align="right">
                  <IconButton size="small" color="primary" onClick={() => openEditDialog(p)} title="Edit product">
                    <Edit />
                  </IconButton>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>

      <Typography variant="h6" gutterBottom>Orders</Typography>
      <TableContainer component={Paper}>
        <Table size="small">
          <TableHead>
            <TableRow>
              <TableCell>Order #</TableCell><TableCell>Total</TableCell><TableCell>Status</TableCell><TableCell>Action</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {orders.map((o) => (
              <TableRow key={o.id}>
                <TableCell>{o.order_number}</TableCell>
                <TableCell>₹{o.total_amount}</TableCell>
                <TableCell>{o.status}</TableCell>
                <TableCell>
                  {o.status === 'confirmed' && (
                    <Button size="small" onClick={() => updateOrderStatus(o.order_number, 'packed')}>Pack</Button>
                  )}
                  {o.status === 'packed' && (
                    <Button size="small" onClick={() => updateOrderStatus(o.order_number, 'shipped')}>Ship</Button>
                  )}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>

      <ProductFormDialog
        open={dialogOpen}
        onClose={closeDialog}
        onSave={saveProduct}
        product={editingProduct}
        categories={categories}
        saving={saving}
      />
    </Container>
  );
}
