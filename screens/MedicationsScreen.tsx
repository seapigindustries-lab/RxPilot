import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Alert,
  Modal,
} from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { Medication } from '../types';
import { fetchMedications, deleteMedication } from '../services/database';
import { useReminders } from '../contexts/ReminderContext';
import MedicationShapeIcon from '../components/MedicationShapeIcon';

interface MedicationsScreenProps {
  navigation: any;
}

const MedicationsScreen: React.FC<MedicationsScreenProps> = ({ navigation }) => {
  const [medications, setMedications] = useState<Medication[]>([]);
  const { scheduleReminders } = useReminders();

  useEffect(() => {
    loadMedications();
    const unsubscribe = navigation.addListener('focus', loadMedications);
    return unsubscribe;
  }, []);

  useEffect(() => {
    if (medications.length > 0) {
      scheduleReminders(medications);
    }
  }, [medications]);

  const loadMedications = async () => {
    try {
      const data = await fetchMedications();
      setMedications(data);
    } catch (error) {
      console.error('Failed to load medications:', error);
    }
  };

  const handleDelete = (id: string, name: string) => {
    Alert.alert(
      'Delete Medication',
      `Are you sure you want to delete ${name}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await deleteMedication(id);
              loadMedications();
            } catch (error) {
              console.error('Failed to delete medication:', error);
            }
          },
        },
      ]
    );
  };

  const getRefillStatus = (med: Medication) => {
    const daysLeft = Math.floor(med.quantity_on_hand / (med.unit_per_dose * med.doses_per_day));
    if (daysLeft <= med.refill_lead_days) {
      return { status: 'urgent', text: `Refill needed in ${daysLeft} days` };
    }
    if (daysLeft <= med.refill_lead_days + 7) {
      return { status: 'warning', text: `${daysLeft} days left` };
    }
    return { status: 'good', text: `${daysLeft} days left` };
  };

  const renderMedication = ({ item }: { item: Medication }) => {
    const refillStatus = getRefillStatus(item);
    
    return (
      <TouchableOpacity
        style={styles.medicationItem}
        onPress={() => navigation.navigate('MedicationForm', { medication: item })}
      >
        <View style={styles.medicationHeader}>
          <View style={styles.medicationInfo}>
            <View style={styles.nameContainer}>
              <MedicationShapeIcon shape={item.shape} size={24} />
              <Text style={styles.medicationName}>{item.name}</Text>
            </View>
            <Text style={styles.medicationStrength}>{item.strength} • {item.form}</Text>
          </View>
          <TouchableOpacity
            style={styles.deleteButton}
            onPress={() => handleDelete(item.id, item.name)}
          >
            <MaterialIcons name="delete" size={24} color="#FF5252" />
          </TouchableOpacity>
        </View>

        <View style={styles.medicationDetails}>
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Quantity:</Text>
            <Text style={styles.detailValue}>{item.quantity_on_hand}</Text>
          </View>
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Dose:</Text>
            <Text style={styles.detailValue}>{item.unit_per_dose} unit(s), {item.doses_per_day}x/day</Text>
          </View>
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Times:</Text>
            <Text style={styles.detailValue}>{item.take_times.join(', ')}</Text>
          </View>
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Refill:</Text>
            <Text
              style={[
                styles.detailValue,
                refillStatus.status === 'urgent' && styles.urgentText,
                refillStatus.status === 'warning' && styles.warningText,
                refillStatus.status === 'good' && styles.goodText,
              ]}
            >
              {refillStatus.text}
            </Text>
          </View>
        </View>

        {item.take_times.length > 0 && (
          <View style={styles.reminderTimes}>
            {item.take_times.map((time, index) => (
              <View key={index} style={styles.timeTag}>
                <MaterialIcons name="schedule" size={12} color="#2196F3" />
                <Text style={styles.timeText}>{time}</Text>
              </View>
            ))}
          </View>
        )}
      </TouchableOpacity>
    );
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Medications</Text>
        <TouchableOpacity
          style={styles.addButton}
          onPress={() => navigation.navigate('MedicationForm')}
        >
          <MaterialIcons name="add" size={24} color="#fff" />
        </TouchableOpacity>
      </View>

      {medications.length === 0 ? (
        <View style={styles.emptyState}>
          <MaterialIcons name="medication" size={64} color="#ccc" />
          <Text style={styles.emptyText}>No medications added yet</Text>
          <Text style={styles.emptySubtext}>Add your first medication to get started</Text>
        </View>
      ) : (
        <FlatList
          data={medications}
          renderItem={renderMedication}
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
  medicationItem: {
    backgroundColor: '#fff',
    padding: 16,
    marginBottom: 12,
    borderRadius: 8,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.2,
    shadowRadius: 1.41,
  },
  medicationHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  medicationInfo: {
    flex: 1,
  },
  nameContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  medicationName: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    marginLeft: 8,
  },
  medicationStrength: {
    fontSize: 14,
    color: '#666',
  },
  deleteButton: {
    padding: 4,
  },
  medicationDetails: {
    marginBottom: 12,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  detailLabel: {
    fontSize: 14,
    color: '#666',
    fontWeight: '500',
  },
  detailValue: {
    fontSize: 14,
    color: '#333',
  },
  urgentText: {
    color: '#F44336',
    fontWeight: 'bold',
  },
  warningText: {
    color: '#FF9800',
    fontWeight: 'bold',
  },
  goodText: {
    color: '#4CAF50',
  },
  reminderTimes: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  timeTag: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#E3F2FD',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  timeText: {
    fontSize: 12,
    color: '#1976D2',
    marginLeft: 4,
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

export default MedicationsScreen;