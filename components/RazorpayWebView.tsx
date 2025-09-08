import React from 'react';
import { Modal, View, StyleSheet, TouchableOpacity, Text } from 'react-native';
import { WebView } from 'react-native-webview';
import { Ionicons } from '@expo/vector-icons';

interface RazorpayWebViewProps {
  visible: boolean;
  paymentData: {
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
  };
  onSuccess: (response: any) => void;
  onFailure: (error: any) => void;
  onClose: () => void;
}

const RazorpayWebView: React.FC<RazorpayWebViewProps> = ({
  visible,
  paymentData,
  onSuccess,
  onFailure,
  onClose,
}) => {
  const htmlContent = `
    <!DOCTYPE html>
    <html>
    <head>
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <script src="https://checkout.razorpay.com/v1/checkout.js"></script>
        <style>
          body {
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
            display: flex;
            justify-content: center;
            align-items: center;
            height: 100vh;
            margin: 0;
            background: #f8f9fa;
          }
          .container {
            text-align: center;
            padding: 20px;
          }
          .btn {
            background: #FC8019;
            color: white;
            border: none;
            padding: 12px 24px;
            border-radius: 8px;
            font-size: 16px;
            cursor: pointer;
          }
        </style>
    </head>
    <body>
        <div class="container">
            <h3>Complete Your Payment</h3>
            <button class="btn" onclick="startPayment()">Pay ₹${(paymentData.amount / 100).toFixed(2)}</button>
        </div>
        
        <script>
            function startPayment() {
                const options = ${JSON.stringify(paymentData)};
                
                // Add test mode specific configurations
                options.modal = {
                    backdropclose: false,
                    escape: false,
                    handleback: false,
                    confirm_close: true,
                    ondismiss: function() {
                        window.ReactNativeWebView.postMessage(JSON.stringify({
                            type: 'dismiss'
                        }));
                    }
                };
                
                options.handler = function(response) {
                    console.log('Payment Success:', response);
                    window.ReactNativeWebView.postMessage(JSON.stringify({
                        type: 'success',
                        data: response
                    }));
                };
                
                // Enhanced error handling for different payment methods
                options.retry = {
                    enabled: true,
                    max_count: 3
                };
                
                const rzp = new Razorpay(options);
                
                rzp.on('payment.failed', function(response) {
                    console.log('Payment Failed:', response.error);
                    
                    // Handle specific test mode errors
                    let errorMessage = response.error.description;
                    if (response.error.code === 'PAYMENT_ERROR') {
                        errorMessage = 'Payment failed. In test mode, use test card numbers or UPI for successful payments.';
                    }
                    
                    window.ReactNativeWebView.postMessage(JSON.stringify({
                        type: 'error',
                        data: {
                            ...response.error,
                            description: errorMessage
                        }
                    }));
                });
                
                rzp.open();
            }
            
            // Auto-start payment when page loads
            window.onload = function() {
                setTimeout(startPayment, 1000);
            };
        </script>
    </body>
    </html>
  `;

  const handleMessage = (event: any) => {
    try {
      const data = JSON.parse(event.nativeEvent.data);
      
      if (data.type === 'success') {
        onSuccess(data.data);
        onClose();
      } else if (data.type === 'error') {
        onFailure(data.data);
        onClose();
      } else if (data.type === 'dismiss') {
        onFailure({ description: 'Payment cancelled by user' });
        onClose();
      }
    } catch (error) {
      onFailure({ description: 'Payment processing error' });
      onClose();
    }
  };

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet">
      <View style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Payment</Text>
          <TouchableOpacity onPress={onClose} style={styles.closeButton}>
            <Ionicons name="close" size={24} color="#333" />
          </TouchableOpacity>
        </View>
        
        <WebView
          source={{ html: htmlContent }}
          onMessage={handleMessage}
          style={styles.webview}
          javaScriptEnabled={true}
          domStorageEnabled={true}
          startInLoadingState={true}
        />
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
    paddingTop: 50,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
  },
  closeButton: {
    padding: 4,
  },
  webview: {
    flex: 1,
  },
});

export default RazorpayWebView;
