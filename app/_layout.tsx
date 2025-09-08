import React from 'react';
import AppNavigator from './AppNavigator';
import TabNavigator from './TabNavigator';
import { CartProvider } from './CartContext';
import { UserProvider, useUser } from './UserContext';

function AppContent() {
  const { user } = useUser();
  
  // Show login flow if user is not authenticated, tab navigator if logged in
  return user ? <TabNavigator /> : <AppNavigator />;
}

export default function RootLayout() {
  return (
    <UserProvider>
      <CartProvider>
        <AppContent />
      </CartProvider>
    </UserProvider>
  );
}
