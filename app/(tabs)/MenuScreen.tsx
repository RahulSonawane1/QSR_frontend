import React, { useState, useEffect, useMemo } from 'react';
import { View, Text, StyleSheet, SectionList, FlatList, Image, TouchableOpacity, Dimensions, ScrollView, TextInput } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Carousel from 'react-native-reanimated-carousel';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '../AppNavigator';
import { useCart } from '../CartContext';
import { useUser } from '../UserContext';
import API_BASE_URL from '../../constants/api';

const { width } = Dimensions.get('window');

const ORANGE = '#FC8019';

const carouselImages = [
  'http://images.unsplash.com/photo-1496412705862-e0088f16f791?ixlib=rb-1.2.1&q=80&fm=jpg&crop=entropy&cs=tinysrgb&w=1080&fit=max&ixid=eyJhcHBfaWQiOjF9',
  'http://images.unsplash.com/photo-1504674900247-0877df9cc836?ixlib=rb-1.2.1&q=80&fm=jpg&crop=entropy&cs=tinysrgb&w=1080&fit=max',
  'https://plus.unsplash.com/premium_photo-1697537044701-603f1c5de5b5?mark=https:%2F%2Fimages.unsplash.com%2Fopengraph%2Flogo.png&mark-w=64&mark-align=top%2Cleft&mark-pad=50&h=630&w=1200&crop=faces%2Cedges&blend-w=1&blend=000000&blend-mode=normal&blend-alpha=10&auto=format&fit=crop&q=60&ixid=M3wxMjA3fDB8MXxhbGx8fHx8fHx8fHwxNzM0NzQ2MjAzfA&ixlib=rb-4.0.3',
];

interface CustomMenuItem {
  id: number;
  name: string;
  description: string;
  price: number;
  imageUrl: string;
  category: string;
  branchId: number;
  cafeteriaId: number;
}

interface MenuScreenProps {
  route?: {
    params?: {
      cafeteriaId?: number;
    };
  };
}

const MenuScreen: React.FC<MenuScreenProps> = ({ route }) => {
  const [categories, setCategories] = useState<any[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string>('');
  const [search, setSearch] = useState('');
  const [menuItems, setMenuItems] = useState<any[]>([]);
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { cart, addItem } = useCart();
  const { user } = useUser();
  const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0);
  
  // Get cafeteria ID from route params, default to 1
  const cafeteriaId = route?.params?.cafeteriaId || 1;

  // Branch name state for displaying correct branch name
  const [branchName, setBranchName] = useState('');
  useEffect(() => {
    const loadBranchName = async () => {
      try {
        // Fetch latest cafeterias and branches from backend API
        const [cafeteriaRes, branchRes] = await Promise.all([
          fetch(`${API_BASE_URL}/api/menu/cafeterias`),
          fetch(`${API_BASE_URL}/api/menu/branches`)
        ]);
        const cafeterias = (await cafeteriaRes.json()).cafeterias || [];
        const branches = (await branchRes.json()).branches || [];
        const cafeteria = cafeterias.find((c: any) => c.id === cafeteriaId);
        const branchId = cafeteria?.branchId;
        const branch = branches.find((b: any) => b.id === branchId);
        setBranchName(branch ? branch.name : (branchId ? `Branch ${branchId}` : ''));
      } catch {
        setBranchName('');
      }
    };
    loadBranchName();
  }, [cafeteriaId]);

  // Local quantity state for each item
  const [quantities, setQuantities] = useState<Record<string, number>>({});

  // Fetch categories from backend API
  useEffect(() => {
    const fetchCategories = async () => {
      try {
        const res = await fetch(`${API_BASE_URL}/api/menu/menu-categories?cafeteriaId=${cafeteriaId}`);
        const data = await res.json();
        if (data.success && Array.isArray(data.categories)) {
          console.log('Fetched categories:', data.categories); // Log categories
          setCategories(data.categories);
          // Set selected category if not already set or current selection is invalid
          if (data.categories.length > 0 && (!selectedCategory || !data.categories.find((c: any) => c.key === selectedCategory))) {
            setSelectedCategory(data.categories[0].key);
          }
        } else {
          setCategories([]);
        }
      } catch (error) {
        setCategories([]);
      }
    };
    fetchCategories();
  }, [cafeteriaId]);

  // Fetch menu items from backend API
  useEffect(() => {
    const fetchMenuItems = async () => {
      try {
        const res = await fetch(`${API_BASE_URL}/api/menu/menu-items?cafeteriaId=${cafeteriaId}`);
        const data = await res.json();
        if (data.success && Array.isArray(data.menuItems)) {
          console.log('Fetched menu items:', data.menuItems); // Add logging
          setMenuItems(data.menuItems);
        } else {
          setMenuItems([]);
        }
      } catch (error) {
        setMenuItems([]);
      }
    };
    fetchMenuItems();
  }, [cafeteriaId]);

  // Memoize menu data from backend menuItems
  const menuData = useMemo(() => {
    // Group menuItems by category key
    const grouped: Record<string, any[]> = {};
    menuItems.forEach(item => {
      // Only use categoryKey from the joined query
      const catKey = item.categoryKey;
      if (catKey) { // Only add items that have a valid category
        if (!grouped[catKey]) grouped[catKey] = [];
        grouped[catKey].push(item);
      }
    });
    return grouped;
  }, [menuItems]);

  const getQty = (itemName: string) => quantities[itemName] || 1;

  const handleIncrement = (itemName: string) => {
    setQuantities(q => ({ ...q, [itemName]: getQty(itemName) + 1 }));
  };
  const handleDecrement = (itemName: string) => {
    setQuantities(q => ({ ...q, [itemName]: Math.max(1, getQty(itemName) - 1) }));
  };
  const handleAdd = (item: { name: string; price: string; image: string }) => {
    addItem({ ...item }, getQty(item.name));
    setQuantities(q => ({ ...q, [item.name]: 1 })); // Reset to 1 after adding
};

  // --- Sticky Header & Categories Implementation ---
  // Compose header, carousel, and categories into one header component
  const renderHeader = () => (
    <>
      {/* Top Location & Search Section with Cart Icon */}
      <View style={styles.topSection}>
        <View style={styles.headerRow}>
          <View style={styles.locationRow}>
            <Ionicons name="location-outline" size={18} color="#fff" style={{ marginRight: 6 }} />
            <Text style={styles.locationText}>{branchName || 'Location'}</Text>
          </View>
          <TouchableOpacity style={styles.cartIconContainer} onPress={async () => {
            await AsyncStorage.setItem('currentCafeteriaId', cafeteriaId.toString());
            navigation.navigate('Cart');
          }}>
            <Ionicons name="cart-outline" size={28} color="#fff" />
            {cartCount > 0 && (
              <View style={styles.cartBadge}>
                <Text style={styles.cartBadgeText}>{cartCount}</Text>
              </View>
            )}
          </TouchableOpacity>
        </View>
        <View style={styles.searchBar}>
          <Ionicons name="search" size={18} color="#888" style={{ marginLeft: 10, marginRight: 6 }} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search"
            placeholderTextColor="#888"
            value={search}
            onChangeText={setSearch}
          />
        </View>
      </View>

      <View style={styles.carouselContainer}>
        <Carousel
          width={width - 40}
          height={180}
          autoPlay
          data={carouselImages}
          scrollAnimationDuration={1000}
          loop
          renderItem={({ item }: { item: string }) => (
            <Image source={{ uri: item }} style={styles.carouselImage} resizeMode="cover" />
          )}
          style={{ alignSelf: 'center' }}
        />
      </View>
    </>
  );

  // Category bar as sticky header
  const renderCategoryBar = () => (
    <View style={styles.categoryContainer}>
      <FlatList
        data={categories}
        horizontal
        showsHorizontalScrollIndicator={false}
        keyExtractor={item => item.key}
        renderItem={({ item }) => (
          <TouchableOpacity
            style={styles.categoryItem}
            onPress={() => setSelectedCategory(item.key)}
          >
            <Image source={{ uri: item.image }} style={[
              styles.categoryImage,
              selectedCategory === item.key && styles.selectedCategoryImage,
            ]} />
            <Text style={[
              styles.categoryText,
              selectedCategory === item.key && styles.selectedCategoryText,
            ]}>{item.name}</Text>
          </TouchableOpacity>
        )}
      />
    </View>
  );

  // Filtered menu items based on search
  const filteredMenuItems = menuItems.filter(item => {
    if (!search.trim()) return item.categoryKey === selectedCategory;
    const lowerSearch = search.toLowerCase();
    return (
      item.categoryKey === selectedCategory &&
      (
        (item.name && item.name.toLowerCase().includes(lowerSearch)) ||
        (item.description && item.description.toLowerCase().includes(lowerSearch))
      )
    );
  });

  // Menu items for selected category (filtered)
  const categoryMenuItems = filteredMenuItems;

  // Check if this cafeteria has any menu items at all
  const hasAnyMenu = Object.values(menuData).some(arr => arr && arr.length > 0);


  // --- Dual Sticky Layout ---
  // Top header is always fixed, rest is scrollable
  return (
    <View style={{ flex: 1, backgroundColor: '#f8f8f8' }}>
      {/* Fixed Top Header */}
      <View style={[styles.topSection, { zIndex: 10, elevation: 10 }]}> 
        <View style={styles.headerRow}>
          <View style={styles.locationRow}>
            <Ionicons name="location-outline" size={18} color="#fff" style={{ marginRight: 6 }} />
            <Text style={styles.locationText}>{branchName || 'Location'}</Text>
          </View>
          <TouchableOpacity style={styles.cartIconContainer} onPress={async () => {
            await AsyncStorage.setItem('currentCafeteriaId', cafeteriaId.toString());
            navigation.navigate('Cart');
          }}>
            <Ionicons name="cart-outline" size={28} color="#fff" />
            {cartCount > 0 && (
              <View style={styles.cartBadge}>
                <Text style={styles.cartBadgeText}>{cartCount}</Text>
              </View>
            )}
          </TouchableOpacity>
        </View>
        <View style={styles.searchBar}>
          <Ionicons name="search" size={18} color="#888" style={{ marginLeft: 10, marginRight: 6 }} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search"
            placeholderTextColor="#888"
            value={search}
            onChangeText={setSearch}
          />
        </View>
      </View>

      {/* Show an empty state if there are no menu items at all for this cafeteria */}
      {!hasAnyMenu ? (
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', padding: 32 }}>
          <Ionicons name="restaurant-outline" size={64} color="#ccc" style={{ marginBottom: 16 }} />
          <Text style={{ color: '#888', fontSize: 18, fontWeight: 'bold', marginBottom: 8 }}>No menu items available</Text>
          <Text style={{ color: '#aaa', fontSize: 15, textAlign: 'center' }}>This cafeteria does not have any menu items yet. Please check back later!</Text>
        </View>
      ) : (
        <SectionList
          style={{ flex: 1 }}
          contentContainerStyle={{ paddingBottom: 32, paddingTop: 0, paddingLeft:2 }}
          sections={[{
            title: categories.find(c => c.key === selectedCategory)?.name + ' Menu',
            data: categoryMenuItems
          }]}
          keyExtractor={(_, idx) => idx.toString()}
          renderItem={({ item }) => {
            const qty = getQty(item.name);
            return (
              <View style={styles.menuItemRow}>
                <Image source={{ uri: item.image }} style={styles.menuItemImageLarge} />
                <View style={styles.menuItemContent}>
                  <Text style={styles.menuItemNameLarge}>{item.name}</Text>
                  <Text style={styles.menuItemDescLarge}>{item.description}</Text>
                  <Text style={styles.menuItemPriceLarge}>{item.price}</Text>
                  <View style={styles.menuControlsRow}>
                    <View style={styles.qtyRowLarge}>
                      <TouchableOpacity style={styles.qtyBtnLarge} onPress={() => handleDecrement(item.name)} disabled={qty === 1}>
                        <Text style={[styles.qtyBtnTextLarge, qty === 1 && { opacity: 0.3 }]}>-</Text>
                      </TouchableOpacity>
                      <Text style={styles.qtyTextLarge}>{qty}</Text>
                      <TouchableOpacity style={styles.qtyBtnLarge} onPress={() => handleIncrement(item.name)}>
                        <Text style={styles.qtyBtnTextLarge}>+</Text>
                      </TouchableOpacity>
                    </View>
                    <TouchableOpacity style={styles.addButtonLarge} onPress={() => handleAdd(item)}>
                      <Text style={styles.addButtonTextLarge}>Add</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              </View>
            );
          }}
          ListHeaderComponent={() => (
            <View style={styles.carouselContainer}>
              <Carousel
                width={width - 40}
                height={180}
                autoPlay
                data={carouselImages}
                scrollAnimationDuration={1000}
                loop
                renderItem={({ item }: { item: string }) => (
                  <Image source={{ uri: item }} style={styles.carouselImage} resizeMode="cover" />
                )}
                style={{ alignSelf: 'center' }}
              />
            </View>
          )}
          renderSectionHeader={() => (
            <View style={{
              backgroundColor: '#fff',
              flexDirection: 'row',
              alignItems: 'flex-end',
              paddingVertical: 8,
              width: '100%',
            }}>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ alignItems: 'flex-end' }}>
                {categories.map((item: { key: string; name: string; image: string }) => (
                  <TouchableOpacity
                    key={item.key}
                    style={{ alignItems: 'center', marginHorizontal: 12 }}
                    onPress={() => setSelectedCategory(item.key)}
                  >
                    <Image source={{ uri: item.image }} style={[
                      styles.categoryImage,
                      selectedCategory === item.key && styles.selectedCategoryImage,
                    ]} />
                    <Text style={[
                      styles.categoryText,
                      selectedCategory === item.key && styles.selectedCategoryText,
                      { marginTop: 4 }
                    ]}>{item.name}</Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>
          )}
          stickySectionHeadersEnabled={true}
          ListEmptyComponent={<Text style={{ color: '#888', fontStyle: 'italic', marginVertical: 16, textAlign: 'center' }}>No menu items available for this category.</Text>}
        />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  topSection: {
    backgroundColor: ORANGE,
    paddingHorizontal: 18,
    paddingTop: 10,
    paddingBottom: 12,
    borderBottomLeftRadius: 2,
    borderBottomRightRadius: 2,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
    marginTop:10,
  },
  locationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 14,
  },
  locationText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  cartIconContainer: {
    position: 'relative',
    padding: 4,
  },
  cartBadge: {
    position: 'absolute',
    top: 0,
    right: 0,
    backgroundColor: '#ff3b30',
    borderRadius: 8,
    minWidth: 16,
    height: 16,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 3,
  },
  cartBadgeText: {
    color: '#fff',
    fontSize: 11,
    fontWeight: 'bold',
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f5f6fa',
    borderRadius: 10,
    height: 40,
    paddingHorizontal: 0,
    marginTop: 0,
  },
  searchInput: {
    flex: 1,
    fontSize: 15,
    color: '#222',
    backgroundColor: 'transparent',
    paddingVertical: 0,
    paddingHorizontal: 0,
    marginLeft: 0,
  },
  carouselContainer: {
    marginTop: 20,
    marginBottom: 10,
  },
  carouselImage: {
    width: width - 40,
    height: 170,
    borderRadius: 8,
  },
  categoryContainer: {
    flexDirection: 'row',
    marginVertical: 10,
    paddingHorizontal: 10,
  },
  categoryItem: {
    alignItems: 'center',
    marginRight: 20,
  },
  categoryImage: {
    width: 60,
    height: 60,
    borderRadius: 30,
    borderWidth: 2,
    borderColor: '#eee',
  },
  selectedCategoryImage: {
    borderColor: ORANGE,
    borderWidth: 3,
  },
  categoryText: {
    marginTop: 6,
    fontSize: 14,
    color: '#888',
  },
  selectedCategoryText: {
    color: ORANGE,
    fontWeight: 'bold',
  },
  menuListContainer: {
    marginTop: 20,
    paddingHorizontal: 20,
  },
  menuTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 10,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 18,
    backgroundColor: '#f8f8f8',
    borderRadius: 12,
    padding: 10,
  },
  menuItemImage: {
    width: 60,
    height: 60,
    borderRadius: 10,
    marginRight: 14,
  },
  menuItemInfo: {
    flex: 1,
  },
  menuItemName: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  menuItemDesc: {
    fontSize: 13,
    color: '#666',
    marginVertical: 2,
  },
  menuItemPrice: {
    fontSize: 15,
    color: ORANGE,
    fontWeight: 'bold',
    marginTop: 2,
  },
  cartControls: {
    minWidth: 60,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addButton: {
    backgroundColor: ORANGE,
    borderRadius: 8,
    paddingHorizontal: 14,
    paddingVertical: 6,
  },
  addButtonText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 15,
  },
  qtyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: ORANGE,
    paddingHorizontal: 4,
    paddingVertical: 2,
  },
  qtyBtn: {
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  qtyBtnText: {
    color: ORANGE,
    fontWeight: 'bold',
    fontSize: 18,
  },
  qtyText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#222',
    marginHorizontal: 6,
  },
  menuItemRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 12,
    marginBottom: 18,
    shadowColor: ORANGE,
    shadowOpacity: 0.06,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  menuItemImageLarge: {
    width: 80,
    height: 80,
    borderRadius: 12,
    marginRight: 16,
    backgroundColor: '#eee',
  },
  menuItemContent: {
    flex: 1,
    justifyContent: 'center',
  },
  menuItemNameLarge: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#111',
    marginBottom: 2,
  },
  menuItemDescLarge: {
    fontSize: 14,
    color: '#666',
    marginBottom: 4,
  },
  menuItemPriceLarge: {
    fontSize: 16,
    color: ORANGE,
    fontWeight: 'bold',
    marginBottom: 8,
  },
  menuControlsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 2,
  },
  qtyRowLarge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#eee',
    shadowColor: '#000',
    shadowOpacity: 0.06,
    shadowRadius: 2,
    shadowOffset: { width: 0, height: 1 },
    elevation: 1,
    paddingHorizontal: 16,
    paddingVertical: 4,
    marginRight: 10,
  },
  qtyBtnLarge: {
    paddingHorizontal: 10,
    paddingVertical: 2,
    backgroundColor: 'transparent',
    borderRadius: 6,
  },
  qtyBtnTextLarge: {
    color: ORANGE,
    fontWeight: 'bold',
    fontSize: 16,
  },
  qtyTextLarge: {
    fontSize: 14,
    fontWeight: 'bold',
    color: ORANGE,
    marginHorizontal: 6,
  },
  addButtonLarge: {
    backgroundColor: ORANGE,
    borderRadius: 8,
    paddingHorizontal: 24,
    paddingVertical: 8,
    marginLeft: 8,
  },
  addButtonTextLarge: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 12,
  },
});

export default MenuScreen; 
