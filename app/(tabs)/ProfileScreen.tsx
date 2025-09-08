import React from 'react';
import { View, Text, StyleSheet, Image } from 'react-native';
import { useUser } from '../UserContext';
import { Ionicons } from '@expo/vector-icons';

const ORANGE = '#FC8019';

const ProfileScreen = () => {
  const { user } = useUser();

  if (!user) {
    return (
      <View style={styles.container}>
        <Text style={styles.noUser}>No user data found.</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.profileCard}>
        <View style={styles.avatarWrapper}>
          <Ionicons name="person-circle" size={90} color={ORANGE} />
        </View>
        <Text style={styles.name}>{user.fullName || 'User Name'}</Text>
        <Text style={styles.email}>{user.email}</Text>
        <View style={styles.infoRow}>
          <Ionicons name="business-outline" size={20} color={ORANGE} style={styles.infoIcon} />
          <Text style={styles.infoLabel}>Branch ID:</Text>
          <Text style={styles.infoValue}>{user.branchId}</Text>
        </View>
        {user.phone && (
          <View style={styles.infoRow}>
            <Ionicons name="call-outline" size={20} color={ORANGE} style={styles.infoIcon} />
            <Text style={styles.infoLabel}>Phone:</Text>
            <Text style={styles.infoValue}>{user.phone}</Text>
          </View>
        )}
        {user.employeeId && (
          <View style={styles.infoRow}>
            <Ionicons name="id-card-outline" size={20} color={ORANGE} style={styles.infoIcon} />
            <Text style={styles.infoLabel}>Employee ID:</Text>
            <Text style={styles.infoValue}>{user.employeeId}</Text>
          </View>
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
  },
  profileCard: {
    width: '100%',
    maxWidth: 370,
    backgroundColor: '#FFF3E0',
    borderRadius: 18,
    padding: 28,
    alignItems: 'center',
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 6,
  },
  avatarWrapper: {
    marginBottom: 16,
  },
  name: {
    fontSize: 24,
    fontWeight: 'bold',
    color: ORANGE,
    marginBottom: 6,
  },
  email: {
    fontSize: 16,
    color: '#555',
    marginBottom: 18,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
  },
  infoIcon: {
    marginRight: 8,
  },
  infoLabel: {
    fontSize: 16,
    color: '#333',
    fontWeight: '500',
    marginRight: 4,
  },
  infoValue: {
    fontSize: 16,
    color: '#444',
    fontWeight: '400',
  },
  noUser: {
    fontSize: 18,
    color: '#888',
    alignSelf: 'center',
    marginTop: 40,
  },
});

export default ProfileScreen;
