const RAZORPAY_SCRIPT = 'https://checkout.razorpay.com/v1/checkout.js';

let razorpayScriptPromise = null;

export function loadRazorpayScript() {
  if (window.Razorpay) {
    return Promise.resolve(window.Razorpay);
  }
  if (!razorpayScriptPromise) {
    razorpayScriptPromise = new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = RAZORPAY_SCRIPT;
      script.async = true;
      script.onload = () => resolve(window.Razorpay);
      script.onerror = () => reject(new Error('Failed to load Razorpay checkout.'));
      document.body.appendChild(script);
    });
  }
  return razorpayScriptPromise;
}

/**
 * Open Razorpay Checkout modal and resolve when payment is verified on backend.
 */
export function openRazorpayCheckout({ paymentData, orderNumber, onVerify }) {
  if (paymentData.mock) {
    return onVerify({
      razorpay_order_id: paymentData.razorpay_order_id,
      razorpay_payment_id: `pay_mock_${Date.now()}`,
      razorpay_signature: 'mock_signature',
      order_number: orderNumber,
    });
  }

  return loadRazorpayScript().then((Razorpay) => new Promise((resolve, reject) => {
    const options = {
      key: paymentData.key_id,
      amount: paymentData.amount,
      currency: paymentData.currency,
      name: 'AI Commerce',
      description: `Order ${orderNumber}`,
      order_id: paymentData.razorpay_order_id,
      prefill: paymentData.prefill || {},
      theme: { color: '#FF6B35' },
      handler: async (response) => {
        try {
          const result = await onVerify({
            razorpay_order_id: response.razorpay_order_id,
            razorpay_payment_id: response.razorpay_payment_id,
            razorpay_signature: response.razorpay_signature,
            order_number: orderNumber,
          });
          resolve(result);
        } catch (err) {
          reject(err);
        }
      },
      modal: {
        ondismiss: () => reject(new Error('Payment cancelled by user.')),
      },
    };

    const rzp = new Razorpay(options);
    rzp.on('payment.failed', (res) => {
      reject(new Error(res.error?.description || 'Payment failed.'));
    });
    rzp.open();
  }));
}
