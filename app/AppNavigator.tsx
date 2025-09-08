import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import LoginScreen from './(tabs)/LoginScreen';
import HomeScreen from './(tabs)/HomeScreen';
import MenuScreen from './(tabs)/MenuScreen';
import CartScreen from './CartScreen';
import OrderConfirmationScreen from './OrderConfirmationScreen';
import SignUpScreen from './(tabs)/SignUpScreen';
import ForgotPasswordScreen from './(tabs)/ForgotPasswordScreen';
import CafeteriaListScreen from './(tabs)/CafeteriaListScreen';
import AdminDashboard from './AdminDashboard';

export type RootStackParamList = {
  Login: undefined;
  Home: undefined;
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
  SignUp: undefined;
  ForgotPassword: undefined;
  AdminDashboard: undefined;
};

const Stack = createNativeStackNavigator<RootStackParamList>();

export default function AppNavigator() {
  return (
    <Stack.Navigator initialRouteName="Login" screenOptions={{ headerShown: false }}>
      <Stack.Screen name="Login" component={LoginScreen} />
      <Stack.Screen name="Home" component={HomeScreen} />
      <Stack.Screen name="CafeteriaList" component={CafeteriaListScreen} />
      <Stack.Screen name="Menu" component={MenuScreen} />
      <Stack.Screen name="Cart" component={CartScreen} />
      <Stack.Screen name="OrderConfirmation" component={OrderConfirmationScreen} />
      <Stack.Screen name="SignUp" component={(props: any) => (
        <SignUpScreen {...props} goToLogin={() => props.navigation.navigate('Login')} />
      )} />
      <Stack.Screen name="ForgotPassword" component={(props: any) => <ForgotPasswordScreen goToLogin={() => props.navigation.navigate('Login')} />} />
      <Stack.Screen name="AdminDashboard" component={AdminDashboard} />
    </Stack.Navigator>
  );
} 