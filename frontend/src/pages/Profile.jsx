import { useEffect, useState } from 'react';
import {
  Container, Typography, Grid, Paper, TextField, Button, Box, IconButton,
} from '@mui/material';
import { Delete } from '@mui/icons-material';
import { useStoreState } from 'easy-peasy';
import { authAPI } from '../services/api';

export default function Profile() {
  const { user } = useStoreState((s) => ({ user: s.user }));
  const [profile, setProfile] = useState({ first_name: '', last_name: '', phone: '' });
  const [addresses, setAddresses] = useState([]);
  const [newAddr, setNewAddr] = useState({
    full_name: '', phone: '', address_line1: '', city: '', state: '', postal_code: '', country: 'India',
  });

  useEffect(() => {
    if (user) setProfile({ first_name: user.first_name || '', last_name: user.last_name || '', phone: user.phone || '' });
    authAPI.addresses().then(({ data }) => setAddresses(data.results || data));
  }, [user]);

  const saveProfile = async () => {
    await authAPI.updateProfile(profile);
    alert('Profile updated');
  };

  const addAddress = async () => {
    await authAPI.createAddress({ ...newAddr, address_type: 'both', is_default: addresses.length === 0 });
    const { data } = await authAPI.addresses();
    setAddresses(data.results || data);
    setNewAddr({ full_name: '', phone: '', address_line1: '', city: '', state: '', postal_code: '', country: 'India' });
  };

  const deleteAddress = async (id) => {
    await authAPI.deleteAddress(id);
    setAddresses((prev) => prev.filter((a) => a.id !== id));
  };

  return (
    <Container maxWidth="md" sx={{ py: 4 }}>
      <Typography variant="h4" fontWeight={700} gutterBottom>Profile</Typography>
      <Grid container spacing={3}>
        <Grid size={{ xs: 12 }}>
          <Paper sx={{ p: 3 }}>
            <Typography variant="h6" gutterBottom>Personal Information</Typography>
            <Typography color="text.secondary" sx={{ mb: 2 }}>{user?.email}</Typography>
            <Box sx={{ display: 'flex', gap: 2, mb: 2 }}>
              <TextField fullWidth label="First Name" value={profile.first_name}
                onChange={(e) => setProfile({ ...profile, first_name: e.target.value })} />
              <TextField fullWidth label="Last Name" value={profile.last_name}
                onChange={(e) => setProfile({ ...profile, last_name: e.target.value })} />
            </Box>
            <TextField fullWidth label="Phone" sx={{ mb: 2 }} value={profile.phone}
              onChange={(e) => setProfile({ ...profile, phone: e.target.value })} />
            <Button variant="contained" onClick={saveProfile}>Save Profile</Button>
          </Paper>
        </Grid>
        <Grid size={{ xs: 12 }}>
          <Paper sx={{ p: 3 }}>
            <Typography variant="h6" gutterBottom>Addresses</Typography>
            {addresses.map((a) => (
              <Box key={a.id} sx={{ display: 'flex', justifyContent: 'space-between', py: 1, borderBottom: '1px solid #eee' }}>
                <Typography>{a.full_name} - {a.address_line1}, {a.city}, {a.state} {a.postal_code}</Typography>
                <IconButton size="small" color="error" onClick={() => deleteAddress(a.id)}><Delete /></IconButton>
              </Box>
            ))}
            <Typography variant="subtitle2" sx={{ mt: 3, mb: 2 }}>Add New Address</Typography>
            <Grid container spacing={2}>
              <Grid size={{ xs: 6 }}><TextField fullWidth size="small" label="Full Name" value={newAddr.full_name}
                onChange={(e) => setNewAddr({ ...newAddr, full_name: e.target.value })} /></Grid>
              <Grid size={{ xs: 6 }}><TextField fullWidth size="small" label="Phone" value={newAddr.phone}
                onChange={(e) => setNewAddr({ ...newAddr, phone: e.target.value })} /></Grid>
              <Grid size={{ xs: 12 }}><TextField fullWidth size="small" label="Address" value={newAddr.address_line1}
                onChange={(e) => setNewAddr({ ...newAddr, address_line1: e.target.value })} /></Grid>
              <Grid size={{ xs: 4 }}><TextField fullWidth size="small" label="City" value={newAddr.city}
                onChange={(e) => setNewAddr({ ...newAddr, city: e.target.value })} /></Grid>
              <Grid size={{ xs: 4 }}><TextField fullWidth size="small" label="State" value={newAddr.state}
                onChange={(e) => setNewAddr({ ...newAddr, state: e.target.value })} /></Grid>
              <Grid size={{ xs: 4 }}><TextField fullWidth size="small" label="Postal Code" value={newAddr.postal_code}
                onChange={(e) => setNewAddr({ ...newAddr, postal_code: e.target.value })} /></Grid>
            </Grid>
            <Button variant="outlined" sx={{ mt: 2 }} onClick={addAddress}>Add Address</Button>
          </Paper>
        </Grid>
      </Grid>
    </Container>
  );
}
