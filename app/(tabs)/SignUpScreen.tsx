import React, { useState, useEffect } from 'react';
import { View, TextInput, StyleSheet, Image, TouchableOpacity, Text, KeyboardAvoidingView, Platform, Dimensions, Alert } from 'react-native';
import { Picker } from '@react-native-picker/picker';
import { ThemedText } from '@/components/ThemedText';
import { ThemedView } from '@/components/ThemedView';
import API_BASE_URL from '../../constants/api';
// import { branches } from '../../constants/branches';
import { useUser } from '../UserContext';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { RootStackParamList } from '../AppNavigator';
console.log('API_BASE_URL:', API_BASE_URL);

const { width } = Dimensions.get('window');

// Define types for custom data
interface CustomBranch {
  id: number;
  name: string;
}

export default function SignUpScreen({ goToLogin }: { goToLogin: () => void }) {
  const [fullName, setFullName] = useState('');
  const [employeeId, setEmployeeId] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [branch, setBranch] = useState('');
  const [loading, setLoading] = useState(false);
  const [allBranches, setAllBranches] = useState<CustomBranch[]>([]);
  const { setUser } = useUser();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();

  useEffect(() => {
    const fetchBranches = async () => {
      try {
        const res = await fetch(`${API_BASE_URL}/api/menu/branches`, {
          method: 'GET',
          headers: { 'Content-Type': 'application/json' },
        });
        const data = await res.json();
        if (data.success && Array.isArray(data.branches)) {
          setAllBranches(data.branches);
          if (!branch && data.branches.length > 0) {
            setBranch(data.branches[0].name);
          }
        } else {
          setAllBranches([]);
          Alert.alert('Error', 'Failed to fetch branches from server.');
        }
      } catch (error) {
        setAllBranches([]);
        Alert.alert('Error', 'Failed to fetch branches');
      }
    };
    fetchBranches();
  }, []);

  const validateEmail = (email: string) => /\S+@\S+\.\S+/.test(email);
  const validatePhone = (phone: string) => /^\d{10}$/.test(phone);
  const validatePassword = (password: string) => /^(?=.*\d).{8,}$/.test(password);
  const validateFullName = (name: string) => /^[A-Za-z ]+$/.test(name);

  const handleSignUp = async () => {
    if (!fullName || !employeeId || !email || !phone || !password || !confirmPassword || !branch) {
      Alert.alert('Error', 'Please fill all fields.');
      return;
    }
    if (!validateFullName(fullName)) {
      Alert.alert('Error', 'Full Name should only contain letters and spaces.');
      return;
    }
    if (!validateEmail(email)) {
      Alert.alert('Error', 'Please enter a valid email address.');
      return;
    }
    if (!validatePhone(phone)) {
      Alert.alert('Error', 'Phone number must be 10 digits.');
      return;
    }
    if (!validatePassword(password)) {
      Alert.alert('Error', 'Password must be at least 8 characters and contain a number.');
      return;
    }
    if (password !== confirmPassword) {
      Alert.alert('Error', 'Passwords do not match.');
      return;
    }
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE_URL}/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fullName, employeeId, email, phone, password, branch }),
      });
      const data = await res.json();
      if (data.success) {
        const selectedBranch = allBranches.find(b => b.name === branch);
        setUser({
          fullName,
          email,
          branchId: selectedBranch ? selectedBranch.id : 1,
        });
        navigation.navigate('CafeteriaList');
        return;
      } else {
        Alert.alert('Error', data.message || 'Registration failed.');
      }
    } catch (err) {
      console.log('SignUp fetch error:', err);
      Alert.alert('Error', 'Could not connect to server.');
    } finally {
      setLoading(false);
    }
  };

  return (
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
        <ThemedText type="title" style={styles.signupTitle}>Sign Up</ThemedText>
        <TextInput
          style={styles.input}
          placeholder="Full Name"
          placeholderTextColor="#888"
          value={fullName}
          onChangeText={setFullName}
        />
        <TextInput
          style={styles.input}
          placeholder="Employee ID"
          placeholderTextColor="#888"
          value={employeeId}
          onChangeText={setEmployeeId}
        />
        <TextInput
          style={styles.input}
          placeholder="Email"
          placeholderTextColor="#888"
          value={email}
          onChangeText={setEmail}
          keyboardType="email-address"
          autoCapitalize="none"
        />
        <TextInput
          style={styles.input}
          placeholder="Phone Number"
          placeholderTextColor="#888"
          value={phone}
          onChangeText={setPhone}
          keyboardType="phone-pad"
        />
        <TextInput
          style={styles.input}
          placeholder="Password"
          placeholderTextColor="#888"
          value={password}
          onChangeText={setPassword}
          secureTextEntry
        />
        <TextInput
          style={styles.input}
          placeholder="Confirm Password"
          placeholderTextColor="#888"
          value={confirmPassword}
          onChangeText={setConfirmPassword}
          secureTextEntry
        />
        <View style={styles.pickerContainer}>
          <Picker
            selectedValue={branch}
            onValueChange={setBranch}
            style={styles.picker}
            itemStyle={styles.pickerItem}
          >
            {allBranches.map((b) => (
              <Picker.Item label={b.name} value={b.name} key={b.name} />
            ))}
          </Picker>
        </View>
        <TouchableOpacity style={styles.button} onPress={handleSignUp} disabled={loading}>
          <Text style={styles.buttonText}>{loading ? 'Registering...' : 'Sign Up'}</Text>
        </TouchableOpacity>
      </ThemedView>
      <TouchableOpacity onPress={goToLogin} style={styles.linkContainer}>
        <Text style={styles.linkText}>Already have an account? Login</Text>
      </TouchableOpacity>
    </KeyboardAvoidingView>
  );
}

const CARD_WIDTH = width * 0.85;
const CARD_MIN_HEIGHT = 480;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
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
  signupTitle: {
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
  pickerContainer: {
    width: '100%',
    borderColor: '#ddd',
    borderWidth: 1,
    borderRadius: 6,
    marginBottom: 16,
    backgroundColor: '#fafbfc',
    overflow: 'hidden',
    height: 54, 
    justifyContent: 'center',
  },
  picker: {
    width: '100%',
    height: 54, 
    backgroundColor: '#fafbfc',
  },
  pickerItem: {
    fontSize: 17, 
    color: '#222',
    height: 54, 
    paddingVertical: 12,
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
}); 