import React, { useState, useEffect, useCallback } from 'react';
import { useIsFocused } from '@react-navigation/native';
import { View, Text, FlatList, TouchableOpacity, StyleSheet, TextInput, Dimensions, SafeAreaView, ScrollView, Image, RefreshControl, Alert } from 'react-native';
import API_BASE_URL from '../../constants/api';
import { Ionicons } from '@expo/vector-icons';
// import { allCafeterias, Cafeteria } from '../../constants/allCafeterias';
import { branches } from '../../constants/branches';
import { useUser } from '../UserContext';
import AsyncStorage from '@react-native-async-storage/async-storage';

const { width } = Dimensions.get('window');
const ORANGE = '#FC8019';

// Define types for custom data
interface CustomCafeteria {
  id: number;
  name: string;
  branchId: number;
  description?: string;
  image?: string;
  rating?: number;
  deliveryTime?: string;
  priceRange?: string;
  cuisine?: string;
  specialOffer?: string;
}

const fallbackImage = 'https://via.placeholder.com/300';

export default function CafeteriaListScreen({ navigation }: { navigation: any }) {
  const { user } = useUser();
  const [searchQuery, setSearchQuery] = useState('');
  const [allCafeterias, setAllCafeterias] = useState<any[]>([]);

  // Fetch allCafeterias from backend
  const isFocused = useIsFocused();
  const [refreshing, setRefreshing] = useState(false);

  const fetchCafeterias = useCallback(async () => {
    try {
      const res = await fetch(`${API_BASE_URL}/api/menu/cafeterias`, {
        method: 'GET',
        headers: { 'Content-Type': 'application/json' },
      });
      const data = await res.json();
      console.log('Fetched cafeterias:', data.cafeterias);
      if (data.success && Array.isArray(data.cafeterias)) {
        setAllCafeterias(data.cafeterias);
      } else {
        setAllCafeterias([]);
        Alert.alert('Error', 'Failed to fetch cafeterias from server.');
      }
    } catch (error) {
      setAllCafeterias([]);
      Alert.alert('Error', 'Failed to fetch cafeterias');
    } finally {
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    if (isFocused) {
      fetchCafeterias();
    }
  }, [isFocused, fetchCafeterias]);

  const [branchName, setBranchName] = useState('');
  const [allBranches, setAllBranches] = useState<any[]>([]);

  useEffect(() => {
    const fetchBranches = async () => {
      try {
        const res = await fetch(`${API_BASE_URL}/api/menu/branches`);
        const data = await res.json();
        if (data.success && Array.isArray(data.branches)) {
          setAllBranches(data.branches);
        } else {
          setAllBranches([]);
        }
      } catch (e) {
        setAllBranches([]);
      }
    };
    fetchBranches();
  }, []);

  useEffect(() => {
    if (user && allBranches.length > 0) {
      const branch = allBranches.find((b: any) => b.id === user.branchId);
      setBranchName(branch ? branch.name : `Branch ${user.branchId}`);
    }
  }, [user, allBranches]);

  

  if (!user) return null;

  console.log('User context:', user);
  const filteredCafeterias = allCafeterias
    .filter(c => c.branchId === user.branchId)
    .filter(c => c.name.toLowerCase().includes(searchQuery.toLowerCase()));
  console.log('Filtered cafeterias:', filteredCafeterias);

  return (
    <SafeAreaView style={styles.safeArea}>
       <ScrollView
         style={styles.container}
         showsVerticalScrollIndicator={false}
         refreshControl={
           <RefreshControl refreshing={refreshing} onRefresh={() => {
             setRefreshing(true);
             fetchCafeterias();
           }} />
         }
       >
        {/* Header with Gradient Effect */}
        <View style={styles.headerGradient}>
          <View style={styles.headerContent}>
            <Text style={styles.headerTitle}>🍽️ Choose Your Cafeteria</Text>
            <Text style={styles.headerSubtitle}>Discover delicious meals near you</Text>
          </View>
        </View>

        {/* Search Bar */}
        {/* <View style={styles.searchContainer}>
          <View style={styles.searchBar}>
            <Ionicons name="search" size={20} color="#888" style={styles.searchIcon} />
            <TextInput
              style={styles.searchInput}
              placeholder="Search allCafeterias..."
              placeholderTextColor="#888"
              value={searchQuery}
              onChangeText={setSearchQuery}
            />
            {searchQuery.length > 0 && (
              <TouchableOpacity onPress={() => setSearchQuery('')}>
                <Ionicons name="close-circle" size={20} color="#888" />
              </TouchableOpacity>
            )}
          </View>
        </View> */}

        {/* Stats Card */}
        <View style={styles.statsCard}>
          <View style={styles.statItem}>
            <Ionicons name="restaurant" size={18} color={ORANGE} />
            <Text style={styles.statNumber}>{filteredCafeterias.length}</Text>
            <Text style={styles.statLabel}>Available</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.statItem}>
            <Ionicons name="location" size={18} color={ORANGE} />
            <Text style={styles.statNumber}>{branchName || user.branchId}</Text>
            <Text style={styles.statLabel}>Your Branch</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.statItem}>
            <Ionicons name="time" size={18} color={ORANGE} />
            <Text style={styles.statNumber}>24/7</Text>
            <Text style={styles.statLabel}>Service</Text>
          </View>
        </View>

        {/* Cafeteria List */}
        <View style={styles.listContainer}>
          <Text style={styles.sectionTitle}>Available Cafeterias</Text>
          {filteredCafeterias.length === 0 ? (
            <View style={styles.emptyState}>
              <Ionicons name="restaurant-outline" size={64} color="#ccc" />
              <Text style={styles.emptyTitle}>No allCafeterias found</Text>
              <Text style={styles.emptySubtitle}>
                {searchQuery ? 'Try a different search term' : 'No allCafeterias available in your branch'}
              </Text>
            </View>
          ) : (
            <FlatList
              data={filteredCafeterias}
              keyExtractor={item => item.id.toString()}
              scrollEnabled={false}
              showsVerticalScrollIndicator={false}
              renderItem={({ item, index }) => (
                <TouchableOpacity
                  style={[styles.modernCard, { marginTop: index === 0 ? 0 : 16 }]}
                  activeOpacity={0.9}
                  onPress={async () => {
  await AsyncStorage.setItem('currentCafeteriaId', item.id.toString());
  await AsyncStorage.setItem('currentCafeteriaName', item.name);
  // Save branch name to AsyncStorage as well
  if (item.branchId) {
    // Import branches list at the top of the file:
    // import { branches } from '../../constants/branches';
    const branch = branches.find(b => b.id === item.branchId);
    if (branch) {
      await AsyncStorage.setItem('currentBranchName', branch.name);
    }
  }
  navigation.navigate('Menu', { cafeteriaId: item.id });
}}
                >
                  {/* Card Image with Overlay Content */}
                  <View style={styles.imageContainer}>
                    <Image
                      source={{ uri: (item.imageUrl && item.imageUrl.length > 0) ? item.imageUrl : fallbackImage }}
                      style={styles.cardImage}
                      resizeMode="cover"
                    />
                    {/* Overlay gradient */}
                    <View style={styles.imageOverlay} />
                    
                    {/* Top badges */}
                    <View style={styles.topBadges}>
                      <View style={styles.statusBadge}>
                        <View style={styles.statusDot} />
                        <Text style={styles.statusText}>OPEN</Text>
                      </View>
                    </View>

                    {/* Bottom overlay content */}
                    <View style={styles.overlayContent}>
                      <Text style={styles.overlayTitle} numberOfLines={1}>{item.name}</Text>
                      <Text style={styles.overlayTagline} numberOfLines={2}>
                        Fresh meals • Quick service • Quality ingredients
                      </Text>
                    </View>
                  </View>
                </TouchableOpacity>
              )}
            />
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#f8f9fa',
  },
  container: {
    flex: 1,
  },
  headerGradient: {
    backgroundColor: ORANGE,
    paddingTop: 40,
    paddingBottom: 20,
    paddingHorizontal: 20,
    borderBottomLeftRadius: 20,
    borderBottomRightRadius: 20,
    shadowColor: ORANGE,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3,
    shadowRadius: 16,
    elevation: 8,
  },
  headerContent: {
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#fff',
    textAlign: 'center',
    marginBottom: 4,
    letterSpacing: 0.5,
    fontStyle: 'italic',
  },
  headerSubtitle: {
    fontSize: 14,
    color: '#fff',
    opacity: 0.9,
    textAlign: 'center',
    
  },
  searchContainer: {
    paddingHorizontal: 20,
    marginTop: -15,
    marginBottom: 20,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    borderRadius: 16,
    paddingHorizontal: 16,
    paddingVertical: 12,
    shadowColor: ORANGE,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 5,
  },
  searchIcon: {
    marginRight: 12,
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
    color: '#333',
  },
  statsCard: {
    flexDirection: 'row',
    backgroundColor: '#fff',
    marginHorizontal: 20,
    borderRadius: 16,
    paddingVertical: 10,
    marginBottom: 18,
    marginTop:16,
    shadowColor: ORANGE,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
  },
  statItem: {
    flex: 1,
    alignItems: 'center',
  },
  statDivider: {
    width: 1,
    backgroundColor: '#f0f0f0',
    marginVertical: 8,
  },
  statNumber: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
    marginTop: 8,
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 12,
    color: '#888',
    textAlign: 'center',
  },
  listContainer: {
    paddingHorizontal: 20,
    paddingBottom: 30,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 10,
  },
  // Modern card styles
  modernCard: {
    backgroundColor: '#fff',
    borderRadius: 16,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 6,
  },
  imageContainer: {
    position: 'relative',
    height: 180,
  },
  cardImage: {
    width: '100%',
    height: '100%',
  },
  imageOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.2)',
  },
  topBadges: {
    position: 'absolute',
    top: 12,
    left: 12,
    right: 12,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  offerBadge: {
    backgroundColor: '#FF6B6B',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  offerText: {
    color: '#fff',
    fontSize: 10,
    fontWeight: 'bold',
  },
  statusBadge: {
    backgroundColor: 'rgba(255,255,255,0.9)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    flexDirection: 'row',
    alignItems: 'center',
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#4CAF50',
    marginRight: 4,
  },
  statusText: {
    color: '#333',
    fontSize: 10,
    fontWeight: '600',
  },
  priceTag: {
    position: 'absolute',
    bottom: 12,
    left: 12,
    backgroundColor: 'rgba(255,255,255,0.95)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
  },
  priceText: {
    color: '#333',
    fontSize: 14,
    fontWeight: 'bold',
  },
  overlayContent: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: 'rgba(0,0,0,0.6)',
    padding: 16,
  },
  overlayTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 4,
  },
  overlayTagline: {
    fontSize: 13,
    color: '#fff',
    opacity: 0.9,
    lineHeight: 18,
  },
  modernCardContent: {
    padding: 16,
  },
  cardTitleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 4,
  },
  modernCafeteriaName: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#222',
    marginBottom: 8,
  },
  simpleTagline: {
    fontSize: 14,
    color: '#666',
    lineHeight: 20,
  },
  ratingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8F9FA',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  ratingText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#333',
    marginLeft: 2,
  },
  cuisineType: {
    fontSize: 12,
    color: ORANGE,
    fontWeight: '600',
    marginBottom: 6,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  modernDescription: {
    fontSize: 14,
    color: '#666',
    lineHeight: 20,
    marginBottom: 12,
  },
  bottomInfo: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  deliveryInfo: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  deliveryText: {
    fontSize: 12,
    color: '#666',
    marginLeft: 4,
  },
  offerInfo: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  offerInfoText: {
    fontSize: 12,
    color: ORANGE,
    fontWeight: '600',
    marginLeft: 4,
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 60,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#666',
    marginTop: 16,
    marginBottom: 8,
  },
  emptySubtitle: {
    fontSize: 16,
    color: '#888',
    textAlign: 'center',
    lineHeight: 22,
  },
});