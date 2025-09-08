import { useState } from 'react';
import paymentService from '../services/paymentService';

export interface PaymentResponse {
  razorpay_payment_id: string;
  razorpay_order_id: string;
  razorpay_signature: string;
}

export interface PaymentData {
  key: string;
  amount: number;
  currency: string;
  name: string;
  description: string;
  order_id: string;
  prefill: {
    name: string;
    email: string;
    contact: string;
  };
  theme: {
    color: string;
  };
  method?: {
    netbanking?: boolean;
    card?: boolean;
    upi?: boolean;
    wallet?: boolean;
    paylater?: boolean;
  };
  config?: {
    display?: {
      blocks?: any;
      hide?: any[];
      sequence?: string[];
      preferences?: {
        show_default_blocks?: boolean;
      };
    };
  };
}

export const useRazorpay = () => {
  const [paymentData, setPaymentData] = useState<PaymentData | null>(null);
  const [showWebView, setShowWebView] = useState(false);

  const initiatePayment = async (
    amount: number,
    orderId: string,
    userDetails: { name: string; email: string; contact: string }
  ): Promise<{ showPaymentModal: () => void; paymentData: PaymentData }> => {
    try {
      // Create payment order on server
      const paymentOrder = await paymentService.createPaymentOrder(amount, orderId);
      
      const data: PaymentData = {
        key: 'rzp_test_70W1agMGcBzcJY',
        amount: paymentOrder.amount,
        currency: paymentOrder.currency,
        name: 'QSR Food App',
        description: `Payment for Order ${orderId}`,
        order_id: paymentOrder.id,
        prefill: userDetails,
        theme: {
          color: '#FC8019',
        },
        method: {
          netbanking: true,
          card: true,
          upi: true,
          wallet: true,
          paylater: true
        },
        config: {
          display: {
            blocks: {
              utib: {
                name: 'Pay using Axis Bank',
                instruments: [
                  { method: 'upi' },
                  { method: 'card' },
                  { method: 'netbanking' },
                  { method: 'wallet' }
                ]
              },
              other: {
                name: 'Other Payment modes',
                instruments: [
                  { method: 'upi' },
                  { method: 'card' },
                  { method: 'netbanking' },
                  { method: 'wallet' }
                ]
              }
            },
            hide: [
              // No methods hidden
            ],
            sequence: ['block.utib', 'block.other'],
            preferences: {
              show_default_blocks: true
            }
          }
        }
      };

      setPaymentData(data);
      
      return {
        showPaymentModal: () => setShowWebView(true),
        paymentData: data
      };
    } catch (error: any) {
      throw new Error(error.message || 'Failed to initiate payment');
    }
  };

  const closePaymentModal = () => {
    setShowWebView(false);
  };

  return {
    initiatePayment,
    paymentData,
    showWebView,
    closePaymentModal,
  };
};
