import React, { useEffect, useState, useContext } from 'react';
import { View, Text, FlatList, StyleSheet, Image, TouchableOpacity, Animated, SafeAreaView } from 'react-native';
import { useIsFocused } from '@react-navigation/native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useUser } from '../UserContext';
import QRCode from 'react-native-qrcode-svg';
import { Ionicons } from '@expo/vector-icons';
import API_BASE_URL from '../../constants/api';

const ORANGE = '#FC8019';

// Expandable Order Card Component
const ExpandableOrderCard = ({ item, branchNameMap, cafeteriaNameMap }: { item: any, branchNameMap: Record<number, string>, cafeteriaNameMap: Record<number, string> }) => {
  console.log('Order card cart:', item.cart);
  const [expanded, setExpanded] = useState(false);
  const [animation] = useState(new Animated.Value(0));

  const toggleExpanded = () => {
    const toValue = expanded ? 0 : 1;
    Animated.timing(animation, {
      toValue,
      duration: 300,
      useNativeDriver: false,
    }).start();
    setExpanded(!expanded);
  };

  const animatedHeight = animation.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 300], // Reduced height for better fit
  });

  const rotateIcon = animation.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '180deg'],
  });

  // Format date
  const formatDate = (orderTime: any) => {
    if (!orderTime) return 'Date not available';
    let date: Date;
    if (typeof orderTime === 'string' && orderTime.endsWith('Z')) {
      // ISO string with UTC
      date = new Date(orderTime);
    } else if (typeof orderTime === 'string') {
      // Treat as UTC if no timezone info
      date = new Date(orderTime + 'Z');
    } else if (typeof orderTime === 'number') {
      date = new Date(orderTime);
    } else if (orderTime instanceof Date) {
      date = orderTime;
    } else {
      return 'Date not available';
    }
    if (isNaN(date.getTime())) return orderTime;
    return date.toLocaleString('en-IN', {
      timeZone: 'Asia/Kolkata',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false
    });
  };

  // Get items summary in quantity×name format, each on new line
  const getItemsSummaryLines = () => {
    if (!item.cart || item.cart.length === 0) return ['No items'];
    return item.cart.map((cartItem: any) => `${cartItem.quantity}×${cartItem.name}`);
  };

  // Get items names summary
  const getItemsNamesSummary = () => {
    if (!item.cart || item.cart.length === 0) return 'No items';
    const itemNames = item.cart.map((cartItem: any) => cartItem.name);
    if (itemNames.length <= 2) {
      return itemNames.join(', ');
    }
    return `${itemNames.slice(0, 2).join(', ')} +${itemNames.length - 2} more`;
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'Pending':
        return '#FF9800';
      case 'Preparing':
        return '#8BC34A';
      case 'Ready':
        return '#03A9F4';
      case 'Delivered':
        return '#4CAF50';
      default:
        return '#000';
    }
  };

  const capitalizeStatus = (status: string) => {
    return status.charAt(0).toUpperCase() + status.slice(1);
  };

  return (
    <View style={styles.orderCard}>
      {/* Compact Summary */}
      <TouchableOpacity onPress={toggleExpanded} style={styles.orderSummary}>
        <View style={styles.orderHeader}>
          <View style={styles.orderIdContainer}>
            <Text style={styles.orderIdText}>{item.orderId?.toString()}</Text>
            <Text style={styles.orderDate}>{formatDate(item.orderTime)?.toString()}</Text>
          </View>
          <View style={styles.statusBadge}>
            <Text style={[styles.statusText, { color: getStatusColor(item.orderStatus) }]}>{capitalizeStatus(item.orderStatus)}</Text>
          </View>
          <Animated.View style={{ transform: [{ rotate: rotateIcon }] }}>
            <Ionicons name="chevron-down" size={24} color={ORANGE} />
          </Animated.View>
        </View>
        
        <View style={styles.orderInfo}>
          <View style={styles.infoItem}>
            {item.cart && item.cart[0] && item.cart[0].image ? (
              <Image
                source={{ uri: item.cart[0].image }}
                style={{ width: 36, height: 36, borderRadius: 8, backgroundColor: '#eee' }}
                resizeMode="cover"
              />
            ) : (
              <View style={{ width: 36, height: 36 }} />
            )}
            <View style={{ marginLeft: 6 }}>
              {getItemsSummaryLines().map((line: string, idx: number) => (
                <Text key={idx} style={styles.infoText}>{line}</Text>
              ))}
            </View>
          </View>
        </View>
        
        <View style={styles.totalContainer}>
          <Text style={styles.totalAmount}>₹{item.total?.toFixed(2)}</Text>
        </View>
      </TouchableOpacity>

      {/* Expandable Details */}
      {expanded && (
        <View style={styles.detailsContainer}>
          <View style={styles.customerInfo}>
            <Text style={styles.sectionTitle}>Order Details</Text>
            <Text style={styles.detailText}>Cafeteria: {cafeteriaNameMap[item.cafeteriaId] || `Cafeteria ${item.cafeteriaId}`}</Text>
          </View>

          <View style={styles.qrAndItemsContainer}>
            <View style={styles.qrCodeSection}>
              {item.orderId && <QRCode value={`${API_BASE_URL}/order-details.html?orderId=${item.orderId}`} size={80} />}
            </View>
            <View style={styles.itemsSection}>
              <Text style={styles.sectionTitle}>Order Items</Text>
              {item.cart && item.cart.length > 0 ? (
                item.cart.map((cartItem: any, idx: number) => (
                  <View key={cartItem.name + '-' + idx} style={styles.itemRow}>
                    {cartItem.image && (
                      <View style={styles.itemImageWrapper}>
                        <Image source={{ uri: cartItem.image }} style={styles.itemImage} />
                      </View>
                    )}
                    <View style={styles.itemDetails}>
                      <Text style={styles.itemName}>{cartItem.name}</Text>
                      <Text style={styles.itemQty}>Qty: {cartItem.quantity}</Text>
                      <Text style={styles.itemPrice}>₹{Number(cartItem.price)?.toFixed(2)}</Text>
                    </View>
                  </View>
                ))
              ) : (
                <Text style={styles.noItems}>No items in this order.</Text>
              )}
            </View>
          </View>

          <View style={styles.billSummary}>
            <Text style={styles.sectionTitle}>Bill Summary</Text>
            <View style={styles.summaryRow}>
              <Text style={styles.summaryLabel}>Subtotal</Text>
              <Text style={styles.summaryValue}>₹{item.itemAmount?.toFixed(2)}</Text>
            </View>
            <View style={styles.summaryRow}>
              <Text style={styles.summaryLabel}>CGST (18%)</Text>
              <Text style={styles.summaryValue}>₹{item.cgstAmount?.toFixed(2)}</Text>
            </View>
            <View style={styles.summaryRow}>
              <Text style={styles.summaryLabel}>SGST (12%)</Text>
              <Text style={styles.summaryValue}>₹{item.sgstAmount?.toFixed(2)}</Text>
            </View>
            <View style={styles.totalRow}>
              <Text style={styles.totalLabel}>Total Amount</Text>
              <Text style={styles.totalValue}>₹{item.total?.toFixed(2)}</Text>
            </View>
          </View>
        </View>
      )}
    </View>
  );
};

const renderEmpty = () => (
  <View style={{ alignItems: 'center', marginTop: 32 }}>
    <Text style={{ color: '#888', fontSize: 16 }}>No orders found.</Text>
  </View>
);

const OrdersScreen = () => {
  const [branchNameMap, setBranchNameMap] = useState<Record<number, string>>({});
  const [cafeteriaNameMap, setCafeteriaNameMap] = useState<Record<number, string>>({});

  // Fetch all branches and cafeterias on mount
  useEffect(() => {
    const fetchNames = async () => {
      try {
        const branchRes = await fetch(`${API_BASE_URL}/api/menu/branches`);
        const branchData = await branchRes.json();
        if (branchData.success && Array.isArray(branchData.branches)) {
          const map: Record<number, string> = {};
          branchData.branches.forEach((b: any) => { map[b.id] = b.name; });
          setBranchNameMap(map);
        }
        const cafeRes = await fetch(`${API_BASE_URL}/api/menu/cafeterias`);
        const cafeData = await cafeRes.json();
        if (cafeData.success && Array.isArray(cafeData.cafeterias)) {
          const map: Record<number, string> = {};
          cafeData.cafeterias.forEach((c: any) => { map[c.id] = c.name; });
          setCafeteriaNameMap(map);
        }
      } catch (e) {
        setBranchNameMap({});
        setCafeteriaNameMap({});
      }
    };
    fetchNames();
  }, []);

  const { user } = useUser();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);

  const isFocused = useIsFocused();

  const fetchOrders = async () => {
    try {
      setLoading(true);
      const token = await AsyncStorage.getItem('jwtToken');
      if (!token) {
        setOrders([]);
        setLoading(false);
        return;
      }
      console.log('Fetching orders from:', `${API_BASE_URL}/orders/mine`);
      const res = await fetch(`${API_BASE_URL}/api/orders/mine`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });
      const data = await res.json();
      console.log('Orders API response:', data);
      if (data.success && Array.isArray(data.orders)) {
        setOrders(data.orders);
        console.log('Set orders state:', data.orders);
      } else {
        setOrders([]);
        console.log('No orders found or API error.');
      }
    } catch (e) {
      setOrders([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isFocused) {
      setLoading(true);
      fetchOrders();
    }
  }, [isFocused, user]);

  const renderItem = ({ item }: { item: any }) => (
    <ExpandableOrderCard item={item} branchNameMap={branchNameMap} cafeteriaNameMap={cafeteriaNameMap} />
  );

  return (
    <SafeAreaView style={styles.safeArea}>
      {/* Modern Full-Width Header */}
      <View style={styles.modernHeader}>
        <View style={styles.headerContent}>
          <View style={styles.headerLeft}>
            <Ionicons name="receipt-outline" size={24} color="#fff" />
            <Text style={styles.headerTitle}>Order History</Text>
          </View>
        </View>
      </View>
      {/* Order List Container */}
      <View style={styles.ordersContainer}>
        {loading ? <Text>Loading...</Text> : (
          orders.length === 0 ? (
            <Text style={styles.noOrders}>No orders found.</Text>
          ) : (
            <FlatList
              data={orders}
              renderItem={renderItem}
              keyExtractor={item => item.orderId || item.id?.toString()}
              contentContainerStyle={{ paddingBottom: 32 }}
              ListEmptyComponent={renderEmpty}
              refreshing={loading}
              onRefresh={fetchOrders}
            />
          )
        )}
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#f8f8f8',
  },
  modernHeader: {
    backgroundColor: ORANGE,
    paddingTop: 40,
    paddingBottom: 40,
    paddingHorizontal: 20,
    // No border radius for full-width effect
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
    marginLeft: 80,
    
  },
  headerTitle: {
    color: '#fff',
    fontSize: 20,
    fontWeight: 'bold',
    marginLeft: 12,
    letterSpacing: 0.5,
    
  },
  ordersContainer: {
    flex: 1,
    backgroundColor: '#fff',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    marginTop: -20,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.04,
    shadowRadius: 8,
    elevation: 2,
  },
  container: {
    flex: 1,
    backgroundColor: '#f8f8f8',
    padding: 16,
  },
  header: {
    fontSize: 28,
    fontWeight: 'bold',
    color: ORANGE,
    marginTop: 20,
    marginBottom: 16,
    alignSelf: 'center',
    letterSpacing: 0.5,
  },
  orderCard: {
    backgroundColor: '#fff',
    borderRadius: 16,
    marginBottom: 8,
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    overflow: 'hidden',
  },
  orderSummary: {
    paddingVertical: 4,
    paddingHorizontal: 14,
    minHeight: 48,
  },
  orderHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 1,
  },
  orderIdContainer: {
    flex: 1,
  },
  orderIdText: {
    fontSize: 14,
    fontWeight: 'bold',
    color: ORANGE,
    marginBottom: 2,
    letterSpacing: 0.5,
  },
  orderDate: {
    fontSize: 13,
    color: '#666',
    fontWeight: '500',
    marginBottom: 2,
  },
  orderInfo: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 2,
  },
  infoItem: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  infoText: {
    fontSize: 14,
    color: '#666',
    marginLeft: 6,
    fontWeight: '500',
  },
  totalContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  totalAmount: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#000',
    marginTop: 0,
  },
  statusBadge: {
    backgroundColor: '#e8f5e8',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
  },
  statusText: {
    fontSize: 12,
    color: '#28a745',
    fontWeight: 'bold',
  },
  expandableContent: {
    overflow: 'hidden',
    backgroundColor: '#f9f9f9',
  },
  detailsContainer: {
    padding: 16,
  },
  customerInfo: {
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 8,
  },
  detailText: {
    fontSize: 14,
    color: '#666',
    marginBottom: 4,
  },
  qrAndItemsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  qrCodeSection: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingRight: 16,
  },
  itemsSection: {
    flex: 1,
  },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
    backgroundColor: '#fff',
    padding: 10,
    borderRadius: 8,
  },
  itemImageWrapper: {
    width: 50,
    height: 50,
    borderRadius: 8,
    overflow: 'hidden',
    marginRight: 12,
    borderWidth: 1,
    borderColor: '#eee',
  },
  itemImage: {
    width: 50,
    height: 50,
    resizeMode: 'cover',
  },
  itemDetails: {
    flex: 1,
  },
  itemName: {
    fontWeight: 'bold',
    fontSize: 15,
    color: '#333',
    marginBottom: 2,
  },
  itemQty: {
    color: '#666',
    fontSize: 13,
  },
  itemPrice: {
    fontWeight: 'bold',
    color: ORANGE,
    fontSize: 16,
  },
  noItems: {
    color: '#888',
    fontSize: 15,
    textAlign: 'center',
    padding: 20,
  },
  billSummary: {
    backgroundColor: '#fff',
    padding: 12,
    borderRadius: 8,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginVertical: 4,
  },
  summaryLabel: {
    fontSize: 14,
    color: '#666',
  },
  summaryValue: {
    fontSize: 14,
    color: '#333',
    fontWeight: '500',
  },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 8,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#eee',
  },
  totalLabel: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
  },
  totalValue: {
    fontSize: 18,
    fontWeight: 'bold',
    color: ORANGE,
  },
  noOrders: {
    color: '#888',
    fontSize: 16,
    alignSelf: 'center',
    marginTop: 32,
    textAlign: 'center',
  },
});

export default OrdersScreen;