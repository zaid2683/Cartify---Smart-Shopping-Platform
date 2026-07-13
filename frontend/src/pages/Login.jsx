import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Container, Paper, TextField, Button, Typography, Box, Alert, Grid, MenuItem,
} from '@mui/material';
import { useStoreActions } from 'easy-peasy';

export default function Login() {
  const navigate = useNavigate();
  const login = useStoreActions((a) => a.login);
  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    try {
      const data = await login(form);
      const role = data.user?.role;
      if (role === 'admin') navigate('/admin');
      else if (role === 'seller') navigate('/seller');
      else navigate('/');
    } catch (err) {
      setError(err.response?.data?.detail || 'Invalid credentials');
    }
  };

  return (
    <Container maxWidth="sm" sx={{ py: 8 }}>
      <Paper sx={{ p: 4 }}>
        <Typography variant="h4" fontWeight={700} gutterBottom align="center">Welcome Back</Typography>
        <Typography color="text.secondary" align="center" sx={{ mb: 4 }}>Sign in to your account</Typography>
        {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
        <Box component="form" onSubmit={handleSubmit}>
          <TextField fullWidth label="Email" type="email" sx={{ mb: 2 }}
            value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required />
          <TextField fullWidth label="Password" type="password" sx={{ mb: 3 }}
            value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} required />
          <Button fullWidth variant="contained" size="large" type="submit">Login</Button>
        </Box>
        <Box sx={{ mt: 2, textAlign: 'center' }}>
          <Typography variant="body2">
            <Link to="/forgot-password">Forgot password?</Link> · <Link to="/register">Create account</Link>
          </Typography>
        </Box>
        <Box sx={{ mt: 3, p: 2, bgcolor: 'grey.50', borderRadius: 2 }}>
          <Typography variant="caption" color="text.secondary">Demo accounts:</Typography>
          <Typography variant="body2">customer@ecommerce.com / customer123</Typography>
          <Typography variant="body2">seller@ecommerce.com / seller123</Typography>
          <Typography variant="body2">admin@ecommerce.com / admin123</Typography>
        </Box>
      </Paper>
    </Container>
  );
}
