import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Container, Paper, TextField, Button, Typography, Alert } from '@mui/material';
import { authAPI } from '../services/api';

export default function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await authAPI.forgotPassword(email);
      setSent(true);
    } catch {
      setError('Failed to send reset email');
    }
  };

  return (
    <Container maxWidth="sm" sx={{ py: 8 }}>
      <Paper sx={{ p: 4 }}>
        <Typography variant="h4" fontWeight={700} gutterBottom align="center">Forgot Password</Typography>
        {sent ? (
          <Alert severity="success">If the email exists, a reset link has been sent.</Alert>
        ) : (
          <>
            {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
            <Typography color="text.secondary" sx={{ mb: 3 }}>
              Enter your email and we'll send you a reset link.
            </Typography>
            <TextField fullWidth label="Email" type="email" sx={{ mb: 3 }}
              value={email} onChange={(e) => setEmail(e.target.value)} />
            <Button fullWidth variant="contained" onClick={handleSubmit}>Send Reset Link</Button>
          </>
        )}
        <Typography variant="body2" align="center" sx={{ mt: 2 }}>
          <Link to="/login">Back to Login</Link>
        </Typography>
      </Paper>
    </Container>
  );
}
