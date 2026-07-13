import {
  Chart as ChartJS, CategoryScale, LinearScale, PointElement, LineElement,
  BarElement, Title, Tooltip, Legend, ArcElement,
} from 'chart.js';
import { Line, Bar, Doughnut } from 'react-chartjs-2';
import { Box, Paper, Typography } from '@mui/material';

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, BarElement, Title, Tooltip, Legend, ArcElement);

export function RevenueChart({ data }) {
  if (!data?.length) return <Typography color="text.secondary">No data available</Typography>;

  const chartData = {
    labels: data.map((d) => d.date),
    datasets: [{
      label: 'Revenue (₹)',
      data: data.map((d) => d.revenue),
      borderColor: '#FF6B35',
      backgroundColor: 'rgba(255, 107, 53, 0.1)',
      fill: true,
      tension: 0.4,
    }],
  };

  return (
    <Paper sx={{ p: 3 }}>
      <Typography variant="h6" gutterBottom>Revenue Trend</Typography>
      <Box sx={{ height: 300 }}>
        <Line data={chartData} options={{ responsive: true, maintainAspectRatio: false }} />
      </Box>
    </Paper>
  );
}

export function TopProductsChart({ data }) {
  if (!data?.length) return <Typography color="text.secondary">No data available</Typography>;

  const chartData = {
    labels: data.map((d) => d.product__name?.slice(0, 20) || 'Product'),
    datasets: [{
      label: 'Revenue (₹)',
      data: data.map((d) => d.revenue),
      backgroundColor: ['#FF6B35', '#004E89', '#2ECC71', '#F39C12', '#9B59B6', '#1ABC9C', '#E74C3C', '#3498DB'],
    }],
  };

  return (
    <Paper sx={{ p: 3 }}>
      <Typography variant="h6" gutterBottom>Top Products</Typography>
      <Box sx={{ height: 300 }}>
        <Bar data={chartData} options={{ responsive: true, maintainAspectRatio: false, indexAxis: 'y' }} />
      </Box>
    </Paper>
  );
}

export function CategoryChart({ data }) {
  if (!data?.length) return null;

  const chartData = {
    labels: data.map((d) => d.product__category__name || 'Other'),
    datasets: [{
      data: data.map((d) => d.revenue),
      backgroundColor: ['#FF6B35', '#004E89', '#2ECC71', '#F39C12', '#9B59B6'],
    }],
  };

  return (
    <Paper sx={{ p: 3 }}>
      <Typography variant="h6" gutterBottom>Sales by Category</Typography>
      <Box sx={{ height: 280, display: 'flex', justifyContent: 'center' }}>
        <Doughnut data={chartData} options={{ responsive: true, maintainAspectRatio: false }} />
      </Box>
    </Paper>
  );
}

export function SalesForecastChart({ forecast }) {
  if (!forecast?.length) return null;

  const chartData = {
    labels: forecast.map((d) => d.date),
    datasets: [{
      label: 'Predicted Revenue',
      data: forecast.map((d) => d.predicted_revenue),
      borderColor: '#004E89',
      borderDash: [5, 5],
      fill: false,
    }],
  };

  return (
    <Paper sx={{ p: 3 }}>
      <Typography variant="h6" gutterBottom>AI Sales Forecast</Typography>
      <Box sx={{ height: 300 }}>
        <Line data={chartData} options={{ responsive: true, maintainAspectRatio: false }} />
      </Box>
    </Paper>
  );
}
