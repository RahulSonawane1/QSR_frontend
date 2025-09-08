import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, FlatList, Alert, Image, SafeAreaView, ScrollView } from 'react-native';
import { useCart } from './CartContext';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from './AppNavigator';
import AsyncStorage from '@react-native-async-storage/async-storage';
import API_BASE_URL from '../constants/api';
import { useUser } from './UserContext';
import { useRazorpay } from '../hooks/useRazorpay';
import paymentService from '../services/paymentService';
import RazorpayWebView from '../components/RazorpayWebView';

const ORANGE = '#FC8019';



export default function CartScreen() {
  const { cart, increment, decrement, remove, clearCart } = useCart() as any;
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { user } = useUser();
  const { initiatePayment } = useRazorpay();
  const [cafeteriaId, setCafeteriaId] = React.useState<number>(1);
  const [isProcessingPayment, setIsProcessingPayment] = useState(false);
  const [paymentData, setPaymentData] = useState<any>(null);
  const [showWebView, setShowWebView] = useState(false);
  const [currentOrderId, setCurrentOrderId] = useState<string | null>(null);
const [currentOrderDetails, setCurrentOrderDetails] = useState<any>(null);

  // Get cafeteria ID from AsyncStorage on component mount
  React.useEffect(() => {
    const getCafeteriaId = async () => {
      try {
        const storedCafeteriaId = await AsyncStorage.getItem('currentCafeteriaId');
        if (storedCafeteriaId) {
          setCafeteriaId(parseInt(storedCafeteriaId));
        }
      } catch (error) {
        // console.log('Error getting cafeteria ID:', error);
      }
    };
    getCafeteriaId();
  }, []);

  // Calculate bill details
  const getPriceNumber = (price: string | number) => {
    if (typeof price === 'number') return price;
    return parseFloat(price.replace(/[^\d.]/g, ''));
  };
  const itemAmount = cart.reduce((sum: number, item: any) => sum + getPriceNumber(item.price) * item.quantity, 0);
  const cgstAmount = cart.reduce((sum: number, item: any) => sum + getPriceNumber(item.price) * item.quantity * 0.18, 0);
  const sgstAmount = cart.reduce((sum: number, item: any) => sum + getPriceNumber(item.price) * item.quantity * 0.12, 0);
  const total = itemAmount + cgstAmount + sgstAmount;

  const handlePlaceOrder = async () => {
    // console.log('Place order button pressed');
    setIsProcessingPayment(true);
    
    try {
      setIsProcessingPayment(true);
      
      // Get JWT token from AsyncStorage
      const token = await AsyncStorage.getItem('jwtToken');
      if (!token) {
        Alert.alert('Authentication Error', 'You are not logged in. Please log in again.');
        return;
      }

      // Generate a unique QR value using timestamp
      const qrValue = `QR-${Date.now()}`;
      const orderTime = new Date().toLocaleString('en-IN', {
        timeZone: 'Asia/Kolkata',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit'
      });
      
      const order = {
        cart: [...cart],
        itemAmount,
        cgstAmount,
        sgstAmount,
        total,
        qrValue,
        orderTime,
        branchId: user?.branchId || 1,
        cafeteriaId,
        userEmail: user?.email || 'unknown@company.com',
        userName: user?.fullName || 'Unknown User',
        employeeId: user?.employeeId || '',
      };

      // Instead of creating order in DB, get orderId and details for payment only
      const orderResponse = await fetch(`${API_BASE_URL}/api/orders`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify(order),
      });

      if (!orderResponse.ok) {
        const errorData = await orderResponse.json();
        Alert.alert('Order Failed', errorData.message || 'Failed to initiate order.');
        return;
      }

      const orderResult = await orderResponse.json();
      const orderForPayment = orderResult.order;
      setCurrentOrderId(orderForPayment.orderId);

      // Initiate payment
      try {
        const userDetails = {
          name: user?.fullName || 'User',
          email: user?.email || 'user@example.com',
          contact: '9999999999'
        };

        // console.log('Initiating payment for order:', orderForPayment.orderId, 'Amount:', total);
        
        const paymentResult = await initiatePayment(
          total,
          orderForPayment.orderId,
          userDetails
        );

        // console.log('Payment result:', paymentResult);
        
        // Set payment data and show modal
        setPaymentData(paymentResult.paymentData);
        setShowWebView(true);
        // Save order details for confirm
        setCurrentOrderDetails(orderForPayment);
      } catch (paymentError: any) {
        console.error('Payment error:', paymentError);
        Alert.alert('Payment Error', paymentError.message || 'Payment failed. Please try again.');
      }
    } catch (error: any) {
      console.error('Error placing order:', error);
      
      // More detailed error handling
      let errorMessage = 'An unexpected error occurred. Please try again.';
      if (error.message) {
        errorMessage = error.message;
      } else if (error.toString().includes('Network request failed')) {
        errorMessage = 'Network error. Please check if the server is running and try again.';
      } else if (error.toString().includes('fetch')) {
        errorMessage = 'Connection error. Please check your network connection.';
      }
      
      Alert.alert('Order Error', errorMessage);
    } finally {
      setIsProcessingPayment(false);
    }
  };

  const handlePaymentSuccess = async (response: any) => {
    try {
      // console.log('Payment success:', response);
      if (!currentOrderDetails) {
        Alert.alert('Order Error', 'Order details missing after payment.');
        return;
      }
      // console.log('Calling /api/orders/confirm with:', currentOrderDetails, response.razorpay_payment_id);
      // Confirm order in DB after payment
      const confirmRes = await fetch(`${API_BASE_URL}/api/orders/confirm`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ order: currentOrderDetails, payment_id: response.razorpay_payment_id })
      });
      // console.log('Received response from /api/orders/confirm:', confirmRes.status);
      const confirmData = await confirmRes.json();
      // console.log('Response JSON:', confirmData);
      if (!confirmRes.ok) {
        Alert.alert('Order Failed', confirmData.message || 'Failed to confirm order.');
        return;
      }
      clearCart();
      navigation.navigate('OrderConfirmation', { order: confirmData.order });
    } catch (error) {
      console.error('Order confirmation error:', error);
      Alert.alert('Order Error', 'Could not save order after payment.');
    } finally {
      setIsProcessingPayment(false);
    }
  };

  const handlePaymentFailure = (error: any) => {
    console.error('Payment failed:', error);
    Alert.alert('Payment Failed', error.description || 'Payment was unsuccessful');
    setIsProcessingPayment(false);
  };

  const closePaymentModal = () => {
    setShowWebView(false);
    setPaymentData(null);
    setIsProcessingPayment(false);
  };

  return (
    <SafeAreaView style={styles.container}>
      {/* Modern Header */}
      <View style={styles.modernHeader}>
        <View style={styles.headerContent}>
          <View style={styles.headerLeft}>
            <Ionicons name="bag-handle" size={24} color="#fff" />
            <Text style={styles.headerTitle}>Your Cart</Text>
          </View>
          {cart.length > 0 && (
            <TouchableOpacity onPress={clearCart} style={styles.clearCartBtn}>
              <Ionicons name="trash-outline" size={18} color="#FFFFFF" />
              <Text style={styles.clearCartText}>Clear</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>

      <ScrollView style={styles.scrollContainer} showsVerticalScrollIndicator={false}>
        {/* Cart Items Section */}
        {cart.length > 0 ? (
          <View style={styles.itemsSection}>
            <Text style={styles.sectionTitle}>Items ({cart.length})</Text>
            <FlatList
              data={cart}
              keyExtractor={item => item.name}
              scrollEnabled={false}
              renderItem={({ item }) => (
                <View style={styles.modernItemCard}>
                  <Image source={{ uri: item.image }} style={styles.modernItemImage} />
                  <View style={styles.itemDetails}>
                    <Text style={styles.modernItemName} numberOfLines={2}>{item.name}</Text>

                    
                    <View style={styles.quantityControls}>
                      <TouchableOpacity 
                        style={[styles.quantityBtn, item.quantity === 1 && styles.quantityBtnDisabled]} 
                        onPress={() => decrement(item.name)} 
                        disabled={item.quantity === 1}
                      >
                        <Ionicons name="remove" size={16} color={item.quantity === 1 ? '#ccc' : ORANGE} />
                      </TouchableOpacity>
                      <Text style={styles.quantityText}>{item.quantity}</Text>
                      <TouchableOpacity style={styles.quantityBtn} onPress={() => increment(item.name)}>
                        <Ionicons name="add" size={16} color={ORANGE} />
                      </TouchableOpacity>
                    </View>
                  </View>
                  
                  <View style={styles.itemActions}>
                    <Text style={styles.itemTotal}>₹{(getPriceNumber(item.price) * item.quantity).toFixed(2)}</Text>
                    <TouchableOpacity onPress={() => remove(item.name)} style={styles.modernRemoveBtn}>
                      <Ionicons name="close-circle" size={20} color="#ff4757" />
                    </TouchableOpacity>
                  </View>
                </View>
              )}
            />
          </View>
        ) : (
          <View style={styles.emptyState}>
            <Ionicons name="bag-outline" size={64} color="#ccc" />
            <Text style={styles.emptyTitle}>Your cart is empty</Text>
            <Text style={styles.emptySubtitle}>Add some delicious items to get started!</Text>
          </View>
        )}

        {/* Bill Summary */}
        {cart.length > 0 && (
          <View style={styles.modernBillBox}>
            <Text style={styles.billTitle}>Bill Summary</Text>
            <View style={styles.billDivider} />
            
            <View style={styles.billRow}>
              <Text style={styles.billLabel}>Item Total</Text>
              <Text style={styles.billValue}>₹{itemAmount.toFixed(2)}</Text>
            </View>
            <View style={styles.billRow}>
              <Text style={styles.billLabel}>CGST (18%)</Text>
              <Text style={styles.billValue}>₹{cgstAmount.toFixed(2)}</Text>
            </View>
            <View style={styles.billRow}>
              <Text style={styles.billLabel}>SGST (12%)</Text>
              <Text style={styles.billValue}>₹{sgstAmount.toFixed(2)}</Text>
            </View>
            
            <View style={styles.totalDivider} />
            <View style={styles.totalRow}>
              <Text style={styles.totalLabel}>Total Amount</Text>
              <Text style={styles.totalValue}>₹{total.toFixed(2)}</Text>
            </View>
          </View>
        )}
      </ScrollView>

      {/* Fixed Bottom Button */}
      {cart.length > 0 && (
        <View style={styles.bottomContainer}>
          <TouchableOpacity 
            style={[
              styles.modernOrderBtn, 
              (cart.length === 0 || isProcessingPayment) && styles.disabledBtn
            ]} 
            onPress={handlePlaceOrder} 
            disabled={cart.length === 0 || isProcessingPayment}
          >
            <View style={styles.orderBtnContent}>
              <Text style={styles.orderBtnText}>
                {isProcessingPayment ? 'Processing Payment...' : 'Pay & Place Order'}
              </Text>
              <Text style={styles.orderBtnSubtext}>₹{total.toFixed(2)}</Text>
            </View>
            {isProcessingPayment ? (
              <Ionicons name="hourglass" size={20} color="#fff" />
            ) : (
              <Ionicons name="card" size={20} color="#fff" />
            )}
          </TouchableOpacity>
        </View>
      )}

      {/* Razorpay WebView Modal */}
      {paymentData && (
        <RazorpayWebView
          visible={showWebView}
          paymentData={paymentData}
          onSuccess={handlePaymentSuccess}
          onFailure={handlePaymentFailure}
          onClose={closePaymentModal}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8f9fa',
  },
  modernHeader: {
    backgroundColor: ORANGE,
    paddingTop: 40,
    paddingBottom: 20,
    paddingHorizontal: 20,
    borderBottomLeftRadius: 20,
    borderBottomRightRadius: 20,
    shadowColor: ORANGE,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  headerContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  headerTitle: {
    color: '#fff',
    fontSize: 20,
    fontWeight: 'bold',
    marginLeft: 12,
    letterSpacing: 0.5,
  },
  clearCartBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.2)',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  clearCartText: {
    color: '#fff',
    fontWeight: '600',
    fontSize: 14,
    marginLeft: 4,
  },
  scrollContainer: {
    flex: 1,
  },
  itemsSection: {
    paddingHorizontal: 20,
    paddingTop: 20,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 16,
  },
  modernItemCard: {
    flexDirection: 'row',
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 6,
    marginBottom: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  modernItemImage: {
    width: 50,
    height: 50,
    borderRadius: 8,
    backgroundColor: '#f0f0f0',
  },
  itemDetails: {
    flex: 1,
    marginLeft: 12,
    justifyContent: 'space-between',
  },
  modernItemName: {
    fontSize: 15,
    fontWeight: 'bold',
    color: '#222',
    marginBottom: 2,
  },
  // itemPrice: {
  //   fontSize: 14,
  //   color: '#666',
  //   marginBottom: 8,
  // },
  quantityControls: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f8f9fa',
    borderRadius: 8,
    paddingHorizontal: 2,
    alignSelf: 'flex-start',
    marginBottom:8,
  },
  quantityBtn: {
    width: 22,
    height: 22,
    borderRadius: 6,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#fff',
    marginHorizontal: 2,
  },
  quantityBtnDisabled: {
    backgroundColor: '#f0f0f0',
  },
  quantityText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
    marginHorizontal: 12,
    minWidth: 20,
    textAlign: 'center',
  },
  itemActions: {
    alignItems: 'flex-end',
    justifyContent: 'space-between',
  },
  itemTotal: {
    fontSize: 16,
    fontWeight: 'bold',
    color: ORANGE,
    marginBottom: 4,
  },
  modernRemoveBtn: {
    padding: 4,
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 80,
    paddingHorizontal: 40,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#666',
    marginTop: 16,
    marginBottom: 8,
  },
  emptySubtitle: {
    fontSize: 16,
    color: '#888',
    textAlign: 'center',
    lineHeight: 22,
  },
  modernBillBox: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 20,
    marginHorizontal: 20,
    marginTop: 20,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  billTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 12,
  },
  billDivider: {
    height: 1,
    backgroundColor: '#f0f0f0',
    marginBottom: 16,
  },
  billRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  billLabel: {
    fontSize: 14,
    color: '#666',
  },
  billValue: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
  },
  totalDivider: {
    height: 1,
    backgroundColor: '#f0f0f0',
    marginVertical: 12,
  },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  totalLabel: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
  },
  totalValue: {
    fontSize: 16,
    fontWeight: 'bold',
    color: ORANGE,
  },
  bottomContainer: {
    backgroundColor: '#fff',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderTopWidth: 1,
    borderTopColor: '#f0f0f0',
  },
  modernOrderBtn: {
    backgroundColor: ORANGE,
    borderRadius: 16,
    paddingVertical: 12,
    paddingHorizontal: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    shadowColor: ORANGE,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 6,
  },
  disabledBtn: {
    backgroundColor: '#ccc',
    shadowOpacity: 0,
    elevation: 0,
  },
  orderBtnContent: {
    flex: 1,
  },
  orderBtnText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 2,
  },
  orderBtnSubtext: {
    color: '#fff',
    fontSize: 14,
    opacity: 0.9,
  },
});