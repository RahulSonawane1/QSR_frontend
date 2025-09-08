import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Alert, ScrollView, StatusBar } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useUser } from '../UserContext';
import { Ionicons } from '@expo/vector-icons';

const ORANGE = '#FC8019';
const LIGHT_GRAY = '#F5F5F5';
const DARK_GRAY = '#333333';
const MEDIUM_GRAY = '#666666';
const BORDER_COLOR = '#E8E8E8';

const AccountScreen = () => {
  const navigation = useNavigation<any>();
  const { user, setUser } = useUser();

  const handleLogout = () => {
    Alert.alert('Logout', 'Are you sure you want to logout?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Logout', style: 'destructive', onPress: () => {
        setUser(null);
        navigation.reset({ index: 0, routes: [{ name: 'Login' }] });
      } }
    ]);
  };

  const menuSections = [
    {
      title: 'Your Account',
      items: [
        {
          icon: 'person-outline',
          title: 'My Profile',
          subtitle: 'Manage your personal information',
          onPress: () => navigation.navigate('ProfileScreen'),
          color: ORANGE
        },
        {
          icon: 'location-outline',
          title: 'Addresses',
          subtitle: 'Manage delivery addresses',
          onPress: () => Alert.alert('Coming Soon', 'Address management coming soon!'),
          color: '#4CAF50'
        },
        {
          icon: 'card-outline',
          title: 'Payment Methods',
          subtitle: 'Manage payment options',
          onPress: () => Alert.alert('Coming Soon', 'Payment methods coming soon!'),
          color: '#2196F3'
        }
      ]
    },
    {
      title: 'Your Orders',
      items: [
        {
          icon: 'bag-outline',
          title: 'Your Orders',
          subtitle: 'Track, return, or buy things again',
          onPress: () => navigation.navigate('Orders'),
          color: '#FF9800'
        },
        {
          icon: 'cart-outline',
          title: 'Your Cart',
          subtitle: 'View items in your cart',
          onPress: () => navigation.navigate('Cart'),
          color: ORANGE
        },
        {
          icon: 'receipt-outline',
          title: 'Payment History',
          subtitle: 'View all your transactions',
          onPress: () => Alert.alert('Coming Soon', 'Payment history coming soon!'),
          color: '#9C27B0'
        }
      ]
    },
    {
      title: 'Support & Settings',
      items: [
        {
          icon: 'help-circle-outline',
          title: 'Help & Support',
          subtitle: 'Get help with your orders',
          onPress: () => Alert.alert('Help', 'Contact support at help@qsr.com'),
          color: '#607D8B'
        },
        {
          icon: 'settings-outline',
          title: 'Settings',
          subtitle: 'Notifications, privacy & more',
          onPress: () => Alert.alert('Coming Soon', 'Settings coming soon!'),
          color: '#795548'
        }
      ]
    }
  ];

  return (
    <View style={styles.container}>
      <StatusBar backgroundColor={ORANGE} barStyle="light-content" />
      
      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        {/* Header Section */}
        <View style={styles.headerSection}>
          <View style={styles.profileContainer}>
            <View style={styles.avatarContainer}>
              <Ionicons name="person" size={32} color="#fff" />
            </View>
            <View style={styles.profileInfo}>
              <Text style={styles.welcomeText}>Hello,</Text>
              <Text style={styles.userName}>{user?.fullName || 'Guest User'}</Text>
              <Text style={styles.userEmail}>{user?.email || 'guest@example.com'}</Text>
            </View>
          </View>
        </View>

        {/* Menu Sections */}
        {menuSections.map((section, sectionIndex) => (
          <View key={sectionIndex} style={styles.menuSection}>
            <Text style={styles.sectionTitle}>{section.title}</Text>
            <View style={styles.sectionContainer}>
              {section.items.map((item, itemIndex) => (
                <TouchableOpacity
                  key={itemIndex}
                  style={[
                    styles.menuItem,
                    itemIndex === section.items.length - 1 && styles.lastMenuItem
                  ]}
                  onPress={item.onPress}
                  activeOpacity={0.7}
                >
                  <View style={[styles.iconContainer, { backgroundColor: `${item.color}15` }]}>
                    <Ionicons name={item.icon as any} size={24} color={item.color} />
                  </View>
                  <View style={styles.menuItemContent}>
                    <Text style={styles.menuItemTitle}>{item.title}</Text>
                    <Text style={styles.menuItemSubtitle}>{item.subtitle}</Text>
                  </View>
                  <Ionicons name="chevron-forward" size={20} color={MEDIUM_GRAY} />
                </TouchableOpacity>
              ))}
            </View>
          </View>
        ))}

        {/* Logout Section */}
        <View style={styles.logoutSection}>
          <TouchableOpacity style={styles.logoutButton} onPress={handleLogout} activeOpacity={0.7}>
            <View style={styles.logoutIconContainer}>
              <Ionicons name="log-out-outline" size={24} color="#E53E3E" />
            </View>
            <Text style={styles.logoutText}>Sign Out</Text>
          </TouchableOpacity>
        </View>

        {/* Footer */}
        <View style={styles.footer}>
          <Text style={styles.footerText}>QSR App v1.0.0</Text>
          <Text style={styles.footerSubtext}>Made with ❤️ for great food experiences</Text>
        </View>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: LIGHT_GRAY,
  },
  scrollView: {
    flex: 1,
  },
  headerSection: {
    backgroundColor: ORANGE,
    paddingTop: 20,
    paddingBottom: 30,
    paddingHorizontal: 20,
    borderBottomLeftRadius: 25,
    borderBottomRightRadius: 25,
    elevation: 8,
    shadowColor: ORANGE,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
  },
  profileContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatarContainer: {
    width: 70,
    height: 70,
    borderRadius: 35,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 16,
    borderWidth: 3,
    borderColor: 'rgba(255, 255, 255, 0.3)',
  },
  profileInfo: {
    flex: 1,
  },
  welcomeText: {
    fontSize: 16,
    color: 'rgba(255, 255, 255, 0.9)',
    fontWeight: '400',
  },
  userName: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#fff',
    marginTop: 2,
  },
  userEmail: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.8)',
    marginTop: 2,
  },
  menuSection: {
    marginTop: 24,
    paddingHorizontal: 20,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: DARK_GRAY,
    marginBottom: 12,
    letterSpacing: 0.5,
  },
  sectionContainer: {
    backgroundColor: '#fff',
    borderRadius: 16,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 16,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: BORDER_COLOR,
  },
  lastMenuItem: {
    borderBottomWidth: 0,
  },
  iconContainer: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 16,
  },
  menuItemContent: {
    flex: 1,
  },
  menuItemTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: DARK_GRAY,
    marginBottom: 2,
  },
  menuItemSubtitle: {
    fontSize: 14,
    color: MEDIUM_GRAY,
    lineHeight: 18,
  },
  logoutSection: {
    paddingHorizontal: 20,
    marginTop: 24,
  },
  logoutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    paddingVertical: 16,
    paddingHorizontal: 16,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#FFE5E5',
    elevation: 1,
    shadowColor: '#E53E3E',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  logoutIconContainer: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#FFE5E5',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 16,
  },
  logoutText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#E53E3E',
    flex: 1,
  },
  footer: {
    alignItems: 'center',
    paddingVertical: 32,
    paddingHorizontal: 20,
  },
  footerText: {
    fontSize: 14,
    color: MEDIUM_GRAY,
    fontWeight: '500',
  },
  footerSubtext: {
    fontSize: 12,
    color: MEDIUM_GRAY,
    marginTop: 4,
    textAlign: 'center',
  },
});

export default AccountScreen;
