import React, { useEffect } from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import CartScreen from './CartScreen';
import OrderConfirmationScreen from './OrderConfirmationScreen';

export type CartStackParamList = {
  CartMain: undefined;
  OrderConfirmation: {
    order: {
      cart: any[];
      itemAmount: number;
      cgstAmount: number;
      sgstAmount: number;
      total: number;
      orderId: string;
      qrValue: string;
      orderTime: string;
      branchId: number;
      cafeteriaId: number;
    };
  } | undefined;
};

const CartStack = createNativeStackNavigator<CartStackParamList>();

export default function CartStackNavigator() {
  return (
    <CartStack.Navigator 
      initialRouteName="CartMain" 
      screenOptions={{ headerShown: false }}
    >
      <CartStack.Screen name="CartMain" component={CartScreen} />
      <CartStack.Screen name="OrderConfirmation" component={OrderConfirmationScreen} />
    </CartStack.Navigator>
  );
}
