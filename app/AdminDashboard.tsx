import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Image,
  Alert,
  RefreshControl,
  TextInput,
} from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from './AppNavigator';
import * as DocumentPicker from 'expo-document-picker';
import { Platform } from 'react-native';
import * as FileSystem from 'expo-file-system';
import * as Sharing from 'expo-sharing';

// import { branches } from '../constants/branches';
// import { cafeterias } from '../constants/cafeterias';
import { Picker } from '@react-native-picker/picker';
import * as ImagePicker from 'expo-image-picker';
import API_BASE_URL from '../constants/api';

const ORANGE = '#FC8019';
const PURPLE = '#6C6CE5';
const GREEN = '#28A745';

type Props = NativeStackScreenProps<RootStackParamList, 'AdminDashboard'>;

interface MenuForm {
  id?: number;
  name: string;
  description: string;
  price: string;
  imageUrl: string;
  category: string;
  branchId: number | null;
  cafeteriaId: number | null;
}

interface CafeteriaForm {
  id?: number;
  branchName: string;
  cafeteriaName: string;
  selectedBranchId: string;
  cafeteriaImageUrl: string;
}

interface OrderData {
  orderId: string;
  orderTime: string;
  branchId: number;
  cafeteriaId: number;
  cart: any[];
  itemAmount: number;
  cgstAmount: number;
  sgstAmount: number;
  total: number;
  qrValue: string;
  userEmail?: string;
  userName?: string;
  orderStatus?: string;
  order_status?: string;
}

export default function AdminDashboard({ navigation }: Props) {
  // Image picker for menu item
  const pickMenuImage = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [4, 3],
      quality: 0.7,
    });
    if (!result.canceled && result.assets && result.assets.length > 0) {
      setMenuForm({ ...menuForm, imageUrl: result.assets[0].uri });
    }
  };

  // Image picker for cafeteria image
  const pickCafeteriaImage = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [4, 3],
      quality: 0.7,
    });
    if (!result.canceled && result.assets && result.assets.length > 0) {
      setBranchCafeteriaForm({ ...branchCafeteriaForm, cafeteriaImageUrl: result.assets[0].uri });
    }
  };
  // Super Admin Add Menu tab state
  const [superAdminMenuTab, setSuperAdminMenuTab] = useState<'branch' | 'menu' | 'employees'>('branch');
  const [activeSection, setActiveSection] = useState<'orders' | 'menu' | 'employees'>('orders');
  const [activeTab, setActiveTab] = useState<'super' | 'branch' | 'cafeteria'>('super');
  const [orders, setOrders] = useState<OrderData[]>([]);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedBranch, setSelectedBranch] = useState<number | null>(null);
  const [allBranches, setAllBranches] = useState<any[]>([]);
  const [displayedCafeterias, setDisplayedCafeterias] = useState<any[]>([]);
  const [displayedMenuItems, setDisplayedMenuItems] = useState<any[]>([]);

  // Fetch menu items for the current cafeteria
  const fetchMenuItems = async (cafeteriaId: number) => {
    try {
      const res = await fetch(`${API_BASE_URL}/api/menu/menu-items?cafeteriaId=${cafeteriaId}`);
      const data = await res.json();
      if (data.success && Array.isArray(data.menuItems)) {
        setDisplayedMenuItems(data.menuItems);
      }
    } catch (error) {
      console.error('Error fetching menu items:', error);
      setDisplayedMenuItems([]);
    }
  };
  const [selectedCafeteria, setSelectedCafeteria] = useState<number | null>(null);
  const [allCafeterias, setAllCafeterias] = useState<any[]>([]);
  // const [allBranches, setAllBranches] = useState<any[]>([]);
  const [customMenuItems, setCustomMenuItems] = useState<any[]>([]);
  const [allCategories, setAllCategories] = useState<any[]>([]);

  // Fetch categories for the selected cafeteria
  const fetchCategories = async (cafeteriaId: number|null) => {
    if (!cafeteriaId) {
      setAllCategories([]);
      return;
    }
    try {
      const res = await fetch(`${API_BASE_URL}/api/menu/menu-categories?cafeteriaId=${cafeteriaId}`);
      const data = await res.json();
      if (data.success && Array.isArray(data.categories)) {
        setAllCategories(data.categories);
      } else {
        setAllCategories([]);
      }
    } catch (error) {
      setAllCategories([]);
    }
  };

  // Handle menu item deletion
  const handleDeleteMenuItem = async (itemId: number) => {
    Alert.alert(
      "Delete Menu Item",
      "Are you sure you want to delete this menu item?",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            try {
              const res = await fetch(`${API_BASE_URL}/api/menu/menu-items/${itemId}`, {
                method: 'DELETE',
              });
              const data = await res.json();
              if (data.success) {
                Alert.alert('Success', 'Menu item deleted successfully!');
                if (selectedCafeteria) {
                  fetchMenuItems(selectedCafeteria);
                }
              } else {
                Alert.alert('Error', data.message || 'Failed to delete menu item');
              }
            } catch (error) {
              Alert.alert('Error', 'Failed to delete menu item');
            }
          }
        }
      ]
    );
  };

  // Handle cafeteria deletion
  const handleDeleteCafeteria = async (cafeteriaId: number) => {
    Alert.alert(
      "Delete Cafeteria",
      "Are you sure you want to delete this cafeteria? All associated menu items will also be deleted.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            try {
              const res = await fetch(`${API_BASE_URL}/api/menu/cafeterias/${cafeteriaId}`, {
                method: 'DELETE',
              });
              const data = await res.json();
              if (data.success) {
                Alert.alert('Success', 'Cafeteria deleted successfully!');
                fetchCafeterias();
              } else {
                Alert.alert('Error', data.message || 'Failed to delete cafeteria');
              }
            } catch (error) {
              Alert.alert('Error', 'Failed to delete cafeteria');
            }
          }
        }
      ]
    );
  };

  // Handle menu item update
  const handleUpdateMenuItem = (item: any) => {
    setMenuForm({
      ...menuForm,
      id: item.id,
      name: item.name,
      description: item.description || '',
      price: item.price.toString(),
      imageUrl: item.imageUrl || '',
      category: item.categoryId,
      branchId: item.branchId,
      cafeteriaId: item.cafeteriaId,
    });
  };

  // Handle cafeteria update
  const handleUpdateCafeteria = (cafeteria: any) => {
    setBranchCafeteriaForm({
      ...branchCafeteriaForm,
      id: cafeteria.id,
      cafeteriaName: cafeteria.name,
      cafeteriaImageUrl: cafeteria.image_url || '',
      selectedBranchId: cafeteria.branchId,
    });
  };

  // Refetch categories and menu items when cafeteria changes
  useEffect(() => {
    if (selectedCafeteria) {
      fetchCategories(selectedCafeteria);
      fetchMenuItems(selectedCafeteria);
    } else {
      setDisplayedMenuItems([]);
    }
  }, [selectedCafeteria]);
  
  // Menu form states
  const [menuForm, setMenuForm] = useState<MenuForm>({
    name: '',
    description: '',
    price: '',
    imageUrl: '',
    category: '',
    branchId: null,
    cafeteriaId: null,
  });
  
  // Branch/Cafeteria form states
  const [branchCafeteriaForm, setBranchCafeteriaForm] = useState<CafeteriaForm>({
    branchName: '',
    cafeteriaName: '',
    selectedBranchId: '',
    cafeteriaImageUrl: ''
  });
  
  // Category form states
  const [categoryForm, setCategoryForm] = useState({ name: '', image: '', cafeteriaId: null });
  
  // Show category form state
  const [showCategoryForm, setShowCategoryForm] = useState(false);

  // Employee management states - Two step flow
  const [selectedFile, setSelectedFile] = useState<any>(null);
  const [selectedFileName, setSelectedFileName] = useState<string>('');
  const [uploadedEmployees, setUploadedEmployees] = useState<any[]>([]);
  const [employeeStats, setEmployeeStats] = useState<any>(null);
  const [isImported, setIsImported] = useState(false);
  const [uploadLoading, setUploadLoading] = useState(false);

  // Helper function to get branch name by ID
  const getBranchName = (branchId: number): string => {
    try {
      if (!branchId && branchId !== 0) {
        console.warn('getBranchName called with invalid branchId:', branchId);
        return 'Unknown Branch';
      }
      
      // First check in all branches (both static and custom)
      const branch = allBranches.find(b => b && b.id === branchId);
      
      if (!branch) {
        console.warn(`Branch not found for ID: ${branchId}. Available branches:`, allBranches);
        return `Branch ${branchId}`;
      }
      
      if (!branch.name) {
        console.warn(`Branch with ID ${branchId} has no name:`, branch);
        return `Branch ${branchId}`;
      }
      
      return branch.name;
    } catch (error) {
      console.error('Error in getBranchName:', error);
      return `Branch ${branchId}`;
    }
  };

  // Helper function to get cafeterias with data (orders or menu items)
  const getCafeteriasWithData = (branchId?: number) => {
    let cafeteriasToCheck = allCafeterias;
    if (branchId) {
      cafeteriasToCheck = allCafeterias.filter(c => c.branchId === branchId);
    }
    
    return cafeteriasToCheck.filter(cafeteria => {
      // Check if cafeteria has orders
      const hasOrders = orders.some(order => order.cafeteriaId === cafeteria.id);
      
      // Check if cafeteria has menu items
      const hasMenuItems = customMenuItems.some(item => item.cafeteriaId === cafeteria.id);
      
      // For static cafeterias (id <= 11), always show them as they have default menus
      // For custom cafeterias, only show if they have data
      return cafeteria.id <= 11 || hasOrders || hasMenuItems;
    });
  };

  // Helper function to get branches with data
  const getBranchesWithData = () => {
    return allBranches.filter(branch => {
      // Check if branch has orders
      const hasOrders = orders.some(order => order.branchId === branch.id);
      
      // Check if branch has menu items
      const hasMenuItems = customMenuItems.some(item => item.branchId === branch.id);
      
      // Check if branch has cafeterias with data
      const hasCafeteriasWithData = getCafeteriasWithData(branch.id).length > 0;
      
      // For static branches (id <= 3), always show them
      // For custom branches, only show if they have data
      return branch.id <= 3 || hasOrders || hasMenuItems || hasCafeteriasWithData;
    });
  };

  const fetchOrders = async () => {
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE_URL}/api/orders/all`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
      });
      const data = await res.json();
      if (data.success && Array.isArray(data.orders)) {
        setOrders(data.orders);
      } else {
        setOrders([]);
        Alert.alert('Error', 'Failed to fetch orders from server.');
      }
    } catch (error) {
      console.error('Error fetching orders:', error);
      setOrders([]);
      Alert.alert('Error', 'Failed to fetch orders');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const fetchCafeterias = async () => {
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE_URL}/api/menu/cafeterias`, {
        method: 'GET',
        headers: { 'Content-Type': 'application/json' },
      });
      const data = await res.json();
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
      setLoading(false);
      setRefreshing(false);
    }
  };

  const fetchBranches = async () => {
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE_URL}/api/menu/branches`, {
        method: 'GET',
        headers: { 'Content-Type': 'application/json' },
      });
      const data = await res.json();
      if (data.success && Array.isArray(data.branches)) {
        setAllBranches(data.branches);
      } else {
        setAllBranches([]);
        Alert.alert('Error', 'Failed to fetch branches from server.');
      }
    } catch (error) {
      setAllBranches([]);
      Alert.alert('Error', 'Failed to fetch branches');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  // Employee management functions
  const fetchEmployeeStats = async () => {
    try {
      const res = await fetch(`${API_BASE_URL}/api/employees/stats`);
      const data = await res.json();
      if (data.success) {
        setEmployeeStats(data);
      }
    } catch (error) {
      console.error('Error fetching employee stats:', error);
    }
  };

  const selectFile = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: ['application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', 'application/vnd.ms-excel'],
        copyToCacheDirectory: true,
      });

      console.log('DocumentPicker result:', result);

      if (!result.canceled && result.assets && result.assets.length > 0) {
        const file = {
          uri: result.assets[0].uri,
          name: result.assets[0].name,
          mimeType: result.assets[0].mimeType || 'application/octet-stream',
          size: result.assets[0].size,
        } as any;
        
        console.log('Selected file:', file);
        setSelectedFile(file);
        setSelectedFileName(file.name || 'Selected file');
        setIsImported(false);
        setUploadedEmployees([]);
        
        Alert.alert('File Selected', `Selected: ${file.name}`);
      } else if ('uri' in result && result.uri) {
        // Fallback for older DocumentPicker versions
        const file = {
          uri: result.uri,
          name: result.assets?.[0]?.name,
          mimeType: result.assets?.[0]?.mimeType || 'application/octet-stream',
          size: result.assets?.[0]?.size,
        } as any;
        
        console.log('Selected file (legacy):', file);
        setSelectedFile(file);
        setSelectedFileName(file.name || 'Selected file');
        setIsImported(false);
        setUploadedEmployees([]);
        
        Alert.alert('File Selected', `Selected: ${file.name}`);
      } else {
        console.log('File selection cancelled');
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to select file');
      console.error('DocumentPicker Error: ', error);
    }
  };

  // Export selected file to database
  const exportToDatabase = async () => {
    if (!selectedFile) {
      Alert.alert('Error', 'Please select a file first');
      return;
    }
    await handleFileUpload(selectedFile);
  };

  // Upload and import to database
  const handleFileUpload = async (file: any) => {
    if (!file) {
      Alert.alert('Error', 'Please select a file');
      return;
    }

    setUploadLoading(true);
    const formData = new FormData();

    try {
      if (Platform.OS === 'web') {
        const res = await fetch(file.uri);
        const blob = await res.blob();
        const excelBlob = new File([blob], file.name || 'employees.xlsx', { type: file.mimeType || 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
        formData.append('excelFile', excelBlob);
      } else {
        formData.append('excelFile', {
          uri: file.uri,
          type: file.mimeType || 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
          name: file.name || 'employees.xlsx',
        } as any);
      }
    } catch (e) {
      console.error('Error preparing file for upload:', e);
      Alert.alert('Error', 'Could not read selected file');
      setUploadLoading(false);
      return;
    }

    try {
      const res = await fetch(`${API_BASE_URL}/api/employees/upload-excel`, {
        method: 'POST',
        body: formData,
      });
      const data = await res.json();
      
      if (data.success) {
        setUploadedEmployees(data.employees || []);
        setIsImported(true);
        fetchEmployeeStats();
        Alert.alert('Success', `Successfully imported ${data.importedCount} employees to database!`);
      } else {
        Alert.alert('Import Error', data.message || 'Failed to import employees');
        setIsImported(false);
        setSelectedFileName('');
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to upload and import file');
      setIsImported(false);
      setSelectedFileName('');
    } finally {
      setUploadLoading(false);
    }
  };

  // Helper (web): save from ArrayBuffer via Blob
  const saveFromArrayBufferWeb = async (arrayBuffer: ArrayBuffer, filename: string, mimeType: string) => {
    try {
      const blob = new Blob([arrayBuffer], { type: mimeType });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch (e) {
      console.error('Web download failed', e);
      Alert.alert('Error', 'Failed to download file');
    }
  };

  // Helper (native): download directly from URL and share
  const downloadAndShareFromUrlNative = async (url: string, filename: string, mimeType: string) => {
    try {
      const fileUri = `${FileSystem.cacheDirectory}${filename}`;
      const { uri, status } = await FileSystem.downloadAsync(url, fileUri);
      if (status !== 200) {
        Alert.alert('Error', 'Failed to download file');
        return;
      }
      const canShare = await Sharing.isAvailableAsync();
      if (canShare) {
        await Sharing.shareAsync(uri, { mimeType, dialogTitle: filename });
      } else {
        Alert.alert('Saved', `File saved to: ${uri}`);
      }
    } catch (e) {
      console.error('Native download/share failed', e);
      Alert.alert('Error', 'Failed to save or share file');
    }
  };

  const handleExportEmployees = async () => {
    try {
      const url = `${API_BASE_URL}/api/employees/export`;
      const filename = 'employees_export.xlsx';
      const mimeType = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
      if (Platform.OS === 'web') {
        const res = await fetch(url);
        if (!res.ok) {
          Alert.alert('Error', 'Failed to export employees');
          return;
        }
        const arrayBuffer = await res.arrayBuffer();
        await saveFromArrayBufferWeb(arrayBuffer, filename, mimeType);
      } else {
        await downloadAndShareFromUrlNative(url, filename, mimeType);
      }
    } catch (error) {
      console.error('Export error', error);
      Alert.alert('Error', 'Failed to export employees');
    }
  };


  // Handle add category
  const handleAddCategory = async () => {
    if (!categoryForm.name) {
      Alert.alert('Error', 'Please enter a category name');
      return;
    }
    if (!selectedCafeteria) {
      Alert.alert('Error', 'Please select a cafeteria before adding a category.');
      return;
    }
    // Auto-generate key: lowercase, no spaces, only letters/numbers
    const newKey = categoryForm.name.trim().toLowerCase().replace(/\s+/g, '').replace(/[^a-z0-9]/g, '');
    if (!newKey) {
      Alert.alert('Error', 'Category name must contain at least one letter or number');
      return;
    }
    if (allCategories.some((cat: any) => cat.key === newKey)) {
      Alert.alert('Error', 'Category already exists');
      return;
    }
    try {
      const res = await fetch(`${API_BASE_URL}/api/menu/menu-categories`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: categoryForm.name.trim(),
          key: newKey,
          image: categoryForm.image || '',
          cafeteriaId: selectedCafeteria,
        }),
      });
      const data = await res.json();
      if (data.success && data.categoryId) {
        // Add new category to local state using backend id
        const backendCategory = {
          id: data.categoryId,
          name: categoryForm.name.trim(),
          key: newKey,
          image: categoryForm.image || '',
          cafeteriaId: selectedCafeteria,
        };
        setShowCategoryForm(false);
        setMenuForm({ ...menuForm, category: data.categoryId });
        setCategoryForm({ name: '', image: '', cafeteriaId: null });
        fetchCategories(selectedCafeteria); // Always refetch from backend
        Alert.alert('Success', 'Category added successfully!');
      } else {
        Alert.alert('Error', data.message || 'Failed to add category');
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to add category');
    }
  };

  useEffect(() => {
    fetchOrders();
    fetchBranches();
    fetchCafeterias();
    fetchEmployeeStats();
  }, []);

  const onRefresh = () => {
    setRefreshing(true);
    fetchOrders();
  };

  // Menu management functions
  const handleAddMenuItem = async () => {
    if (!menuForm.name || !menuForm.price || !menuForm.category || !menuForm.branchId || !menuForm.cafeteriaId) {
      Alert.alert('Error', 'Please fill in all required fields');
      return;
    }
    
    // If menuForm has an id, it's an update operation
    if (menuForm.id) {
      try {
        const res = await fetch(`${API_BASE_URL}/api/menu/menu-items/${menuForm.id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: menuForm.name,
            description: menuForm.description || '',
            price: parseFloat(menuForm.price),
            image_url: menuForm.imageUrl || '',
            categoryId: Number(menuForm.category),
            cafeteriaId: menuForm.cafeteriaId,
          })
        });
        const data = await res.json();
        if (data.success) {
          Alert.alert('Success', 'Menu item updated successfully!');
          // Reset form and refresh menu items
          setMenuForm({
            name: '',
            description: '',
            price: '',
            imageUrl: '',
            category: '',
            branchId: null,
            cafeteriaId: null,
          });
          if (menuForm.cafeteriaId) {
            fetchMenuItems(menuForm.cafeteriaId);
          }
        } else {
          Alert.alert('Error', data.message || 'Failed to update menu item');
        }
      } catch (error) {
        Alert.alert('Error', 'Failed to update menu item');
      }
      return;
    }

    try {
      console.log('Submitting menu item:', menuForm); // Log the form data
      const res = await fetch(`${API_BASE_URL}/api/menu/menu-items`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: menuForm.name,
          description: menuForm.description || '',
          price: parseFloat(menuForm.price),
          image_url: menuForm.imageUrl || '',
          categoryId: Number(menuForm.category), // ensure categoryId is a number
          cafeteriaId: menuForm.cafeteriaId,
        })
      });
      const data = await res.json();
      if (data.success) {
        Alert.alert('Success', 'Menu item added successfully!');
        // Refresh menu items list
        if (menuForm.cafeteriaId) {
          fetchMenuItems(menuForm.cafeteriaId);
        }
        setMenuForm({
          name: '',
          description: '',
          price: '',
          imageUrl: '',
          category: '',
          branchId: null,
          cafeteriaId: null,
        });
      } else {
        Alert.alert('Error', data.message || 'Failed to add menu item');
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to add menu item');
    }
  };

  const handleAddBranchCafeteria = async () => {
    if (!branchCafeteriaForm.branchName && !branchCafeteriaForm.cafeteriaName) {
      Alert.alert('Error', 'Please fill at least one field');
      return;
    }

    // If branchCafeteriaForm has an id, it's an update operation
    if (branchCafeteriaForm.id) {
      try {
        const res = await fetch(`${API_BASE_URL}/api/menu/cafeterias/${branchCafeteriaForm.id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: branchCafeteriaForm.cafeteriaName,
            image_url: branchCafeteriaForm.cafeteriaImageUrl || '',
            branch_id: branchCafeteriaForm.selectedBranchId,
          })
        });
        const data = await res.json();
        if (data.success) {
          Alert.alert('Success', 'Cafeteria updated successfully!');
          setBranchCafeteriaForm({
            branchName: '',
            cafeteriaName: '',
            selectedBranchId: '',
            cafeteriaImageUrl: ''
          });
          fetchCafeterias();
        } else {
          Alert.alert('Error', data.message || 'Failed to update cafeteria');
        }
      } catch (error) {
        Alert.alert('Error', 'Failed to update cafeteria');
      }
      return;
    }

    // Validate cafeteria requires branch selection
    if (branchCafeteriaForm.cafeteriaName && !branchCafeteriaForm.branchName && !branchCafeteriaForm.selectedBranchId) {
      Alert.alert('Error', 'Please select a branch for the cafeteria');
      return;
    }

    try {
      let createdBranchId = null;
      // Always create branch if branchName is provided
      if (branchCafeteriaForm.branchName) {
        const branchName = branchCafeteriaForm.branchName.trim();
        const formattedBranchName = branchName.startsWith('Branch ')
          ? branchName
          : `${branchName}`;
        const res = await fetch(`${API_BASE_URL}/api/menu/branches`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name: formattedBranchName })
        });
        const data = await res.json();
        if (data.success && (data.branchId || data.id)) {
          createdBranchId = data.branchId || data.id;
        } else {
          Alert.alert('Error', data.message || 'Failed to add branch');
          return;
        }
      }
      // Always use backend-generated branchId for cafeteria
      if (branchCafeteriaForm.cafeteriaName) {
        let targetBranchId = createdBranchId;
        if (!targetBranchId && branchCafeteriaForm.selectedBranchId) {
          targetBranchId = parseInt(branchCafeteriaForm.selectedBranchId);
        }
        if (!targetBranchId) {
          Alert.alert('Error', 'No valid branch selected for cafeteria');
          return;
        }
        let imageUrl = branchCafeteriaForm.cafeteriaImageUrl?.trim();
        const res = await fetch(`${API_BASE_URL}/api/menu/cafeterias`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: branchCafeteriaForm.cafeteriaName,
            branchId: targetBranchId,
            imageUrl: imageUrl || ''
          })
        });
        const data = await res.json();
        if (!data.success) {
          Alert.alert('Error', data.message || 'Failed to add cafeteria');
          return;
        }
      }
      Alert.alert('Success', 'Branch/Cafeteria added successfully!');
      setBranchCafeteriaForm({ branchName: '', cafeteriaName: '', selectedBranchId: '', cafeteriaImageUrl: '' });
      fetchBranches();
      fetchCafeterias();
    } catch (error) {
      Alert.alert('Error', 'Failed to add branch/cafeteria');
    }
  };

  const getCafeteriaName = (cafeteriaId: number) => {
    const cafeteria = allCafeterias.find(c => c.id === cafeteriaId);
    return cafeteria ? cafeteria.name : `Cafeteria ${cafeteriaId}`;
  };

  const OrderCard: React.FC<{order: OrderData, fetchOrders: () => void}> = ({ order, fetchOrders }) => {

    const [updating, setUpdating] = React.useState(false);
    const [orderStatus, setOrderStatus] = React.useState(order.orderStatus || order.order_status || 'pending');

    React.useEffect(() => {
      setOrderStatus(order.orderStatus || order.order_status || 'pending');
    }, [order.orderStatus, order.order_status]);

    const statusOptions = [
      { label: 'Pending', value: 'pending' },
      { label: 'Preparing', value: 'preparing' },
      { label: 'Ready', value: 'ready' },
      { label: 'Delivered', value: 'delivered' }
    ];

    const handleStatusChange = async (newStatus: string) => {
      if (newStatus === orderStatus) return;
      setUpdating(true);
      try {
        const res = await fetch(`${API_BASE_URL}/api/orders/${order.orderId}/status`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ order_status: newStatus })
        });
        const data = await res.json();
        if (data.success) {
          setOrderStatus(newStatus);
          // Do not call fetchOrders() immediately; let polling/refresh update orders
        } else {
          Alert.alert('Error', data.message || 'Failed to update status');
        }
      } catch (e) {
        Alert.alert('Error', 'Failed to update status');
      } finally {
        setUpdating(false);
      }
    };

    return (
      <View key={order.orderId} style={styles.orderCard}>
        <View style={styles.orderHeader}>
          <Text style={styles.orderId}>Order ID: {order.orderId}</Text>
          <Text style={styles.orderTime}>{order.orderTime}</Text>
        </View>
        <View style={styles.orderInfo}>
          <Text style={styles.infoText}>Customer: {order.userName}</Text>
          <Text style={styles.infoText}>Email: {order.userEmail}</Text>
          <Text style={styles.infoText}>Branch: {getBranchName(order.branchId)}</Text>
          <Text style={styles.infoText}>Cafeteria: {getCafeteriaName(order.cafeteriaId)}</Text>
        </View>
        <View style={styles.divider} />
        <Text style={styles.sectionTitle}>Order Status:</Text>
        <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 8 }}>
          <Picker
            selectedValue={orderStatus}
            enabled={!updating}
            style={{ flex: 1 }}
            onValueChange={handleStatusChange}
          >
            {statusOptions.map(opt => (
              <Picker.Item label={opt.label} value={opt.value} key={opt.value} />
            ))}
          </Picker>
        </View>


      <View style={styles.divider} />
      
      <Text style={styles.sectionTitle}>Items:</Text>
      {order.cart.map((item, idx) => (
        <View key={idx} style={styles.itemRow}>
          <Image source={{ uri: item.image }} style={styles.itemImage} />
          <View style={{ flex: 1 }}>
            <Text style={styles.itemName}>{item.name}</Text>
            <Text style={styles.itemQty}>Qty: {item.quantity}</Text>
          </View>
          <Text style={styles.itemPrice}>
            ₹{(typeof item.price === 'number'
              ? item.price * item.quantity 
              : parseFloat(item.price.replace(/[^\d.]/g, '')) * item.quantity 
            ).toFixed(2)}
          </Text>
        </View>
      ))}

      <View style={styles.divider} />
      
      <View style={styles.summaryRow}>
        <Text>Subtotal</Text>
        <Text>₹{order.itemAmount.toFixed(2)}</Text>
      </View>
      <View style={styles.summaryRow}>
        <Text>CGST (18%)</Text>
        <Text>₹{order.cgstAmount.toFixed(2)}</Text>
      </View>
      <View style={styles.summaryRow}>
        <Text>SGST (12%)</Text>
        <Text>₹{order.sgstAmount.toFixed(2)}</Text>
      </View>
      <View style={styles.summaryRow}>
        <Text style={styles.totalLabel}>Total</Text>
        <Text style={styles.totalLabel}>₹{order.total.toFixed(2)}</Text>
      </View>
    </View>
  );
  };

  const renderSuperAdminTab = () => {
    if (activeSection === 'orders') {
      return (
        <ScrollView 
          style={styles.tabContent}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        >
          <Text style={styles.tabTitle}>All Orders - Super Admin View</Text>
          <Text style={styles.tabSubtitle}>Total Orders: {orders.length}</Text>
          {orders.map(order => <OrderCard key={order.orderId} order={order} fetchOrders={fetchOrders} />)}
        </ScrollView>
      );
    } else if (activeSection === 'employees') {
      return renderEmployeeManagement();
    } else {
      return renderSuperAdminMenuForm();
    }
  };

  const handleDeleteBranch = async (branchId: number) => {
    try {
      // TODO: Implement backend DELETE logic for branch and associated data
      // After deletion, refetch all branches/cafeterias/menu items from backend
      Alert.alert('Success', 'Branch and all associated data deleted successfully!');
    } catch (error) {
      Alert.alert('Error', 'Failed to delete branch');
    }
  };

  const renderEmployeeManagement = () => {
    return (
      <ScrollView style={styles.tabContent}>
        <Text style={styles.tabTitle}>Employee Management - Super Admin</Text>
        
        {/* Employee Statistics */}
        {employeeStats && (
          <View style={styles.formContainer}>
            <Text style={styles.sectionTitle}>Employee Statistics</Text>
            <Text style={styles.formLabel}>Total Employees: {employeeStats.totalEmployees}</Text>
            {employeeStats.branchStats && employeeStats.branchStats.length > 0 && (
              <View style={{ marginTop: 10 }}>
                <Text style={styles.formLabel}>By Branch:</Text>
                {employeeStats.branchStats.map((stat: any, index: number) => (
                  <Text key={index} style={styles.infoText}>
                    • {stat.branch}: {stat.count} employees
                  </Text>
                ))}
              </View>
            )}
          </View>
        )}

        {/* Import/Export Section */}
        <View style={styles.formContainer}>
          <Text style={styles.sectionTitle}>Bulk Employee Import/Export</Text>
          
          {/* File Upload Section */}
          <Text style={styles.formLabel}>Upload Excel File to Import Employees</Text>
          <TouchableOpacity 
            style={[styles.submitButton, { backgroundColor: PURPLE }]} 
            onPress={selectFile}
            disabled={uploadLoading}
          >
            <Text style={styles.submitButtonText}>
              Choose Excel File
            </Text>
          </TouchableOpacity>

          {/* Selected File Display */}
          {selectedFileName && (
            <View style={{ backgroundColor: '#e3f2fd', padding: 10, borderRadius: 5, marginTop: 10 }}>
              <Text style={{ color: '#1976d2' }}>📄 Selected: {selectedFileName}</Text>
              {!uploadLoading && !isImported && (
                <TouchableOpacity 
                  style={[styles.submitButton, { backgroundColor: '#28a745', marginTop: 10 }]} 
                  onPress={exportToDatabase}
                >
                  <Text style={styles.submitButtonText}>Export to Database</Text>
                </TouchableOpacity>
              )}
            </View>
          )}


          {/* Loading State */}
          {uploadLoading && (
            <View style={{ backgroundColor: '#fff3cd', padding: 10, borderRadius: 5, marginTop: 10 }}>
              <Text style={{ color: '#856404' }}>⏳ Exporting to database...</Text>
            </View>
          )}

          {/* Import Status */}
          {isImported && (
            <View style={{ backgroundColor: '#d4edda', padding: 10, borderRadius: 5, marginTop: 10 }}>
              <Text style={{ color: '#155724' }}>✅ Employees successfully imported to database!</Text>
              <TouchableOpacity 
                style={[styles.submitButton, { backgroundColor: '#6c757d', marginTop: 10, paddingVertical: 8 }]} 
                onPress={() => {
                  setIsImported(false);
                  setUploadedEmployees([]);
                  setSelectedFileName('');
                }}
              >
                <Text style={[styles.submitButtonText, { fontSize: 14 }]}>Import More Employees</Text>
              </TouchableOpacity>
            </View>
          )}

          {/* Preview Section */}
          {uploadedEmployees.length > 0 && (
            <View style={{ marginTop: 15 }}>
              <Text style={styles.formLabel}>Recently Imported Employees (Preview):</Text>
              <ScrollView horizontal style={{ marginTop: 10 }}>
                <View>
                  {uploadedEmployees.slice(0, 5).map((employee: any, index: number) => (
                    <View key={index} style={styles.employeePreviewCard}>
                      <Text style={styles.employeePreviewText}>Name: {employee.fullName}</Text>
                      <Text style={styles.employeePreviewText}>ID: {employee.employeeId}</Text>
                      <Text style={styles.employeePreviewText}>Email: {employee.email}</Text>
                      <Text style={styles.employeePreviewText}>Branch: {employee.branch}</Text>
                    </View>
                  ))}
                </View>
              </ScrollView>
            </View>
          )}

          {/* Export All Employees Button */}
          <TouchableOpacity 
            style={[styles.submitButton, { backgroundColor: GREEN, marginTop: 20 }]} 
            onPress={handleExportEmployees}
          >
            <Text style={styles.submitButtonText}>Export All Employees to Excel</Text>
          </TouchableOpacity>
        </View>

        {/* Instructions */}
        {/* <View style={styles.formContainer}>
          <Text style={styles.sectionTitle}>Direct Employee Import Process</Text>
          <Text style={styles.infoText}>1. <Text style={{fontWeight: 'bold'}}>Choose Excel File:</Text> Select file with columns: fullName, employeeId, email, phone, password, branch</Text>
          <Text style={styles.infoText}>2. <Text style={{fontWeight: 'bold'}}>Automatic Import:</Text> File is validated and employees are imported directly to database</Text>
          <Text style={styles.infoText}>• Use "Export All Employees" to download existing employee data anytime</Text>
          <Text style={styles.infoText}>• No bulk registration needed - employees can login immediately after import</Text>
        </View> */}
      </ScrollView>
    );
  };

  const renderSuperAdminMenuForm = () => {
    return (
      <ScrollView style={styles.tabContent}>
        <Text style={styles.tabTitle}>Manage Branches & Cafeterias - Super Admin</Text>
        {/* Super Admin Add Menu Tabs */}
        {/* Super Admin Add Menu Tabs */}
        <View style={{ flexDirection: 'row', marginTop: 32, marginBottom: 16 }}>
          <TouchableOpacity
            style={[styles.tab, superAdminMenuTab === 'branch' && styles.activeTab]}
            onPress={() => setSuperAdminMenuTab('branch')}
          >
            <Text style={[styles.tabText, superAdminMenuTab === 'branch' && styles.activeTabText]}>Add Branch/Cafeteria</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.tab, superAdminMenuTab === 'menu' && styles.activeTab]}
            onPress={() => setSuperAdminMenuTab('menu')}
          >
            <Text style={[styles.tabText, superAdminMenuTab === 'menu' && styles.activeTabText]}>Add Menu/Category</Text>
          </TouchableOpacity>
        </View>
        {superAdminMenuTab === 'branch' ? (
          <>
            {/* Branch/Cafeteria Form and Lists */}
            <View style={styles.formContainer}>
              <Text style={styles.sectionTitle}>Add New</Text>
              <Text style={styles.formLabel}>Branch Name (optional)</Text>
              <TextInput
                style={styles.formInput}
                value={branchCafeteriaForm.branchName}
                onChangeText={(text) => setBranchCafeteriaForm({...branchCafeteriaForm, branchName: text})}
                placeholder="Enter branch name"
              />
              <Text style={styles.formLabel}>Cafeteria Name (optional)</Text>
              <TextInput
                style={styles.formInput}
                value={branchCafeteriaForm.cafeteriaName}
                onChangeText={(text) => setBranchCafeteriaForm({...branchCafeteriaForm, cafeteriaName: text})}
                placeholder="Enter cafeteria name"
              />
              {/* Cafeteria Image URL Field */}
              {branchCafeteriaForm.cafeteriaName && (
                <>
                  <Text style={styles.formLabel}>Cafeteria Image URL (optional)</Text>
                  <TextInput
                    style={styles.formInput}
                    value={branchCafeteriaForm.cafeteriaImageUrl || ''}
                    onChangeText={(text) => setBranchCafeteriaForm({...branchCafeteriaForm, cafeteriaImageUrl: text})}
                    placeholder="e.g. https://..."
                    autoCapitalize="none"
                  />
                </>
              )}

              {branchCafeteriaForm.cafeteriaName && (
                <>
                  <Text style={styles.formLabel}>Select Branch for Cafeteria (required if adding cafeteria)</Text>
                  <View style={styles.pickerContainer}>
                    <Picker
                      selectedValue={branchCafeteriaForm.selectedBranchId}
                      onValueChange={(itemValue) => setBranchCafeteriaForm({...branchCafeteriaForm, selectedBranchId: itemValue})}
                      style={styles.picker}
                    >
                      <Picker.Item label="Choose branch..." value="" />
                      {allBranches.map((branch: any) => (
                        <Picker.Item key={branch.id} label={branch.name} value={branch.id.toString()} />
                      ))}
                    </Picker>
                  </View>
                </>
              )}
              <TouchableOpacity style={styles.submitButton} onPress={handleAddBranchCafeteria}>
                <Text style={styles.submitButtonText}>Add Branch/Cafeteria</Text>
              </TouchableOpacity>
            </View>

            {/* Cafeteria Grid Section */}
            <View style={{ marginTop: 24 }}>
              <Text style={styles.sectionTitle}>Existing Cafeterias</Text>
              {allCafeterias.length === 0 ? (
                <Text style={styles.formLabel}>No cafeterias found.</Text>
              ) : (
                <View>
                  {allCafeterias.map((cafeteria: any) => (
                    <View key={cafeteria.id} style={styles.listRow}>
                      <Text style={styles.listRowName} numberOfLines={1}>{cafeteria.name}</Text>
                      <TouchableOpacity
                        style={[styles.gridActionButton, styles.gridUpdateButton, { marginLeft: 8 }]}
                        onPress={() => handleUpdateCafeteria(cafeteria)}
                      >
                        <Text style={styles.gridActionButtonText}>Update</Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={[styles.gridActionButton, styles.gridDeleteButton, { marginLeft: 8 }]}
                        onPress={() => handleDeleteCafeteria(cafeteria.id)}
                      >
                        <Text style={styles.gridActionButtonText}>Delete</Text>
                      </TouchableOpacity>
                    </View>
                  ))}
                </View>
              )}
            </View>
          </>
            
            
           
        ) : (
          <View style={{ marginTop: 16 }}>
            {renderMenuItemForm()}
          </View>
        )}
      </ScrollView>
    );
  };

  const renderBranchAdminTab = () => {
    if (activeSection === 'orders') {
      const filteredOrders = selectedBranch 
        ? orders.filter(order => order.branchId === selectedBranch)
        : [];
      
      const branchesWithData = getBranchesWithData();
      
      return (
        <ScrollView 
          style={styles.tabContent}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        >
          <Text style={styles.tabTitle}>Orders by Branch - Branch Admin View</Text>
          
          <View style={styles.selectorContainer}>
            <Text style={styles.selectorLabel}>Select Branch:</Text>
            <View style={styles.pickerContainer}>
              <Picker
                selectedValue={selectedBranch}
                onValueChange={setSelectedBranch}
                style={styles.picker}
              >
                <Picker.Item label="Select a branch" value={null} />
                {branchesWithData.map(branch => {
                  // Ensure branch name is properly formatted
                  const displayName = branch.name && branch.name.toString().startsWith('Branch ') 
                    ? branch.name 
                    : `Branch ${branch.name || branch.id}`;
                  return (
                    <Picker.Item 
                      key={branch.id} 
                      label={displayName} 
                      value={branch.id} 
                    />
                  );
                })}
              </Picker>
            </View>
          </View>

          {selectedBranch ? (
            <View style={styles.groupSection}>
              <Text style={styles.groupTitle}>
                {getBranchName(selectedBranch)} ({filteredOrders.length} orders)
              </Text>
              {filteredOrders.length > 0 ? (
                filteredOrders.map(order => <OrderCard key={order.orderId} order={order} fetchOrders={fetchOrders} />)
              ) : (
                <Text style={styles.noOrdersText}>No orders found for this branch.</Text>
              )}
            </View>
          ) : (
            <Text style={styles.selectPromptText}>Please select a branch to view orders.</Text>
          )}
        </ScrollView>
      );
    } else {
      return renderMenuItemForm();
    }
  };

  const renderCafeteriaAdminTab = () => {
    if (activeSection === 'orders') {
      const filteredOrders = selectedCafeteria 
        ? orders.filter(order => order.cafeteriaId === selectedCafeteria)
        : [];
      
      const cafeteriasWithData = getCafeteriasWithData();
      
      return (
        <ScrollView 
          style={styles.tabContent}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        >
          <Text style={styles.tabTitle}>Orders by Cafeteria - Cafeteria Admin View</Text>
          
          <View style={styles.selectorContainer}>
            <Text style={styles.selectorLabel}>Select Cafeteria:</Text>
            <View style={styles.pickerContainer}>
              <Picker
                selectedValue={selectedCafeteria}
                onValueChange={setSelectedCafeteria}
                style={styles.picker}
              >
                <Picker.Item label="Select a cafeteria" value={null} />
                {cafeteriasWithData.map(cafeteria => (
                  <Picker.Item key={cafeteria.id} label={cafeteria.name} value={cafeteria.id} />
                ))}
              </Picker>
            </View>
          </View>

          {selectedCafeteria ? (
            <View style={styles.groupSection}>
              <Text style={styles.groupTitle}>
                {getCafeteriaName(selectedCafeteria)} ({filteredOrders.length} orders)
              </Text>
              {filteredOrders.length > 0 ? (
                filteredOrders.map(order => <OrderCard key={order.orderId} order={order} fetchOrders={fetchOrders} />)
              ) : (
                <Text style={styles.noOrdersText}>No orders found for this cafeteria.</Text>
              )}
            </View>
          ) : (
            <Text style={styles.selectPromptText}>Please select a cafeteria to view orders.</Text>
          )}
        </ScrollView>
      );
    } else {
      return renderMenuItemForm();
    }
  };

  const renderMenuItemForm = () => {
    const getFormTitle = () => {
      if (activeTab === 'branch') return 'Add New Menu Item - Branch Admin';
      if (activeTab === 'cafeteria') return 'Add New Menu Item - Cafeteria Admin';
      return 'Add New Menu Item';
    };

    const getCafeteriasForBranch = (branchId: number | null) => {
      if (!branchId) return [];
      return allCafeterias.filter((cafeteria: any) => cafeteria.branchId === branchId);
    };

    const availableCafeterias = getCafeteriasForBranch(menuForm.branchId);

    return (
      <ScrollView style={styles.tabContent}>
        <Text style={styles.tabTitle}>{getFormTitle()}</Text>
        
        <View style={styles.formContainer}>
          <Text style={styles.formLabel}>Menu Item Name (required)</Text>
          <TextInput
            style={styles.formInput}
            value={menuForm.name}
            onChangeText={(text) => setMenuForm({...menuForm, name: text})}
            placeholder="Enter menu item name"
          />
          
          <Text style={styles.formLabel}>Description (required)</Text>
          <TextInput
            style={[styles.formInput, styles.textArea]}
            value={menuForm.description}
            onChangeText={(text) => setMenuForm({...menuForm, description: text})}
            placeholder="Enter description"
            multiline
          />
          
          <Text style={styles.formLabel}>Price (required)</Text>
          <TextInput
            style={styles.formInput}
            value={menuForm.price}
            onChangeText={(text) => setMenuForm({...menuForm, price: text})}
            placeholder="Enter price"
            keyboardType="numeric"
          />
          
          <Text style={styles.formLabel}>Image (required)</Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 12 }}>
            <TouchableOpacity onPress={pickMenuImage} style={{ marginRight: 8 }}>
              <View style={{ width: 44, height: 44, borderRadius: 8, backgroundColor: '#eee', justifyContent: 'center', alignItems: 'center' }}>
                {menuForm.imageUrl ? (
                  <Image source={{ uri: menuForm.imageUrl }} style={{ width: 44, height: 44, borderRadius: 8 }} />
                ) : (
                  <Text style={{ fontSize: 22, color: '#aaa' }}>+</Text>
                )}
              </View>
            </TouchableOpacity>
            <TextInput
              style={[styles.formInput, { flex: 1, marginBottom: 0 }]}
              value={menuForm.imageUrl}
              onChangeText={(text) => setMenuForm({...menuForm, imageUrl: text})}
              placeholder="Enter image URL or use upload"
              autoCapitalize="none"
            />
          </View>
          
          <Text style={styles.formLabel}>Category (required)</Text>
          <View style={styles.pickerContainer}>
            <Picker
              selectedValue={menuForm.category}
              onValueChange={(itemValue) => {
                if (itemValue === '__add_new__') {
                  setShowCategoryForm(true);
                  setMenuForm({...menuForm, category: ''});
                } else {
                  setMenuForm({...menuForm, category: itemValue});
                }
              }}
              style={styles.picker}
            >
              <Picker.Item label="Choose category..." value={null} />
              {allCategories.map((cat: any) => (
                <Picker.Item key={cat.id} label={cat.name} value={cat.id} />
              ))}
              <Picker.Item label="Add new category..." value="__add_new__" />
            </Picker>
          </View>
          {showCategoryForm && (
            <View style={styles.categoryFormContainer}>
              <Text style={styles.formLabel}>Category Name</Text>
              <TextInput
                style={styles.formInput}
                value={categoryForm.name}
                onChangeText={text => setCategoryForm({ ...categoryForm, name: text })}
                placeholder="e.g. Brunch"
              />
              <Text style={styles.formLabel}>Category Image URL</Text>
              <TextInput
                style={styles.formInput}
                value={categoryForm.image}
                onChangeText={text => setCategoryForm({ ...categoryForm, image: text })}
                placeholder="e.g. https://..."
              />
              <TouchableOpacity style={styles.submitButton} onPress={handleAddCategory}>
                <Text style={styles.submitButtonText}>Save Category</Text>
              </TouchableOpacity>
            </View>
          )}
          
          <Text style={styles.formLabel}>Branch (required)</Text>
          <View style={styles.pickerContainer}>
            <Picker
              selectedValue={menuForm.branchId}
              onValueChange={(itemValue) => setMenuForm({...menuForm, branchId: itemValue, cafeteriaId: null})}
              style={styles.picker}
            >
              <Picker.Item label="Choose branch..." value={null} />
              {allBranches.map((branch: any) => (
                <Picker.Item key={branch.id} label={branch.name} value={branch.id} />
              ))}
            </Picker>
          </View>
          
          {menuForm.branchId && (
            <>
              <Text style={styles.formLabel}>Cafeteria (required)</Text>
              <View style={styles.pickerContainer}>
                <Picker
                  selectedValue={menuForm.cafeteriaId}
                  onValueChange={(itemValue) => {
                    setMenuForm({...menuForm, cafeteriaId: itemValue});
                    setSelectedCafeteria(itemValue);
                  }}
                  style={styles.picker}
                >
                  <Picker.Item label="Choose cafeteria..." value={null} />
                  {availableCafeterias.map((cafeteria: any) => (
                    <Picker.Item 
                      key={cafeteria.id} 
                      label={cafeteria.name} 
                      value={cafeteria.id} 
                    />
                  ))}
                </Picker>
              </View>
            </>
          )}
          
          <TouchableOpacity style={styles.submitButton} onPress={handleAddMenuItem}>
            <Text style={styles.submitButtonText}>Add Menu Item</Text>
          </TouchableOpacity>
        </View>

        {/* Menu Items Grid Display */}
        <View style={{ marginTop: 24, paddingHorizontal: 15 }}>
          <Text style={styles.sectionTitle}>Current Menu Items</Text>
          <View>
            {displayedMenuItems.length === 0 ? (
              <Text style={{ textAlign: 'center', color: '#888', marginTop: 16 }}>No menu items found.</Text>
            ) : (
              displayedMenuItems.map((item: any) => (
                <View key={item.id} style={styles.listRow}>
                  <Text style={styles.listRowName} numberOfLines={1}>{item.name}</Text>
                  <TouchableOpacity
                    style={[styles.gridActionButton, styles.gridUpdateButton, { marginLeft: 8 }]}
                    onPress={() => handleUpdateMenuItem(item)}
                  >
                    <Text style={styles.gridActionButtonText}>Update</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.gridActionButton, styles.gridDeleteButton, { marginLeft: 8 }]}
                    onPress={() => handleDeleteMenuItem(item.id)}
                  >
                    <Text style={styles.gridActionButtonText}>Delete</Text>
                  </TouchableOpacity>
                </View>
              ))
            )}
          </View>
        </View>
      </ScrollView>
    );
  };

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity 
          style={styles.backButton} 
          onPress={() => navigation.goBack()}
        >
          <Text style={styles.backButtonText}>← Back</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Admin Dashboard</Text>
        <View style={styles.placeholder} />
      </View>

      {/* Section Navigation */}
      <View style={styles.sectionNavigation}>
        <TouchableOpacity
          style={[styles.sectionButton, activeSection === 'orders' && styles.activeSectionButton]}
          onPress={() => setActiveSection('orders')}
        >
          <Text style={[styles.sectionButtonText, activeSection === 'orders' && styles.activeSectionButtonText]}>
            Orders Management
          </Text>
        </TouchableOpacity>
        
        <TouchableOpacity
          style={[styles.sectionButton, activeSection === 'menu' && styles.activeSectionButton]}
          onPress={() => setActiveSection('menu')}
        >
          <Text style={[styles.sectionButtonText, activeSection === 'menu' && styles.activeSectionButtonText]}>
            Add Menu
          </Text>
        </TouchableOpacity>
        
        <TouchableOpacity
          style={[styles.sectionButton, activeSection === 'employees' && styles.activeSectionButton]}
          onPress={() => setActiveSection('employees')}
        >
          <Text style={[styles.sectionButtonText, activeSection === 'employees' && styles.activeSectionButtonText]}>
            Employee Management
          </Text>
        </TouchableOpacity>
      </View>

      {/* Tab Navigation */}
      <View style={styles.tabContainer}>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'super' && styles.activeTab]}
          onPress={() => setActiveTab('super')}
        >
          <Text style={[styles.tabText, activeTab === 'super' && styles.activeTabText]}>
            Super Admin
          </Text>
        </TouchableOpacity>
        
        <TouchableOpacity
          style={[styles.tab, activeTab === 'branch' && styles.activeTab]}
          onPress={() => setActiveTab('branch')}
        >
          <Text style={[styles.tabText, activeTab === 'branch' && styles.activeTabText]}>
            Branch Admin
          </Text>
        </TouchableOpacity>
        
        <TouchableOpacity
          style={[styles.tab, activeTab === 'cafeteria' && styles.activeTab]}
          onPress={() => setActiveTab('cafeteria')}
        >
          <Text style={[styles.tabText, activeTab === 'cafeteria' && styles.activeTabText]}>
            Cafeteria Admin
          </Text>
        </TouchableOpacity>
      </View>

      {/* Tab Content */}
      {activeTab === 'super' && renderSuperAdminTab()}
      {activeTab === 'branch' && renderBranchAdminTab()}
      {activeTab === 'cafeteria' && renderCafeteriaAdminTab()}
    </View>
  );
}

const styles = StyleSheet.create({
  actionButtons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 10,
  },
  gridActionButton: {
    flex: 1,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 6,
    marginHorizontal: 4,
  },
  gridUpdateButton: {
    backgroundColor: ORANGE,
  },
  gridDeleteButton: {
    backgroundColor: '#dc3545',
  },
  gridActionButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
    textAlign: 'center',
  },
  sectionNavigation: {
    flexDirection: 'row',
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#e9ecef',
  },
  // List row style for menu items
  listRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    borderRadius: 10,
    paddingVertical: 14,
    paddingHorizontal: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 3,
    elevation: 2,
  },
  listRowName: {
    flex: 1,
    fontSize: 15,
    fontWeight: '600',
    color: '#333',
  },
  cafeteriaGridItem: {
    width: '48%',
    marginBottom: 15,
    backgroundColor: '#fff',
    borderRadius: 10,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  cafeteriaImage: {
    width: '100%',
    height: 100,
    backgroundColor: '#f0f0f0',
  },
  cafeteriaInfo: {
    padding: 12,
  },
  cafeteriaName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 4,
  },
  branchName: {
    fontSize: 14,
    color: '#666',
  },
  addCategoryButton: {
    backgroundColor: '#f0ad4e',
    borderRadius: 5,
    paddingVertical: 8,
    paddingHorizontal: 12,
    alignSelf: 'flex-start',
    marginTop: 10,
    marginBottom: 10,
  },
  addCategoryButtonText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 15,
  },
  categoryFormContainer: {
    backgroundColor: '#fff8e1',
    borderRadius: 8,
    padding: 12,
    marginBottom: 12,
    marginTop: 4,
    borderWidth: 1,
    borderColor: '#f0ad4e',
  },
  submitButtonText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 16,
    textAlign: 'center',
  },
  container: {
    flex: 1,
    backgroundColor: '#f8f9fa',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    paddingTop: 50,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#e9ecef',
  },
  backButton: {
    padding: 8,
  },
  backButtonText: {
    color: ORANGE,
    fontSize: 16,
    fontWeight: '600',
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
  },
  placeholder: {
    width: 60,
  },
  tabContainer: {
    flexDirection: 'row',
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#e9ecef',
  },
  tab: {
    flex: 1,
    paddingVertical: 16,
    alignItems: 'center',
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  activeTab: {
    borderBottomColor: ORANGE,
  },
  tabText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#666',
  },
  activeTabText: {
    color: ORANGE,
  },
  tabContent: {
    flex: 1,
    padding: 16,
  },
  tabTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 8,
  },
  tabSubtitle: {
    fontSize: 16,
    color: '#666',
    marginBottom: 20,
  },
  groupSection: {
    marginBottom: 24,
  },
  groupTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: ORANGE,
    marginBottom: 12,
    paddingBottom: 8,
    borderBottomWidth: 2,
    borderBottomColor: ORANGE,
  },
  orderCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
    borderLeftWidth: 4,
    borderLeftColor: ORANGE,
  },
  orderHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  orderId: {
    fontSize: 18,
    fontWeight: 'bold',
    color: ORANGE,
  },
  orderTime: {
    fontSize: 14,
    color: '#666',
  },
  orderInfo: {
    marginBottom: 12,
  },
  infoText: {
    fontSize: 14,
    color: '#333',
    marginBottom: 4,
  },
  divider: {
    height: 1,
    backgroundColor: '#e9ecef',
    marginVertical: 12,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 8,
  },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  itemImage: {
    width: 40,
    height: 40,
    borderRadius: 8,
    marginRight: 12,
  },
  itemName: {
    fontSize: 16,
    fontWeight: '500',
    color: '#333',
  },
  itemQty: {
    fontSize: 14,
    color: '#666',
  },
  itemPrice: {
    fontSize: 16,
    fontWeight: '600',
    color: ORANGE,
    marginLeft: 8,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginVertical: 2,
  },
  totalLabel: {
    fontSize: 16,
    fontWeight: 'bold',
    color: ORANGE,
  },
  selectorContainer: {
    backgroundColor: '#fff',
    borderRadius: 8,
    padding: 16,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  selectorLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 8,
  },
  pickerContainer: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 6,
    backgroundColor: '#fafbfc',
  },
  picker: {
    height: 50,
    width: '100%',
  },
  noOrdersText: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
    fontStyle: 'italic',
    marginTop: 20,
    padding: 20,
  },
  selectPromptText: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
    marginTop: 40,
    padding: 20,
    fontStyle: 'italic',
  },
  formContainer: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 20,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  formLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 8,
    marginTop: 12,
  },
  formInput: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 16,
    backgroundColor: '#fafbfc',
    marginBottom: 12,
  },
  textArea: {
    height: 80,
    textAlignVertical: 'top',
  },
  submitButton: {
    backgroundColor: ORANGE,
    borderRadius: 8,
    paddingVertical: 14,
    paddingHorizontal: 24,
    alignItems: 'center',
    marginTop: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
  },
  sectionButton: {
    flex: 1,
    paddingVertical: 16,
    alignItems: 'center',
    borderBottomWidth: 3,
    borderBottomColor: 'transparent',
  },
  activeSectionButton: {
    borderBottomColor: ORANGE,
  },
  sectionButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#666',
  },
  activeSectionButtonText: {
    color: ORANGE,
  },
  deleteButton: {
    backgroundColor: '#dc3545',
    borderRadius: 6,
    paddingVertical: 8,
    paddingHorizontal: 12,
    alignItems: 'center',
    marginLeft: 8,
  },
  deleteButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
  employeePreviewCard: {
    backgroundColor: '#f8f9fa',
    borderRadius: 8,
    padding: 12,
    marginRight: 10,
    marginBottom: 10,
    minWidth: 200,
    borderWidth: 1,
    borderColor: '#dee2e6',
  },
  employeePreviewText: {
    fontSize: 14,
    color: '#333',
    marginBottom: 4,
  },
});
