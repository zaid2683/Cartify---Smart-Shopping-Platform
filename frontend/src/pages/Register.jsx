import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Container, Paper, TextField, Button, Typography, Box, Alert, MenuItem } from '@mui/material';
import { useStoreActions } from 'easy-peasy';

export default function Register() {
  const navigate = useNavigate();
  const register = useStoreActions((a) => a.register);
  const [form, setForm] = useState({
    email: '', username: '', password: '', password_confirm: '',
    first_name: '', last_name: '', role: 'customer',
  });
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await register(form);
      navigate('/');
    } catch (err) {
      const msg = err.response?.data;
      setError(typeof msg === 'object' ? JSON.stringify(msg) : msg || 'Registration failed');
    }
  };

  return (
    <Container maxWidth="sm" sx={{ py: 8 }}>
      <Paper sx={{ p: 4 }}>
        <Typography variant="h4" fontWeight={700} gutterBottom align="center">Create Account</Typography>
        {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
        <Box component="form" onSubmit={handleSubmit}>
          <TextField fullWidth label="Email" type="email" sx={{ mb: 2 }} required
            value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
          <TextField fullWidth label="Username" sx={{ mb: 2 }} required
            value={form.username} onChange={(e) => setForm({ ...form, username: e.target.value })} />
          <Box sx={{ display: 'flex', gap: 2, mb: 2 }}>
            <TextField fullWidth label="First Name" value={form.first_name}
              onChange={(e) => setForm({ ...form, first_name: e.target.value })} />
            <TextField fullWidth label="Last Name" value={form.last_name}
              onChange={(e) => setForm({ ...form, last_name: e.target.value })} />
          </Box>
          <TextField fullWidth select label="Account Type" sx={{ mb: 2 }} value={form.role}
            onChange={(e) => setForm({ ...form, role: e.target.value })}>
            <MenuItem value="customer">Customer</MenuItem>
            <MenuItem value="seller">Seller</MenuItem>
          </TextField>
          <TextField fullWidth label="Password" type="password" sx={{ mb: 2 }} required
            value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
          <TextField fullWidth label="Confirm Password" type="password" sx={{ mb: 3 }} required
            value={form.password_confirm} onChange={(e) => setForm({ ...form, password_confirm: e.target.value })} />
          <Button fullWidth variant="contained" size="large" type="submit">Register</Button>
        </Box>
        <Typography variant="body2" align="center" sx={{ mt: 2 }}>
          Already have an account? <Link to="/login">Login</Link>
        </Typography>
      </Paper>
    </Container>
  );
}
