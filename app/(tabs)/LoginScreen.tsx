import React, { useState, useEffect } from 'react';
import { View, TextInput, StyleSheet, Image, TouchableOpacity, Text, KeyboardAvoidingView, Platform, Dimensions, Alert, Linking, ImageBackground } from 'react-native';
import { ThemedText } from '@/components/ThemedText';
import { ThemedView } from '@/components/ThemedView';
import { ExternalLink } from '@/components/ExternalLink';
import API_BASE_URL from '../../constants/api';
// NOTE: For web links (not API), consider moving to a config file if needed
import AsyncStorage from '@react-native-async-storage/async-storage';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../AppNavigator';
import { branches } from '../../constants/branches';
import { useUser } from '../UserContext';

const { width, height } = Dimensions.get('window');

type Props = NativeStackScreenProps<RootStackParamList, 'Login'>;

export default function LoginScreen({ navigation }: Props) {
  const [employeeId, setEmployeeId] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [allBranches, setAllBranches] = useState(branches);
  const { setUser } = useUser();

  // Load custom branches from AsyncStorage and merge with static ones
  useEffect(() => {
    const loadCustomBranches = async () => {
      try {
        const storedBranches = await AsyncStorage.getItem('customBranches');
        if (storedBranches) {
          const customBranchesData = JSON.parse(storedBranches);
          
          // Merge custom branches with static ones
          const mergedBranches = [
            ...branches,
            ...customBranchesData.map((branch: any) => ({
              id: branch.id,
              name: branch.name,
            }))
          ];
          setAllBranches(mergedBranches);
        }
      } catch (error) {
        console.error('Error loading custom branches:', error);
      }
    };

    loadCustomBranches();
  }, []);

  const handleLogin = async () => {
    if (!employeeId || !password) {
      Alert.alert('Error', 'Please enter both Employee ID and password.');
      return;
    }
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE_URL}/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ employeeId, password }),
      });
      const data = await res.json();
      if (data.success) {
        // Save JWT token for authenticated requests
        if (data.token) {
          await AsyncStorage.setItem('jwtToken', data.token);
        }
        setUser({
          fullName: data.user.fullName,
          email: data.user.email,
          branchId: data.user.branchId, // Use backend-provided branchId
          employeeId: data.user.employeeId,
        });
        navigation.navigate('CafeteriaList');
        return;
      } else {
        Alert.alert('Login Failed', data.message || 'Invalid credentials.');
      }
    } catch (err) {
      console.log('Login fetch error:', err);
      Alert.alert('Error', 'Could not connect to server.');
    } finally {
      setLoading(false);
    }
  };

  const ORANGE = '#FC8019';

  return (
    <ImageBackground
      source={require('@/assets/images/back.jpeg')}
      style={styles.backgroundImage}
      resizeMode="cover"
    >
      <KeyboardAvoidingView
        style={styles.container}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View style={styles.logoContainer}>
          <Image
            source={require('@/assets/images/catalyst-logo.png')}
            style={styles.logo}
            resizeMode="contain"
          />
          <Text style={styles.tagline}>PARTNERING FOR SUSTAINABILITY</Text>
        </View>
        <ThemedView style={styles.card}>
          <ThemedText type="title" style={styles.loginTitle}>Login</ThemedText>
          <TextInput
            style={styles.input}
            placeholder="Employee ID"
            placeholderTextColor="#888"
            value={employeeId}
            onChangeText={setEmployeeId}
          />
          <TextInput
            style={styles.input}
            placeholder="Password"
            placeholderTextColor="#888"
            value={password}
            onChangeText={setPassword}
            secureTextEntry
          />
          <TouchableOpacity style={styles.button} onPress={handleLogin} disabled={loading}>
            <Text style={styles.buttonText}>{loading ? 'Logging in...' : 'Login'}</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.adminButton} onPress={() => navigation.navigate('AdminDashboard')}>
            <Text style={styles.adminButtonText}>Admin</Text>
          </TouchableOpacity>
        </ThemedView>
        {/* You can add navigation to SignUp and ForgotPassword screens here if you add them to the stack */}
        <TouchableOpacity onPress={() => navigation.navigate('SignUp')} style={styles.linkContainer}>
          <Text style={styles.linkText}>Don't have an account? Sign Up</Text>
        </TouchableOpacity>
        <TouchableOpacity onPress={() => navigation.navigate('ForgotPassword')} style={styles.linkContainer}>
          <Text style={styles.linkText}>Forgot Password?</Text>
        </TouchableOpacity>
        <TouchableOpacity onPress={() => {
          // TODO: Move reset password URL to config if needed
          Linking.openURL(`${API_BASE_URL.replace(':4000', ':3000')}/reset-password`);
        }} style={styles.linkContainer}>
          {/* <Text style={styles.linkText}>Open Reset Password Web Page</Text> */}
        </TouchableOpacity>
      </KeyboardAvoidingView>
    </ImageBackground>
  );
}

const CARD_WIDTH = width * 0.85;
const CARD_MIN_HEIGHT = 320;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  backgroundImage: {
    flex: 1,
    width: '100%',
    height: '100%',
  },
  logoContainer: {
    alignItems: 'center',
    marginBottom: 32,
    marginTop: 24,
  },
  logo: {
    width: 220,
    height: 60,
    marginBottom: 4,
  },
  tagline: {
    fontSize: 13,
    color: '#888',
    letterSpacing: 0.5,
    fontWeight: '500',
    marginBottom: 8,
  },
  card: {
    width: CARD_WIDTH,
    minHeight: CARD_MIN_HEIGHT,
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 28,
    boxShadow: '0px 2px 8px rgba(0,0,0,0.08)',
    elevation: 4,
    alignItems: 'center',
    marginBottom: 32,
  },
  loginTitle: {
    fontSize: 28,
    fontWeight: 'bold',
    marginBottom: 24,
    color: '#222',
    textAlign: 'center',
  },
  input: {
    width: '100%',
    height: 44,
    borderColor: '#ddd',
    borderWidth: 1,
    borderRadius: 6,
    paddingHorizontal: 14,
    marginBottom: 16,
    fontSize: 16,
    backgroundColor: '#fafbfc',
    color: '#222',
  },
  button: {
    width: '100%',
    height: 44,
    backgroundColor: '#FC8019',
    borderRadius: 6,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 8,
  },
  buttonText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 16,
  },
  footer: {
    position: 'absolute',
    bottom: 24,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
  },
  madeWith: {
    color: '#888',
    fontSize: 13,
  },
  visily: {
    color: '#6C6CE5',
    fontSize: 13,
    fontWeight: 'bold',
    marginLeft: 2,
  },
  linkContainer: {
    alignItems: 'center',
    marginTop: -24,
    marginBottom: 24,
  },
  linkText: {
    color: '#FC8019',
    fontSize: 15,
    fontWeight: 'bold',
    textDecorationLine: 'underline',
  },
  adminButton: {
    width: '100%',
    height: 44,
    backgroundColor: '#6C6CE5',
    borderRadius: 6,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 12,
  },
  adminButtonText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 16,
  },
}); 