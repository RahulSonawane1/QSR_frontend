import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import CafeteriaListScreen from './(tabs)/CafeteriaListScreen';
import MenuScreen from './(tabs)/MenuScreen';
import CartScreen from './CartScreen';
import OrderConfirmationScreen from './OrderConfirmationScreen';

export type CafeteriaStackParamList = {
  CafeteriaList: undefined;
  Menu: { cafeteriaId: number } | undefined;
  Cart: undefined;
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

const CafeteriaStack = createNativeStackNavigator<CafeteriaStackParamList>();

export default function CafeteriaStackNavigator() {
  return (
    <CafeteriaStack.Navigator 
      initialRouteName="CafeteriaList" 
      screenOptions={{ headerShown: false }}
    >
      <CafeteriaStack.Screen name="CafeteriaList" component={CafeteriaListScreen} />
      <CafeteriaStack.Screen name="Menu" component={MenuScreen} />
      <CafeteriaStack.Screen name="Cart" component={CartScreen} />
      <CafeteriaStack.Screen name="OrderConfirmation" component={OrderConfirmationScreen} />
    </CafeteriaStack.Navigator>
  );
}
