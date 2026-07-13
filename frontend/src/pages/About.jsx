import { Container, Typography, Box } from '@mui/material';

export default function About() {
  return (
    <Container maxWidth="md" sx={{ py: 8 }}>
      <Typography variant="h3" fontWeight={700} gutterBottom>About AI Commerce</Typography>
      <Typography paragraph>
        AI Commerce is a next-generation eCommerce platform that combines the convenience of online shopping
        with the power of artificial intelligence. Our platform features smart product recommendations,
        natural language search, sentiment analysis of reviews, and predictive analytics for sellers.
      </Typography>
      <Typography variant="h5" gutterBottom sx={{ mt: 4 }}>Our AI Features</Typography>
      <Box component="ul" sx={{ pl: 3 }}>
        <li><Typography>Smart Product Recommendations based on browsing and purchase history</Typography></li>
        <li><Typography>Natural Language Search powered by TF-IDF and cosine similarity</Typography></li>
        <li><Typography>AI Shopping Assistant chatbot for instant help</Typography></li>
        <li><Typography>Review Sentiment Analysis using NLTK and TextBlob</Typography></li>
        <li><Typography>Sales Prediction Dashboard with scikit-learn ML pipeline</Typography></li>
      </Box>
    </Container>
  );
}
