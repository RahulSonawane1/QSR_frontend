import API_BASE_URL from '../constants/api';
import AsyncStorage from '@react-native-async-storage/async-storage';

export interface PaymentOrder {
  id: string;
  amount: number;
  currency: string;
  receipt: string;
}

export interface PaymentResponse {
  razorpay_payment_id: string;
  razorpay_order_id: string;
  razorpay_signature: string;
}

class PaymentService {
  private async getAuthToken(): Promise<string | null> {
    return await AsyncStorage.getItem('jwtToken');
  }

  async createPaymentOrder(amount: number, receipt: string): Promise<PaymentOrder> {
    const token = await this.getAuthToken();
    
    const response = await fetch(`${API_BASE_URL}/api/payments/create-order`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`,
      },
      body: JSON.stringify({
        amount,
        currency: 'INR',
        receipt,
      }),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.message || 'Failed to create payment order');
    }

    const result = await response.json();
    return result.order;
  }

  async verifyPayment(
    paymentResponse: PaymentResponse,
    orderId: string
  ): Promise<any> {
    const token = await this.getAuthToken();
    
    const response = await fetch(`${API_BASE_URL}/api/payments/verify`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`,
      },
      body: JSON.stringify({
        razorpay_order_id: paymentResponse.razorpay_order_id,
        razorpay_payment_id: paymentResponse.razorpay_payment_id,
        razorpay_signature: paymentResponse.razorpay_signature,
        order_id: orderId,
      }),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.message || 'Payment verification failed');
    }

    const result = await response.json();
    return result;
  }
}

export default new PaymentService();
