import { useState, useEffect, useRef } from 'react';
import {
  Dialog, DialogTitle, DialogContent, DialogActions, TextField, Button, MenuItem,
  FormControlLabel, Switch, Box, Typography, IconButton,
} from '@mui/material';
import { CloudUpload, Close } from '@mui/icons-material';

const emptyForm = {
  name: '',
  description: '',
  price: '',
  discounted_price: '',
  stock: '',
  sku: '',
  category: '',
  tags: '',
  is_active: true,
};

const imageSrc = (url) => {
  if (!url) return '';
  if (url.startsWith('http')) return url;
  return url.startsWith('/') ? url : `/${url}`;
};

export default function ProductFormDialog({
  open,
  onClose,
  onSave,
  product,
  categories,
  saving = false,
}) {
  const isEdit = Boolean(product);
  const fileInputRef = useRef(null);

  const [fields, setFields] = useState(emptyForm);
  const [pendingImages, setPendingImages] = useState([]);

  useEffect(() => {
    if (open) {
      setFields(
        product
          ? {
              name: product.name || '',
              description: product.description || '',
              price: product.price ?? '',
              discounted_price: product.discounted_price ?? '',
              stock: product.stock ?? '',
              sku: product.sku || '',
              category: product.category ?? '',
              tags: product.tags || '',
              is_active: product.is_active ?? true,
            }
          : emptyForm,
      );
      setPendingImages([]);
    }
  }, [open, product]);

  const handleChange = (key) => (e) => {
    const value = key === 'is_active' ? e.target.checked : e.target.value;
    setFields((prev) => ({ ...prev, [key]: value }));
  };

  const handleFileSelect = (e) => {
    const files = Array.from(e.target.files || []);
    const newImages = files.map((file) => ({
      file,
      preview: URL.createObjectURL(file),
    }));
    setPendingImages((prev) => [...prev, ...newImages]);
    e.target.value = '';
  };

  const removePendingImage = (index) => {
    setPendingImages((prev) => {
      const next = [...prev];
      URL.revokeObjectURL(next[index].preview);
      next.splice(index, 1);
      return next;
    });
  };

  const handleSubmit = () => {
    const payload = {
      name: fields.name,
      description: fields.description,
      price: Number(fields.price),
      stock: Number(fields.stock),
      category: Number(fields.category),
      tags: fields.tags,
      is_active: fields.is_active,
    };
    if (fields.discounted_price !== '' && fields.discounted_price != null) {
      payload.discounted_price = Number(fields.discounted_price);
    } else if (isEdit) {
      payload.discounted_price = null;
    }
    if (!isEdit) {
      payload.sku = fields.sku;
    }
    onSave(payload, pendingImages.map((img) => img.file));
  };

  const existingImages = product?.images || [];

  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
      <DialogTitle>{isEdit ? 'Edit Product' : 'Add Product'}</DialogTitle>
      <DialogContent>
        <TextField
          fullWidth label="Name" sx={{ mt: 1, mb: 2 }} required
          value={fields.name} onChange={handleChange('name')}
        />
        <TextField
          fullWidth multiline rows={3} label="Description" sx={{ mb: 2 }} required
          value={fields.description} onChange={handleChange('description')}
        />
        <TextField
          fullWidth label="SKU" sx={{ mb: 2 }} required disabled={isEdit}
          value={fields.sku} onChange={handleChange('sku')}
          helperText={isEdit ? 'SKU cannot be changed' : ''}
        />
        <TextField
          fullWidth label="Price (₹)" type="number" sx={{ mb: 2 }} required
          value={fields.price} onChange={handleChange('price')}
        />
        <TextField
          fullWidth label="Discounted Price (₹)" type="number" sx={{ mb: 2 }}
          value={fields.discounted_price} onChange={handleChange('discounted_price')}
          helperText="Leave empty for no discount"
        />
        <TextField
          fullWidth label="Stock" type="number" sx={{ mb: 2 }} required
          value={fields.stock} onChange={handleChange('stock')}
        />
        <TextField
          fullWidth select label="Category" sx={{ mb: 2 }} required
          value={fields.category} onChange={handleChange('category')}
        >
          {categories.map((c) => (
            <MenuItem key={c.id} value={c.id}>{c.name}</MenuItem>
          ))}
        </TextField>
        <TextField
          fullWidth label="Tags" sx={{ mb: 2 }}
          value={fields.tags} onChange={handleChange('tags')}
          helperText="Comma-separated, e.g. gaming,laptop"
        />
        {isEdit && (
          <FormControlLabel
            control={<Switch checked={fields.is_active} onChange={handleChange('is_active')} />}
            label="Product active"
            sx={{ mb: 2 }}
          />
        )}

        <Typography variant="subtitle2" fontWeight={600} gutterBottom>
          Product Images
        </Typography>

        {existingImages.length > 0 && (
          <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', mb: 2 }}>
            {existingImages.map((img) => (
              <Box key={img.id} sx={{ position: 'relative' }}>
                <Box
                  component="img"
                  src={imageSrc(img.image)}
                  alt={img.alt_text || 'Product'}
                  sx={{ width: 72, height: 72, objectFit: 'cover', borderRadius: 1, border: '1px solid #ddd' }}
                />
                {img.is_primary && (
                  <Typography variant="caption" sx={{ display: 'block', textAlign: 'center', color: 'primary.main' }}>
                    Primary
                  </Typography>
                )}
              </Box>
            ))}
          </Box>
        )}

        {pendingImages.length > 0 && (
          <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', mb: 2 }}>
            {pendingImages.map((img, index) => (
              <Box key={img.preview} sx={{ position: 'relative' }}>
                <Box
                  component="img"
                  src={img.preview}
                  alt="Upload preview"
                  sx={{ width: 72, height: 72, objectFit: 'cover', borderRadius: 1, border: '2px solid', borderColor: 'primary.main' }}
                />
                <IconButton
                  size="small"
                  onClick={() => removePendingImage(index)}
                  sx={{ position: 'absolute', top: -8, right: -8, bgcolor: 'white', boxShadow: 1, '&:hover': { bgcolor: 'grey.100' } }}
                >
                  <Close fontSize="small" />
                </IconButton>
                {index === 0 && existingImages.length === 0 && (
                  <Typography variant="caption" sx={{ display: 'block', textAlign: 'center', color: 'primary.main' }}>
                    Primary
                  </Typography>
                )}
              </Box>
            ))}
          </Box>
        )}

        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          multiple
          hidden
          onChange={handleFileSelect}
        />
        <Button
          variant="outlined"
          startIcon={<CloudUpload />}
          onClick={() => fileInputRef.current?.click()}
          fullWidth
          sx={{ mb: 1 }}
        >
          {pendingImages.length ? 'Add More Images' : 'Upload Images'}
        </Button>
        <Typography variant="caption" color="text.secondary">
          JPG, PNG or WebP. First new image is set as primary if none exists.
        </Typography>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose} disabled={saving}>Cancel</Button>
        <Button variant="contained" onClick={handleSubmit} disabled={saving}>
          {saving ? 'Saving...' : isEdit ? 'Save Changes' : 'Create'}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
