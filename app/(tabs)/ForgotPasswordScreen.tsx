import React, { useState } from 'react';
import { View, TextInput, StyleSheet, TouchableOpacity, Text, KeyboardAvoidingView, Platform, Alert } from 'react-native';
import { ThemedText } from '@/components/ThemedText';
import { ThemedView } from '@/components/ThemedView';
import API_BASE_URL from '../../constants/api';

export default function ForgotPasswordScreen({ goToLogin }: { goToLogin: () => void }) {
  const [employeeId, setEmployeeId] = useState('');
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const handleForgotPassword = async () => {
    if (!employeeId) {
      Alert.alert('Error', 'Please enter your Employee ID.');
      return;
    }
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE_URL}/forgot-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ employeeId }),
      });
      
      setSubmitted(true);
    } catch (err) {
      setSubmitted(true);
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ThemedView style={styles.card}>
        <ThemedText type="title" style={styles.title}>Forgot Password</ThemedText>
        {submitted ? (
          <Text style={styles.infoText}>
            If the Employee ID exists, you will receive password reset instructions shortly.
          </Text>
        ) : (
          <>
            <TextInput
              style={styles.input}
              placeholder="Employee ID"
              placeholderTextColor="#888"
              value={employeeId}
              onChangeText={setEmployeeId}
              autoCapitalize="none"
            />
            <TouchableOpacity style={styles.button} onPress={handleForgotPassword} disabled={loading}>
              <Text style={styles.buttonText}>{loading ? 'Submitting...' : 'Submit'}</Text>
            </TouchableOpacity>
          </>
        )}
        <TouchableOpacity onPress={goToLogin} style={styles.linkContainer}>
          <Text style={styles.linkText}>Back to Login</Text>
        </TouchableOpacity>
      </ThemedView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  card: {
    width: '85%',
    minHeight: 260,
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 28,
    elevation: 4,
    alignItems: 'center',
  },
  title: {
    fontSize: 26,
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
    marginBottom: 8,
  },
  buttonText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 16,
  },
  infoText: {
    color: '#222',
    fontSize: 16,
    textAlign: 'center',
    marginBottom: 16,
  },
  linkContainer: {
    alignItems: 'center',
    marginTop: 8,
  },
  linkText: {
    color: '#FC8019',
    fontSize: 15,
    fontWeight: 'bold',
    textDecorationLine: 'underline',
  },
}); 