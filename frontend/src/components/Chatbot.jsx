import { useState } from 'react';
import {
  Fab, Dialog, DialogTitle, DialogContent, DialogActions, TextField,
  Button, Box, Typography, Paper, CircularProgress,
} from '@mui/material';
import { SmartToy, Send } from '@mui/icons-material';
import { aiAPI } from '../services/api';
import ProductCard from './ProductCard';

export default function Chatbot() {
  const [open, setOpen] = useState(false);
  const [message, setMessage] = useState('');
  const [messages, setMessages] = useState([
    { role: 'bot', text: 'Hi! I am your AI shopping assistant. Ask me about products, orders, or recommendations!' },
  ]);
  const [loading, setLoading] = useState(false);

  const sendMessage = async () => {
    if (!message.trim()) return;
    const userMsg = message;
    setMessage('');
    setMessages((prev) => [...prev, { role: 'user', text: userMsg }]);
    setLoading(true);
    try {
      const { data } = await aiAPI.chatbot(userMsg);
      setMessages((prev) => [...prev, {
        role: 'bot',
        text: data.message,
        products: data.data?.products,
        order: data.data?.order,
      }]);
    } catch {
      setMessages((prev) => [...prev, { role: 'bot', text: 'Sorry, I encountered an error. Please try again.' }]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <Fab
        color="primary"
        sx={{ position: 'fixed', bottom: 24, right: 24, zIndex: 1000 }}
        onClick={() => setOpen(true)}
      >
        <SmartToy />
      </Fab>

      <Dialog open={open} onClose={() => setOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <SmartToy color="primary" /> AI Shopping Assistant
        </DialogTitle>
        <DialogContent sx={{ minHeight: 400, display: 'flex', flexDirection: 'column' }}>
          <Box sx={{ flex: 1, overflow: 'auto', mb: 2 }}>
            {messages.map((msg, i) => (
              <Box key={i} sx={{ mb: 2, display: 'flex', justifyContent: msg.role === 'user' ? 'flex-end' : 'flex-start' }}>
                <Paper sx={{
                  p: 1.5, maxWidth: '80%',
                  bgcolor: msg.role === 'user' ? 'primary.main' : 'grey.100',
                  color: msg.role === 'user' ? 'white' : 'text.primary',
                }}>
                  <Typography variant="body2" sx={{ whiteSpace: 'pre-wrap' }}>{msg.text}</Typography>
                  {msg.products?.length > 0 && (
                    <Box sx={{ mt: 1, display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 1 }}>
                      {msg.products.slice(0, 2).map((p) => (
                        <ProductCard key={p.id} product={p} />
                      ))}
                    </Box>
                  )}
                </Paper>
              </Box>
            ))}
            {loading && <CircularProgress size={24} />}
          </Box>
          <Box sx={{ display: 'flex', gap: 1 }}>
            <TextField
              fullWidth size="small" placeholder="Ask me anything..."
              value={message} onChange={(e) => setMessage(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && sendMessage()}
            />
            <Button variant="contained" onClick={sendMessage} disabled={loading}>
              <Send />
            </Button>
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpen(false)}>Close</Button>
        </DialogActions>
      </Dialog>
    </>
  );
}
