import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  ScrollView,
  Alert,
} from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { Prescriber } from '../types';
import { insertPrescriber, updatePrescriber } from '../services/database';

interface PrescriberFormScreenProps {
  navigation: any;
  route: {
    params?: {
      prescriber?: Prescriber;
    };
  };
}

const PrescriberFormScreen: React.FC<PrescriberFormScreenProps> = ({ navigation, route }) => {
  const prescriber = route.params?.prescriber;
  const isEditing = !!prescriber;

  const [formData, setFormData] = useState({
    name: prescriber?.name || '',
    address: prescriber?.address || '',
    phone: prescriber?.phone || '',
    specialty: prescriber?.specialty || '',
    notes: prescriber?.notes || '',
  });

  const handleSave = async () => {
    if (!formData.name.trim() || !formData.address.trim()) {
      Alert.alert('Error', 'Name and address are required');
      return;
    }

    try {
      if (isEditing && prescriber) {
        await updatePrescriber({ ...prescriber, ...formData });
      } else {
        await insertPrescriber(formData);
      }
      navigation.goBack();
    } catch (error) {
      console.error('Failed to save prescriber:', error);
      Alert.alert('Error', 'Failed to save prescriber');
    }
  };

  return (
    <ScrollView style={styles.container}>
      <View style={styles.form}>
        <Text style={styles.label}>Prescriber Name *</Text>
        <TextInput
          style={styles.input}
          value={formData.name}
          onChangeText={(text) => setFormData({ ...formData, name: text })}
          placeholder="Enter prescriber name"
        />

        <Text style={styles.label}>Address *</Text>
        <TextInput
          style={[styles.input, styles.textArea]}
          value={formData.address}
          onChangeText={(text) => setFormData({ ...formData, address: text })}
          placeholder="Enter address"
          multiline
          numberOfLines={3}
        />

        <Text style={styles.label}>Phone</Text>
        <TextInput
          style={styles.input}
          value={formData.phone}
          onChangeText={(text) => setFormData({ ...formData, phone: text })}
          placeholder="Enter phone number"
          keyboardType="phone-pad"
        />

        <Text style={styles.label}>Specialty</Text>
        <TextInput
          style={styles.input}
          value={formData.specialty}
          onChangeText={(text) => setFormData({ ...formData, specialty: text })}
          placeholder="e.g., Cardiologist, General Practitioner"
        />

        <Text style={styles.label}>Notes</Text>
        <TextInput
          style={[styles.input, styles.textArea]}
          value={formData.notes}
          onChangeText={(text) => setFormData({ ...formData, notes: text })}
          placeholder="Enter any additional notes"
          multiline
          numberOfLines={3}
        />

        <TouchableOpacity style={styles.saveButton} onPress={handleSave}>
          <Text style={styles.saveButtonText}>
            {isEditing ? 'Update Prescriber' : 'Add Prescriber'}
          </Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  form: {
    padding: 16,
  },
  label: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 8,
  },
  input: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    marginBottom: 16,
  },
  textArea: {
    height: 80,
    textAlignVertical: 'top',
  },
  saveButton: {
    backgroundColor: '#2196F3',
    padding: 16,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 16,
  },
  saveButtonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
  },
});

export default PrescriberFormScreen;