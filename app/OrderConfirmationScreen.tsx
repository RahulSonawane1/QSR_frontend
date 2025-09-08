import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Image, ScrollView } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from './AppNavigator';
import { useCart } from './CartContext';
import QRCode from 'react-native-qrcode-svg';
import AsyncStorage from '@react-native-async-storage/async-storage';

const ORANGE = '#FC8019';

type Props = NativeStackScreenProps<RootStackParamList, 'OrderConfirmation'>;

export default function OrderConfirmationScreen({ navigation, route }: Props) {
  
  
  const order = route.params?.order;
  const cart = order?.cart || [];
  const itemAmount = order?.itemAmount || 0;
  const cgstAmount = order?.cgstAmount || 0;
  const sgstAmount = order?.sgstAmount || 0;
  const total = order?.total || 0;
  const orderId = order?.orderId || '';
  const qrValue = order?.qrValue || '';
  const branchId = order?.branchId || 1;
  const cafeteriaId = order?.cafeteriaId || 1;
  const orderTime = order?.orderTime || new Date().toLocaleString('en-IN', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit'
  });

  // Branch/cafeteria name logic
  const [branchName, setBranchName] = React.useState('');
  const [cafeteriaName, setCafeteriaName] = React.useState('');
  React.useEffect(() => {
    const loadNames = async () => {
      try {
        // Fetch branch name from backend
        const branchRes = await fetch(`${require('../constants/api').default}/api/menu/branches`);
        const branchData = await branchRes.json();
        let branchName = `Branch ${branchId}`;
        if (branchData.success && Array.isArray(branchData.branches)) {
          const branch = branchData.branches.find((b: any) => b.id === branchId);
          if (branch) branchName = branch.name;
        }
        setBranchName(branchName);
        // Fetch cafeteria name from backend
        const cafeRes = await fetch(`${require('../constants/api').default}/api/menu/cafeterias`);
        const cafeData = await cafeRes.json();
        let cafeteriaName = `Cafeteria ${cafeteriaId}`;
        if (cafeData.success && Array.isArray(cafeData.cafeterias)) {
          const cafeteria = cafeData.cafeterias.find((c: any) => c.id === cafeteriaId);
          if (cafeteria) cafeteriaName = cafeteria.name;
        }
        setCafeteriaName(cafeteriaName);
      } catch (e) {
        setBranchName(`Branch ${branchId}`);
        setCafeteriaName(`Cafeteria ${cafeteriaId}`);
      }
    };
    loadNames();
  }, [branchId, cafeteriaId]);

  return (
    <ScrollView contentContainerStyle={styles.container}>
  
      <Image source={require('@/assets/images/catalyst-logo.png')} style={styles.logoTop} resizeMode="contain" />
      <View style={styles.card}>
        <Text style={styles.title}>Order Confirmed!</Text>
     
        {qrValue ? (
          <QRCode value={qrValue} size={80} />
        ) : null}
        <Text style={styles.subtitle}>Thank you for your order.</Text>
        <Text style={styles.orderId}>Order ID: {orderId}</Text>
        <Text style={styles.orderTime}>Order Time: {orderTime}</Text>
        <Text style={styles.branchLabel}>Branch Name: {branchName}</Text>
        <Text style={styles.cafeteriaLabel}>Cafeteria Name: {cafeteriaName}</Text>
        <View style={styles.divider} />
        <Text style={styles.sectionTitle}>Order Details</Text>
        {cart.length === 0 ? (
          <Text style={styles.emptyText}>No items found.</Text>
        ) : (
          cart.map((item: any, idx: number) => (
            <View key={idx} style={styles.itemRow}>
              <Image source={{ uri: item.image }} style={styles.itemImage} />
              <View style={{ flex: 1 }}>
                <Text style={styles.itemName}>{item.name}</Text>
                <Text style={styles.itemQty}>Qty: {item.quantity}</Text>
              </View>
              <Text style={styles.itemPrice}>₹{
  (typeof item.price === 'number'
    ? item.price * item.quantity * 1.18
    : parseFloat(item.price.replace(/[^\d.]/g, '')) * item.quantity 
  ).toFixed(2)}
</Text>
            </View>
          ))
        )}
        <View style={styles.divider} />
        <View style={styles.summaryRow}><Text>Subtotal</Text><Text>₹{itemAmount.toFixed(2)}</Text></View>
        <View style={styles.summaryRow}><Text>CGST (18%)</Text><Text>₹{cgstAmount.toFixed(2)}</Text></View>
        <View style={styles.summaryRow}><Text>SGST (12%)</Text><Text>₹{sgstAmount.toFixed(2)}</Text></View>
        <View style={styles.summaryRow}><Text style={styles.totalLabel}>Total</Text><Text style={styles.totalLabel}>₹{total.toFixed(2)}</Text></View>
        <TouchableOpacity
          style={styles.button}
          onPress={() => {
            navigation.getParent()?.navigate('Cafeteria', {
              screen: 'Menu',
              params: { cafeteriaId },
            });
          }}
        >
          <Text style={styles.buttonText}>Back to Menu</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#fff',
    padding: 24,
  },
  logoTop: {
    width: 120,
    height: 60,
    marginBottom: 8,
    alignSelf: 'center',
  },
  card: {
    width: '100%',
    maxWidth: 400,
    backgroundColor: '#fff',
    borderRadius: 16,
    borderWidth: 2,
    borderColor: ORANGE,
    padding: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
    alignItems: 'center',
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: ORANGE,
    marginBottom: 8,
  },
  logo: {
    display: 'none', // Hide the old logo position
  },
  subtitle: {
    fontSize: 16,
    color: '#333',
    marginBottom: 12,
  },
  divider: {
    height: 1,
    backgroundColor: '#eee',
    alignSelf: 'stretch',
    marginVertical: 12,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#222',
    marginBottom: 8,
    alignSelf: 'flex-start',
  },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
    width: '100%',
  },
  itemImage: {
    width: 40,
    height: 40,
    borderRadius: 8,
    marginRight: 12,
  },
  itemName: {
    fontSize: 16,
    fontWeight: '500',
    color: '#333',
  },
  itemQty: {
    fontSize: 14,
    color: '#888',
  },
  itemPrice: {
    fontSize: 16,
    fontWeight: '600',
    color: ORANGE,
    marginLeft: 8,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    width: '100%',
    marginVertical: 2,
  },
  totalLabel: {
    fontSize: 18,
    fontWeight: 'bold',
    color: ORANGE,
  },
  button: {
    marginTop: 20,
    backgroundColor: ORANGE,
    paddingVertical: 12,
    paddingHorizontal: 32,
    borderRadius: 8,
    alignSelf: 'stretch',
  },
  buttonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
    textAlign: 'center',
  },
  emptyText: {
    color: '#888',
    fontStyle: 'italic',
    marginBottom: 8,
  },
  orderId: {
    fontSize: 16,
    fontWeight: 'bold',
    color: ORANGE,
    marginVertical: 8,
    textAlign: 'center',
  },
  orderTime: {
    fontSize: 14,
    color: '#666',
    marginVertical: 4,
    textAlign: 'center',
  },
  branchInfo: {
    fontSize: 14,
    color: '#666',
    marginVertical: 4,
    textAlign: 'center',
    fontWeight: '500',
  },
  branchLabel: {
    fontSize: 14,
    color: '#333',
    marginVertical: 2,
    textAlign: 'center',
    fontWeight: '600',
  },
  cafeteriaLabel: {
    fontSize: 14,
    color: '#333',
    marginVertical: 2,
    textAlign: 'center',
    fontWeight: '600',
    marginBottom: 8,
  },
}); 