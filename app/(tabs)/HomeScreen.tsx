import React from 'react';
import { View, StyleSheet, Image, Text, TouchableOpacity, Dimensions, SafeAreaView } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../AppNavigator';

const { width } = Dimensions.get('window');

type Props = NativeStackScreenProps<RootStackParamList, 'Home'>;

export default function HomeScreen({ navigation }: Props) {
  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.container}>
        <View style={styles.centerContent}>
          <Text style={styles.welcome}>Welcome to FlavorTown!</Text>
          <Image
            source={require('@/assets/images/catalyst-logo.png')}
            style={styles.logo}
            resizeMode="contain"
          />
          <Text style={styles.headline}>Fast, Fresh, and Flavorful!</Text>
          <Image
            source={{ uri: 'https://images.unsplash.com/photo-1571091718767-18b5b1457add?ixlib=rb-1.2.1&ixid=eyJhcHBfaWQiOjEyMDd9&w=1000&q=80' }}
            style={styles.foodImage}
            resizeMode="cover"
          />
          <Text style={styles.orderNow}>Order Now</Text>
          <TouchableOpacity style={styles.menuButton} onPress={() => navigation.navigate('Menu')}>
            <Text style={styles.menuButtonText}>View Menu</Text>
          </TouchableOpacity>
        </View>
      </View>
    </SafeAreaView>
  );
}

const IMAGE_WIDTH = width * 0.88;
const IMAGE_HEIGHT = IMAGE_WIDTH * 0.6;

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#fff',
  },
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#fff',
    paddingVertical: 0,
  },
  centerContent: {
    alignItems: 'center',
    width: '100%',
    gap: 10,
  },
  welcome: {
    fontSize: 20,
    fontWeight: '600',
    color: '#222',
    textAlign: 'center',
    marginTop: -60,
    marginBottom: 4, 
  },
  logo: {
    width: 180,
    height: 48,
    marginTop: 0,
    marginBottom: 4, 
  },
  headline: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#222',
    marginTop: 10,
    marginBottom: 18, 
    textAlign: 'center',
  },
  foodImage: {
    width: IMAGE_WIDTH,
    height: IMAGE_HEIGHT,
    borderRadius: 24,
    marginBottom: 18, 
  },
  orderNow: {
    fontSize: 18,
    fontWeight: '600',
    color: '#222',
    marginTop: 10, 
    marginBottom: 10,
    textAlign: 'center',
  },
  menuButton: {
    width: IMAGE_WIDTH,
    height: 54,
    borderRadius: 14,
    borderWidth: 2,
    borderColor: '#F6A623',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#fff',
    marginBottom: 10,
  },
  menuButtonText: {
    color: '#F6A623',
    fontWeight: 'bold',
    fontSize: 20,
  },
}); 