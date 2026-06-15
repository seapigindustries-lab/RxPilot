import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  Animated,
  Easing,
} from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { Medication } from '../types';
import { fetchMedications, getSettings, updateMedication } from '../services/database';
import { useCounter } from '../contexts/CounterContext';
import MedicationShapeIcon from '../components/MedicationShapeIcon';
import { DateFormat } from '../types';

interface HomeScreenProps {
  navigation: any;
}

const MenuCard: React.FC<{ title: string; icon: string; count?: number; onPress: () => void }> = ({
  title, icon, count, onPress,
}) => (
  <TouchableOpacity style={styles.menuCard} onPress={onPress}>
    <View style={styles.menuCardHeader}>
      <MaterialIcons name={icon as any} size={40} color="#2196F3" />
      {count !== undefined && count > 0 && (
        <View style={styles.badge}>
          <Text style={styles.badgeText}>{count}</Text>
        </View>
      )}
    </View>
    <Text style={styles.menuCardTitle}>{title}</Text>
  </TouchableOpacity>
);

const getDaysLeft = (med: Medication) =>
  Math.floor(med.quantity_on_hand / (med.unit_per_dose * med.doses_per_day));

const HomeScreen: React.FC<HomeScreenProps> = ({ navigation }) => {
  const [medications, setMedications] = useState<Medication[]>([]);
  const [dateFormat, setDateFormat] = useState<DateFormat>('MM/DD/YYYY');
  const [refreshing, setRefreshing] = useState(false);
  const [takenMeds, setTakenMeds] = useState<Set<string>>(new Set());

  const urgentAnim = useRef(new Animated.Value(1)).current;
  const prevUrgentCount = useRef(0);

  const {
    medicationCount, pharmacyCount, prescriberCount, urgentRefillCount, refreshAllCounts,
  } = useCounter();

  const loadData = async () => {
    try {
      const [medsData, settingsData] = await Promise.all([
        fetchMedications(), getSettings(),
      ]);
      setMedications(medsData);
      setDateFormat(settingsData.date_format);
      setTakenMeds(new Set());
      refreshAllCounts();
    } catch (error) {
      console.error('Failed to load data:', error);
    }
  };

  useEffect(() => {
    loadData();
    const unsubscribe = navigation.addListener('focus', () => loadData());
    return unsubscribe;
  }, []);

  useEffect(() => {
    if (urgentRefillCount !== prevUrgentCount.current) {
      urgentAnim.setValue(1);
      Animated.sequence([
        Animated.timing(urgentAnim, { toValue: 1.2, duration: 150, easing: Easing.out(Easing.ease), useNativeDriver: true }),
        Animated.timing(urgentAnim, { toValue: 1, duration: 150, easing: Easing.in(Easing.ease), useNativeDriver: true }),
      ]).start();
      prevUrgentCount.current = urgentRefillCount;
    }
  }, [urgentRefillCount]);

  const onRefresh = async () => {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  };

  const formatDate = (dateStr?: string) => {
    if (!dateStr) return '';
    try {
      const date = new Date(dateStr);
      const day = date.getDate();
      const month = date.getMonth() + 1;
      const year = date.getFullYear();
      switch (dateFormat) {
        case 'MM/DD/YYYY': return `${month.toString().padStart(2, '0')}/${day.toString().padStart(2, '0')}/${year}`;
        case 'DD/MM/YYYY': return `${day.toString().padStart(2, '0')}/${month.toString().padStart(2, '0')}/${year}`;
        case 'YYYY-MM-DD': return `${year}-${month.toString().padStart(2, '0')}-${day.toString().padStart(2, '0')}`;
        default: return date.toLocaleDateString();
      }
    } catch {
      return dateStr;
    }
  };

  const getTodayReminders = () => {
    const timeSlots: Record<string, Medication[]> = {};
    medications.forEach(med => {
      med.take_times.forEach(time => {
        if (!timeSlots[time]) timeSlots[time] = [];
        timeSlots[time].push(med);
      });
    });
    return Object.entries(timeSlots)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([time, meds]) => ({ time, meds }));
  };

  const handleMarkAsTaken = async (medication: Medication) => {
    const key = `${medication.id}-${new Date().toDateString()}`;
    const newTaken = new Set(takenMeds);

    if (takenMeds.has(key)) {
      newTaken.delete(key);
      setTakenMeds(newTaken);
    } else {
      newTaken.add(key);
      setTakenMeds(newTaken);
      const newQuantity = medication.quantity_on_hand - (medication.unit_per_dose * medication.doses_per_day);
      if (newQuantity >= 0) {
        try {
          await updateMedication({ ...medication, quantity_on_hand: newQuantity });
          refreshAllCounts();
        } catch (error) {
          console.error('Failed to update medication:', error);
        }
      }
    }
  };

  const isMedicationTaken = (medication: Medication) =>
    takenMeds.has(`${medication.id}-${new Date().toDateString()}`);

  const todayReminders = getTodayReminders();
  const urgentRefills = medications.filter(med => getDaysLeft(med) <= med.refill_lead_days);

  return (
    <ScrollView
      style={styles.container}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
    >
      <View style={styles.header}>
        <View>
          <Text style={styles.title}>RxPilot</Text>
          <Text style={styles.subtitle}>Manage your medications and refills — RxPilot</Text>
        </View>
        <TouchableOpacity style={styles.settingsButton} onPress={() => navigation.navigate('Settings')}>
          <MaterialIcons name="settings" size={24} color="#666" />
        </TouchableOpacity>
      </View>

      {urgentRefills.length > 0 && (
        <Animated.View style={[styles.alertContainer, { transform: [{ scale: urgentAnim }] }]}>
          <View style={styles.alertHeader}>
            <MaterialIcons name="warning" size={24} color="#FF5722" />
            <Text style={styles.alertTitle}>Urgent Refills Needed</Text>
          </View>
          {urgentRefills.slice(0, 3).map(med => (
            <View key={med.id} style={styles.alertItem}>
              <View style={styles.alertMedInfo}>
                <MedicationShapeIcon shape={med.shape} size={20} />
                <Text style={styles.alertMedName}>{med.name} ({med.strength})</Text>
              </View>
              <Text style={styles.alertDaysLeft}>{getDaysLeft(med)} days left</Text>
            </View>
          ))}
          {urgentRefills.length > 3 && (
            <Text style={styles.moreText}>+{urgentRefills.length - 3} more</Text>
          )}
        </Animated.View>
      )}

      {todayReminders.length > 0 && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Today's Reminders</Text>
          {todayReminders.map(({ time, meds }) => (
            <View key={time} style={styles.reminderCard}>
              <View style={styles.reminderHeader}>
                <MaterialIcons name="schedule" size={20} color="#2196F3" />
                <Text style={styles.reminderTime}>{time}</Text>
              </View>
              {meds.map(med => {
                const taken = isMedicationTaken(med);
                return (
                  <View key={med.id} style={[styles.reminderMed, taken && styles.reminderMedTaken]}>
                    <TouchableOpacity style={styles.checkbox} onPress={() => handleMarkAsTaken(med)}>
                      <MaterialIcons name={taken ? "check-box" : "check-box-outline-blank"} size={24} color={taken ? "#4CAF50" : "#999"} />
                    </TouchableOpacity>
                    <MedicationShapeIcon shape={med.shape} size={16} />
                    <Text style={[styles.reminderMedName, taken && styles.reminderMedNameTaken]}>
                      {med.name} ({med.strength})
                    </Text>
                    {taken && <Text style={styles.takenLabel}>Taken</Text>}
                  </View>
                );
              })}
            </View>
          ))}
          <Text style={styles.reminderHint}>Tap the checkbox to mark medication as taken</Text>
        </View>
      )}

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Quick Access</Text>
        <View style={styles.menuGrid}>
          <MenuCard title="Medications" icon="medication" count={medicationCount} onPress={() => navigation.navigate('Medications')} />
          <MenuCard title="Pharmacies" icon="local-pharmacy" count={pharmacyCount} onPress={() => navigation.navigate('Pharmacies')} />
          <MenuCard title="Prescribers" icon="person" count={prescriberCount} onPress={() => navigation.navigate('Prescribers')} />
          <MenuCard title="Settings" icon="settings" onPress={() => navigation.navigate('Settings')} />
        </View>
      </View>

      <TouchableOpacity style={styles.quickAddButton} onPress={() => navigation.navigate('MedicationForm')}>
        <MaterialIcons name="add" size={24} color="#fff" />
        <Text style={styles.quickAddText}>Add Medication</Text>
      </TouchableOpacity>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f5f5' },
  header: { padding: 20, paddingTop: 40, backgroundColor: '#fff', borderBottomWidth: 1, borderBottomColor: '#e0e0e0', flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  title: { fontSize: 28, fontWeight: 'bold', color: '#333' },
  subtitle: { fontSize: 16, color: '#666', marginTop: 4 },
  settingsButton: { padding: 8, backgroundColor: '#f5f5f5', borderRadius: 8 },
  alertContainer: { margin: 16, backgroundColor: '#FFF3E0', padding: 16, borderRadius: 8, borderLeftWidth: 4, borderLeftColor: '#FF5722' },
  alertHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 12 },
  alertTitle: { fontSize: 16, fontWeight: 'bold', color: '#FF5722', marginLeft: 8 },
  alertItem: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: '#FFE0B2' },
  alertMedInfo: { flexDirection: 'row', alignItems: 'center' },
  alertMedName: { fontSize: 14, color: '#333', marginLeft: 8 },
  alertDaysLeft: { fontSize: 14, fontWeight: 'bold', color: '#FF5722' },
  moreText: { fontSize: 14, color: '#FF5722', marginTop: 8, fontStyle: 'italic' },
  section: { padding: 16 },
  sectionTitle: { fontSize: 18, fontWeight: 'bold', color: '#333', marginBottom: 12 },
  reminderCard: { backgroundColor: '#fff', padding: 16, borderRadius: 8, marginBottom: 8, elevation: 2, shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.2, shadowRadius: 1.41 },
  reminderHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 12 },
  reminderTime: { fontSize: 16, fontWeight: 'bold', color: '#2196F3', marginLeft: 8 },
  reminderMed: { flexDirection: 'row', alignItems: 'center', paddingVertical: 6, borderBottomWidth: 1, borderBottomColor: '#f0f0f0' },
  reminderMedTaken: { backgroundColor: '#E8F5E9', marginHorizontal: -16, paddingHorizontal: 16, marginBottom: 0, borderBottomWidth: 0, borderRadius: 4 },
  reminderMedName: { fontSize: 14, color: '#333', marginLeft: 8, flex: 1 },
  reminderMedNameTaken: { textDecorationLine: 'line-through', color: '#888' },
  takenLabel: { fontSize: 12, color: '#4CAF50', fontWeight: 'bold' },
  checkbox: { padding: 4, marginRight: 4 },
  reminderHint: { fontSize: 12, color: '#888', textAlign: 'center', marginTop: 8, fontStyle: 'italic' },
  menuGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  menuCard: { width: '47%', backgroundColor: '#fff', padding: 24, borderRadius: 12, alignItems: 'center', elevation: 2, shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.2, shadowRadius: 1.41 },
  menuCardHeader: { position: 'relative', marginBottom: 8 },
  menuCardTitle: { fontSize: 16, fontWeight: '600', color: '#333', textAlign: 'center' },
  badge: { position: 'absolute', top: -8, right: -8, backgroundColor: '#FF5722', minWidth: 20, height: 20, borderRadius: 10, justifyContent: 'center', alignItems: 'center' },
  badgeText: { color: '#fff', fontSize: 12, fontWeight: 'bold' },
  quickAddButton: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', backgroundColor: '#2196F3', margin: 16, padding: 16, borderRadius: 8, elevation: 2, shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.2, shadowRadius: 1.41 },
  quickAddText: { color: '#fff', fontSize: 16, fontWeight: 'bold', marginLeft: 8 },
});

export default HomeScreen;
