import { useState } from 'react';
import { Container, Typography, TextField, Button, Paper, Alert } from '@mui/material';

export default function Contact() {
  const [sent, setSent] = useState(false);
  const [form, setForm] = useState({ name: '', email: '', message: '' });

  const handleSubmit = (e) => {
    e.preventDefault();
    setSent(true);
  };

  return (
    <Container maxWidth="sm" sx={{ py: 8 }}>
      <Typography variant="h3" fontWeight={700} gutterBottom>Contact Us</Typography>
      <Typography color="text.secondary" sx={{ mb: 4 }}>
        Have questions? We'd love to hear from you.
      </Typography>
      {sent ? (
        <Alert severity="success">Thank you! We'll get back to you soon.</Alert>
      ) : (
        <Paper sx={{ p: 4 }} component="form" onSubmit={handleSubmit}>
          <TextField fullWidth label="Name" sx={{ mb: 2 }} required
            value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          <TextField fullWidth label="Email" type="email" sx={{ mb: 2 }} required
            value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
          <TextField fullWidth multiline rows={4} label="Message" sx={{ mb: 3 }} required
            value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} />
          <Button variant="contained" type="submit">Send Message</Button>
        </Paper>
      )}
    </Container>
  );
}
