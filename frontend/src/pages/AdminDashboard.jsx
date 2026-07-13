import { useEffect, useState } from 'react';
import {
  Container, Typography, Grid, Paper, Button, Table, TableBody, TableCell,
  TableContainer, TableHead, TableRow, Chip, Tabs, Tab, Box, IconButton, Alert,
} from '@mui/material';
import { Edit } from '@mui/icons-material';
import { adminAPI, productAPI, orderAPI, paymentAPI, analyticsAPI, aiAPI } from '../services/api';
import { RevenueChart, TopProductsChart, CategoryChart, SalesForecastChart } from '../components/Charts';
import ProductFormDialog from '../components/ProductFormDialog';

export default function AdminDashboard() {
  const [tab, setTab] = useState(0);
  const [users, setUsers] = useState([]);
  const [products, setProducts] = useState([]);
  const [orders, setOrders] = useState([]);
  const [payments, setPayments] = useState([]);
  const [analytics, setAnalytics] = useState(null);
  const [aiInsights, setAiInsights] = useState(null);
  const [categories, setCategories] = useState([]);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const loadProducts = () =>
    productAPI.list().then(({ data }) => setProducts(data.results || data));

  useEffect(() => {
    adminAPI.users().then(({ data }) => setUsers(data.results || data));
    loadProducts();
    orderAPI.list().then(({ data }) => setOrders(data.results || data));
    paymentAPI.list().then(({ data }) => setPayments(data));
    analyticsAPI.dashboard().then(({ data }) => setAnalytics(data));
    analyticsAPI.reports().then(({ data }) => setAnalytics((prev) => ({ ...prev, reports: data })));
    aiAPI.insights().then(({ data }) => setAiInsights(data));
    productAPI.categories().then(({ data }) => setCategories(data.results || data));
  }, []);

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

  const saveProduct = async (payload, imageFiles = []) => {
    if (!editingProduct) return;
    setSaving(true);
    setError('');
    try {
      await productAPI.update(editingProduct.slug, payload);

      const hasExistingImages = editingProduct.images?.length > 0;
      for (let i = 0; i < imageFiles.length; i++) {
        await productAPI.uploadImage(editingProduct.slug, imageFiles[i], {
          is_primary: !hasExistingImages && i === 0,
          alt_text: payload.name,
        });
      }

      await loadProducts();
      setDialogOpen(false);
      setEditingProduct(null);
    } catch (err) {
      setError(err.response?.data ? JSON.stringify(err.response.data) : 'Failed to save product.');
    } finally {
      setSaving(false);
    }
  };

  const approveSeller = async (id) => {
    await adminAPI.approveSeller(id);
    const { data } = await adminAPI.users();
    setUsers(data.results || data);
  };

  const pendingSellers = users.filter((u) => u.role === 'seller' && !u.seller_approved);

  return (
    <Container maxWidth="lg" sx={{ py: 4 }}>
      <Typography variant="h4" fontWeight={700} gutterBottom>Admin Dashboard</Typography>

      {error && <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError('')}>{error}</Alert>}

      {analytics && (
        <Grid container spacing={3} sx={{ mb: 4 }}>
          <Grid size={{ xs: 6, md: 3 }}>
            <Paper sx={{ p: 2, textAlign: 'center' }}>
              <Typography variant="h5" color="primary.main">₹{analytics.summary?.total_revenue?.toLocaleString()}</Typography>
              <Typography variant="body2">Total Revenue</Typography>
            </Paper>
          </Grid>
          <Grid size={{ xs: 6, md: 3 }}>
            <Paper sx={{ p: 2, textAlign: 'center' }}>
              <Typography variant="h5">{analytics.summary?.total_orders}</Typography>
              <Typography variant="body2">Total Orders</Typography>
            </Paper>
          </Grid>
          <Grid size={{ xs: 6, md: 3 }}>
            <Paper sx={{ p: 2, textAlign: 'center' }}>
              <Typography variant="h5">{analytics.reports?.total_users || users.length}</Typography>
              <Typography variant="body2">Users</Typography>
            </Paper>
          </Grid>
          <Grid size={{ xs: 6, md: 3 }}>
            <Paper sx={{ p: 2, textAlign: 'center' }}>
              <Typography variant="h5">{pendingSellers.length}</Typography>
              <Typography variant="body2">Pending Sellers</Typography>
            </Paper>
          </Grid>
        </Grid>
      )}

      <Tabs value={tab} onChange={(_, v) => setTab(v)} sx={{ mb: 3 }}>
        <Tab label="Analytics" />
        <Tab label="Users" />
        <Tab label="Sellers" />
        <Tab label="Products" />
        <Tab label="Orders" />
        <Tab label="Payments" />
        <Tab label="AI Insights" />
      </Tabs>

      {tab === 0 && analytics && (
        <Grid container spacing={3}>
          <Grid size={{ xs: 12, md: 8 }}><RevenueChart data={analytics.revenue_trend} /></Grid>
          <Grid size={{ xs: 12, md: 4 }}><CategoryChart data={analytics.top_categories} /></Grid>
          <Grid size={{ xs: 12 }}><TopProductsChart data={analytics.top_products} /></Grid>
        </Grid>
      )}

      {tab === 1 && (
        <TableContainer component={Paper}>
          <Table size="small">
            <TableHead><TableRow>
              <TableCell>Email</TableCell><TableCell>Role</TableCell><TableCell>Status</TableCell>
            </TableRow></TableHead>
            <TableBody>
              {users.map((u) => (
                <TableRow key={u.id}>
                  <TableCell>{u.email}</TableCell>
                  <TableCell><Chip label={u.role} size="small" /></TableCell>
                  <TableCell>{u.is_active ? 'Active' : 'Inactive'}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      )}

      {tab === 2 && (
        <TableContainer component={Paper}>
          <Table size="small">
            <TableHead><TableRow>
              <TableCell>Email</TableCell><TableCell>Approved</TableCell><TableCell>Action</TableCell>
            </TableRow></TableHead>
            <TableBody>
              {users.filter((u) => u.role === 'seller').map((u) => (
                <TableRow key={u.id}>
                  <TableCell>{u.email}</TableCell>
                  <TableCell><Chip label={u.seller_approved ? 'Yes' : 'Pending'} color={u.seller_approved ? 'success' : 'warning'} size="small" /></TableCell>
                  <TableCell>
                    {!u.seller_approved && (
                      <Button size="small" onClick={() => approveSeller(u.id)}>Approve</Button>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      )}

      {tab === 3 && (
        <TableContainer component={Paper}>
          <Table size="small">
            <TableHead><TableRow>
              <TableCell>Name</TableCell><TableCell>SKU</TableCell><TableCell>Price</TableCell>
              <TableCell>Stock</TableCell><TableCell>Status</TableCell><TableCell align="right">Actions</TableCell>
            </TableRow></TableHead>
            <TableBody>
              {products.map((p) => (
                <TableRow key={p.id}>
                  <TableCell>{p.name}</TableCell><TableCell>{p.sku}</TableCell>
                  <TableCell>₹{p.effective_price}</TableCell><TableCell>{p.stock}</TableCell>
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
      )}

      {tab === 4 && (
        <TableContainer component={Paper}>
          <Table size="small">
            <TableHead><TableRow>
              <TableCell>Order #</TableCell><TableCell>Total</TableCell><TableCell>Status</TableCell>
            </TableRow></TableHead>
            <TableBody>
              {orders.map((o) => (
                <TableRow key={o.id}>
                  <TableCell>{o.order_number}</TableCell>
                  <TableCell>₹{o.total_amount}</TableCell>
                  <TableCell><Chip label={o.status} size="small" /></TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      )}

      {tab === 5 && (
        <TableContainer component={Paper}>
          <Table size="small">
            <TableHead><TableRow>
              <TableCell>ID</TableCell><TableCell>Gateway</TableCell><TableCell>Amount</TableCell><TableCell>Status</TableCell>
            </TableRow></TableHead>
            <TableBody>
              {payments.map((p) => (
                <TableRow key={p.id}>
                  <TableCell>{p.id}</TableCell>
                  <TableCell>{p.gateway}</TableCell>
                  <TableCell>₹{p.amount}</TableCell>
                  <TableCell><Chip label={p.status} size="small" color={p.status === 'success' ? 'success' : 'default'} /></TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      )}

      {tab === 6 && aiInsights && (
        <Grid container spacing={3}>
          <Grid size={{ xs: 12 }}>
            <Paper sx={{ p: 3 }}>
              <Typography variant="h6">Sales Trend: {aiInsights.sales_prediction?.trend}</Typography>
              <Typography>Predicted Revenue: ₹{aiInsights.sales_prediction?.total_predicted_revenue?.toLocaleString()}</Typography>
            </Paper>
          </Grid>
          <Grid size={{ xs: 12 }}>
            <SalesForecastChart forecast={aiInsights.sales_prediction?.forecast} />
          </Grid>
          {aiInsights.inventory_alerts?.length > 0 && (
            <Grid size={{ xs: 12 }}>
              <Paper sx={{ p: 3 }}>
                <Typography variant="h6" gutterBottom>Inventory Alerts</Typography>
                {aiInsights.inventory_alerts.map((item) => (
                  <Typography key={item.product_id} sx={{ mb: 1 }}>
                    {item.product_name}: {item.days_until_stockout} days until stockout (restock: {item.recommended_restock})
                  </Typography>
                ))}
              </Paper>
            </Grid>
          )}
        </Grid>
      )}

      <ProductFormDialog
        open={dialogOpen}
        onClose={() => { setDialogOpen(false); setEditingProduct(null); }}
        onSave={saveProduct}
        product={editingProduct}
        categories={categories}
        saving={saving}
      />
    </Container>
  );
}
