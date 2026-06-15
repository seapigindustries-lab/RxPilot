import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, Alert } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { Prescriber } from '../types';
import { fetchPrescribers, deletePrescriber } from '../services/database';

interface PrescribersScreenProps {
  navigation: any;
}

const PrescribersScreen: React.FC<PrescribersScreenProps> = ({ navigation }) => {
  const [prescribers, setPrescribers] = useState<Prescriber[]>([]);

  useEffect(() => {
    loadPrescribers();
    const unsubscribe = navigation.addListener('focus', loadPrescribers);
    return unsubscribe;
  }, []);

  const loadPrescribers = async () => {
    try {
      const data = await fetchPrescribers();
      setPrescribers(data);
    } catch (error) {
      console.error('Failed to load prescribers:', error);
    }
  };

  const handleDelete = (id: string, name: string) => {
    Alert.alert(
      'Delete Prescriber',
      `Are you sure you want to delete ${name}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await deletePrescriber(id);
              loadPrescribers();
            } catch (error) {
              console.error('Failed to delete prescriber:', error);
            }
          },
        },
      ]
    );
  };

  const renderPrescriber = ({ item }: { item: Prescriber }) => (
    <TouchableOpacity
      style={styles.prescriberItem}
      onPress={() => navigation.navigate('PrescriberForm', { prescriber: item })}
    >
      <View style={styles.prescriberInfo}>
        <Text style={styles.prescriberName}>{item.name}</Text>
        <Text style={styles.prescriberAddress}>{item.address}</Text>
        {item.specialty && <Text style={styles.prescriberSpecialty}>{item.specialty}</Text>}
        {item.phone && <Text style={styles.prescriberPhone}>{item.phone}</Text>}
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
        <Text style={styles.title}>Prescribers</Text>
        <TouchableOpacity
          style={styles.addButton}
          onPress={() => navigation.navigate('PrescriberForm')}
        >
          <MaterialIcons name="add" size={24} color="#fff" />
        </TouchableOpacity>
      </View>

      {prescribers.length === 0 ? (
        <View style={styles.emptyState}>
          <MaterialIcons name="person" size={64} color="#ccc" />
          <Text style={styles.emptyText}>No prescribers added yet</Text>
          <Text style={styles.emptySubtext}>Add your first prescriber to get started</Text>
        </View>
      ) : (
        <FlatList
          data={prescribers}
          renderItem={renderPrescriber}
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
  prescriberItem: {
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
  prescriberInfo: {
    flex: 1,
  },
  prescriberName: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 4,
  },
  prescriberAddress: {
    fontSize: 14,
    color: '#666',
    marginBottom: 2,
  },
  prescriberSpecialty: {
    fontSize: 14,
    color: '#2196F3',
    fontStyle: 'italic',
    marginBottom: 2,
  },
  prescriberPhone: {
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

export default PrescribersScreen;