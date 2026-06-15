import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, Alert } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { Pharmacy } from '../types';
import { fetchPharmacies, deletePharmacy } from '../services/database';

interface PharmaciesScreenProps {
  navigation: any;
}

const PharmaciesScreen: React.FC<PharmaciesScreenProps> = ({ navigation }) => {
  const [pharmacies, setPharmacies] = useState<Pharmacy[]>([]);

  useEffect(() => {
    loadPharmacies();
    const unsubscribe = navigation.addListener('focus', loadPharmacies);
    return unsubscribe;
  }, []);

  const loadPharmacies = async () => {
    try {
      const data = await fetchPharmacies();
      setPharmacies(data);
    } catch (error) {
      console.error('Failed to load pharmacies:', error);
    }
  };

  const handleDelete = (id: string, name: string) => {
    Alert.alert(
      'Delete Pharmacy',
      `Are you sure you want to delete ${name}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await deletePharmacy(id);
              loadPharmacies();
            } catch (error) {
              console.error('Failed to delete pharmacy:', error);
            }
          },
        },
      ]
    );
  };

  const renderPharmacy = ({ item }: { item: Pharmacy }) => (
    <TouchableOpacity
      style={styles.pharmacyItem}
      onPress={() => navigation.navigate('PharmacyForm', { pharmacy: item })}
    >
      <View style={styles.pharmacyInfo}>
        <Text style={styles.pharmacyName}>{item.name}</Text>
        <Text style={styles.pharmacyAddress}>{item.address}</Text>
        {item.phone && <Text style={styles.pharmacyPhone}>{item.phone}</Text>}
      </View>
      <TouchableOpacity
        style={styles.deleteButton}
        onPress={() => handleDelete(item.id, item.name)}
      >
        <MaterialIcons name="delete" size={24} color="#FF5252" />
      </TouchableOpacity>
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Pharmacies</Text>
        <TouchableOpacity
          style={styles.addButton}
          onPress={() => navigation.navigate('PharmacyForm')}
        >
          <MaterialIcons name="add" size={24} color="#fff" />
        </TouchableOpacity>
      </View>

      {pharmacies.length === 0 ? (
        <View style={styles.emptyState}>
          <MaterialIcons name="local-pharmacy" size={64} color="#ccc" />
          <Text style={styles.emptyText}>No pharmacies added yet</Text>
          <Text style={styles.emptySubtext}>Add your first pharmacy to get started</Text>
        </View>
      ) : (
        <FlatList
          data={pharmacies}
          renderItem={renderPharmacy}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.list}
        />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333',
  },
  addButton: {
    backgroundColor: '#2196F3',
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  list: {
    padding: 16,
  },
  pharmacyItem: {
    flexDirection: 'row',
    backgroundColor: '#fff',
    padding: 16,
    marginBottom: 8,
    borderRadius: 8,
    alignItems: 'center',
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.2,
    shadowRadius: 1.41,
  },
  pharmacyInfo: {
    flex: 1,
  },
  pharmacyName: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 4,
  },
  pharmacyAddress: {
    fontSize: 14,
    color: '#666',
    marginBottom: 2,
  },
  pharmacyPhone: {
    fontSize: 14,
    color: '#666',
  },
  deleteButton: {
    padding: 8,
  },
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 32,
  },
  emptyText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#666',
    marginTop: 16,
    marginBottom: 8,
  },
  emptySubtext: {
    fontSize: 14,
    color: '#999',
    textAlign: 'center',
  },
});

export default PharmaciesScreen;