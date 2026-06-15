import React, { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  Alert, TextInput, Switch, Modal,
} from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import DateTimePicker, { DateTimePickerEvent } from '@react-native-community/datetimepicker';
import { Medication, Pharmacy, Prescriber, MedicationShape } from '../types';
import { fetchPharmacies, fetchPrescribers, getSettings } from '../services/database';
import { insertMedication, updateMedication } from '../services/database';
import MedicationShapeIcon from '../components/MedicationShapeIcon';

interface MedicationFormScreenProps {
  navigation: any;
  route: { params?: { medication?: Medication } };
}

interface FormData {
  name: string; strength: string; quantity_on_hand: string; unit_per_dose: string;
  doses_per_day: string; take_times: string[]; notes: string;
  refill_lead_days: string; reorder_point: string; reorder_type: string;
  reorder_qty_point: string; shape: string; pharmacy_id: string;
  prescriber_id: string; last_refilled_date: string; has_last_refilled_date: boolean;
}

const SHAPE_OPTIONS: { value: MedicationShape; label: string }[] = [
  { value: 'tablet', label: 'Tablet' }, { value: 'capsule', label: 'Capsule' },
  { value: 'liquid', label: 'Liquid' }, { value: 'inhaler', label: 'Inhaler' },
  { value: 'topical', label: 'Topical' }, { value: 'other', label: 'Other' },
];

const REFILL_LEAD_OPTIONS = [7, 14, 21, 30, 60];
const REORDER_DAYS_OPTIONS = [3, 5, 7, 10, 14];
const REORDER_QTY_OPTIONS = [5, 10, 15, 20, 30];

const MedicationFormScreen: React.FC<MedicationFormScreenProps> = ({ navigation, route }) => {
  const medication = route.params?.medication;
  const isEditing = !!medication;

  const [formData, setFormData] = useState<FormData>({
    name: medication?.name || '',
    strength: medication?.strength || '',
    quantity_on_hand: medication?.quantity_on_hand?.toString() || '',
    unit_per_dose: medication?.unit_per_dose?.toString() || '1',
    doses_per_day: medication?.doses_per_day?.toString() || '1',
    take_times: medication?.take_times || ['08:00'],
    notes: medication?.notes || '',
    refill_lead_days: medication?.refill_lead_days?.toString() || '7',
    reorder_point: medication?.reorder_point?.toString() || '5',
    reorder_type: medication?.reorder_type || 'days',
    reorder_qty_point: medication?.reorder_qty_point?.toString() || '5',
    shape: medication?.shape || 'tablet',
    pharmacy_id: medication?.pharmacy_id || '',
    prescriber_id: medication?.prescriber_id || '',
    last_refilled_date: medication?.last_refilled_date || '',
    has_last_refilled_date: !!medication?.last_refilled_date,
  });

  const [pharmacies, setPharmacies] = useState<Pharmacy[]>([]);
  const [prescribers, setPrescribers] = useState<Prescriber[]>([]);
  const [showTimePicker, setShowTimePicker] = useState(false);
  const [newTime, setNewTime] = useState('08:00');
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [datePickerMode, setDatePickerMode] = useState<'date' | 'time'>('date');
  const [showPharmacyDropdown, setShowPharmacyDropdown] = useState(false);
  const [showPrescriberDropdown, setShowPrescriberDropdown] = useState(false);

  const update = (partial: Partial<FormData>) => setFormData(prev => ({ ...prev, ...partial }));

  useEffect(() => { loadData(); }, []);

  const loadData = async () => {
    try {
      const [pharmData, prescData, settings] = await Promise.all([
        fetchPharmacies(), fetchPrescribers(), getSettings(),
      ]);
      setPharmacies(pharmData);
      setPrescribers(prescData);
      if (!medication) {
        update({
          refill_lead_days: settings.default_refill_lead_days.toString(),
          reorder_point: settings.default_reorder_point.toString(),
          reorder_type: settings.default_reorder_type || 'days',
          reorder_qty_point: settings.default_reorder_qty_point?.toString() || '5',
        });
      }
    } catch (error) {
      console.error('Failed to load data:', error);
    }
  };

  const handleSave = async () => {
    if (!formData.name.trim() || !formData.strength.trim()) {
      Alert.alert('Error', 'Name and strength are required');
      return;
    }
    if (!formData.quantity_on_hand || !formData.unit_per_dose || !formData.doses_per_day) {
      Alert.alert('Error', 'Quantity, unit per dose, and doses per day are required');
      return;
    }

    try {
      const medicationData = {
        ...formData,
        quantity_on_hand: parseInt(formData.quantity_on_hand),
        unit_per_dose: parseInt(formData.unit_per_dose),
        doses_per_day: parseInt(formData.doses_per_day),
        refill_lead_days: parseInt(formData.refill_lead_days),
        reorder_point: parseInt(formData.reorder_point),
        reorder_type: formData.reorder_type as 'days' | 'quantity',
        reorder_qty_point: parseInt(formData.reorder_qty_point),
        pharmacy_id: formData.pharmacy_id || undefined,
        prescriber_id: formData.prescriber_id || undefined,
        last_refilled_date: formData.has_last_refilled_date ? formData.last_refilled_date : undefined,
      };

      if (isEditing && medication) {
        await updateMedication({ ...medication, ...medicationData });
      } else {
        await insertMedication(medicationData);
      }
      navigation.goBack();
    } catch (error) {
      console.error('Failed to save medication:', error);
      Alert.alert('Error', 'Failed to save medication');
    }
  };

  const addTakeTime = () => {
    if (!formData.take_times.includes(newTime)) {
      update({ take_times: [...formData.take_times, newTime] });
    }
    setShowTimePicker(false);
  };

  const removeTakeTime = (time: string) => {
    update({ take_times: formData.take_times.filter(t => t !== time) });
  };

  const onDateChange = (_event: DateTimePickerEvent, selectedDate?: Date) => {
    setShowDatePicker(false);
    if (selectedDate) {
      update({ last_refilled_date: selectedDate.toISOString().split('T')[0] });
    }
  };

  const formatDisplayDate = (dateStr: string) => {
    if (!dateStr) return 'Select Date';
    return new Date(dateStr).toLocaleDateString();
  };

  const renderDropdownModal = (
    visible: boolean,
    title: string,
    items: { id: string; name: string }[],
    selectedId: string,
    onSelect: (id: string) => void,
    onClose: () => void,
  ) => (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <TouchableOpacity style={styles.modalOverlay} activeOpacity={1} onPress={onClose}>
        <View style={styles.dropdownModal}>
          <View style={styles.dropdownHeader}>
            <Text style={styles.dropdownTitle}>{title}</Text>
            <TouchableOpacity onPress={onClose}>
              <MaterialIcons name="close" size={24} color="#333" />
            </TouchableOpacity>
          </View>
          <TouchableOpacity style={styles.dropdownOption} onPress={() => { onSelect(''); onClose(); }}>
            <Text style={styles.dropdownOptionText}>None</Text>
          </TouchableOpacity>
          {items.map(item => (
            <TouchableOpacity
              key={item.id}
              style={[styles.dropdownOption, selectedId === item.id && styles.dropdownOptionSelected]}
              onPress={() => { onSelect(item.id); onClose(); }}
            >
              <Text style={[styles.dropdownOptionText, selectedId === item.id && styles.dropdownOptionTextSelected]}>
                {item.name}
              </Text>
              {selectedId === item.id && <MaterialIcons name="check" size={20} color="#2196F3" />}
            </TouchableOpacity>
          ))}
        </View>
      </TouchableOpacity>
    </Modal>
  );

  const renderOptionGroup = (options: number[], selected: string, labelSuffix: string, onSelect: (val: string) => void) => (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.optionsScroll}>
      <View style={styles.optionsContainer}>
        {options.map(opt => (
          <TouchableOpacity
            key={opt}
            style={[styles.optionButton, selected === opt.toString() && styles.selectedOption]}
            onPress={() => onSelect(opt.toString())}
          >
            <Text style={[styles.optionText, selected === opt.toString() && styles.selectedOptionText]}>
              {opt} {labelSuffix}
            </Text>
          </TouchableOpacity>
        ))}
      </View>
    </ScrollView>
  );

  const selectedPharmacy = pharmacies.find(p => p.id === formData.pharmacy_id);
  const selectedPrescriber = prescribers.find(p => p.id === formData.prescriber_id);

  return (
    <View style={styles.outerContainer}>
      <View style={styles.prescriptionPadFrame}>
        <View style={styles.prescriptionHeader}>
          <Text style={styles.prescriptionTitle}>Rx</Text>
        </View>
        <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
          <View style={styles.form}>
            <Text style={styles.sectionTitle}>Medication Details</Text>

            <Text style={styles.label}>Medication Name *</Text>
            <TextInput style={styles.input} value={formData.name}
              onChangeText={t => update({ name: t })} placeholder="Enter medication name" />

            <Text style={styles.label}>Strength *</Text>
            <TextInput style={styles.input} value={formData.strength}
              onChangeText={t => update({ strength: t })} placeholder="e.g., 10mg" />

            <Text style={styles.label}>Medication Shape</Text>
            <View style={styles.shapeContainer}>
              {SHAPE_OPTIONS.map(opt => (
                <TouchableOpacity key={opt.value}
                  style={[styles.shapeOption, formData.shape === opt.value && styles.selectedShape]}
                  onPress={() => update({ shape: opt.value })}
                >
                  <MedicationShapeIcon shape={opt.value} size={24} />
                  <Text style={styles.shapeLabel}>{opt.label}</Text>
                </TouchableOpacity>
              ))}
            </View>

            <View style={styles.dateToggleContainer}>
              <Text style={styles.label}>Include Last Refilled Date</Text>
              <Switch value={formData.has_last_refilled_date}
                onValueChange={v => update({ has_last_refilled_date: v })} />
            </View>

            {formData.has_last_refilled_date && (
              <TouchableOpacity style={styles.dateButton} onPress={() => { setDatePickerMode('date'); setShowDatePicker(true); }}>
                <MaterialIcons name="calendar-today" size={20} color="#2196F3" />
                <Text style={styles.dateButtonText}>{formatDisplayDate(formData.last_refilled_date)}</Text>
                <MaterialIcons name="arrow-drop-down" size={20} color="#666" />
              </TouchableOpacity>
            )}

            {showDatePicker && (
              <DateTimePicker
                value={formData.last_refilled_date ? new Date(formData.last_refilled_date) : new Date()}
                mode={datePickerMode} display="default" onChange={onDateChange}
                maximumDate={new Date()} />
            )}

            <Text style={styles.sectionTitle}>Pharmacy & Prescriber</Text>

            {pharmacies.length > 0 && (
              <>
                <Text style={styles.label}>Pharmacy</Text>
                <TouchableOpacity style={styles.dropdownButton} onPress={() => setShowPharmacyDropdown(true)}>
                  <Text style={styles.dropdownText}>{selectedPharmacy?.name || 'Select Pharmacy'}</Text>
                  <MaterialIcons name="arrow-drop-down" size={24} color="#666" />
                </TouchableOpacity>
              </>
            )}

            {prescribers.length > 0 && (
              <>
                <Text style={styles.label}>Prescriber</Text>
                <TouchableOpacity style={styles.dropdownButton} onPress={() => setShowPrescriberDropdown(true)}>
                  <Text style={styles.dropdownText}>{selectedPrescriber?.name || 'Select Prescriber'}</Text>
                  <MaterialIcons name="arrow-drop-down" size={24} color="#666" />
                </TouchableOpacity>
              </>
            )}

            {renderDropdownModal(showPharmacyDropdown, 'Select Pharmacy', pharmacies, formData.pharmacy_id,
              id => update({ pharmacy_id: id }), () => setShowPharmacyDropdown(false))}

            {renderDropdownModal(showPrescriberDropdown, 'Select Prescriber', prescribers, formData.prescriber_id,
              id => update({ prescriber_id: id }), () => setShowPrescriberDropdown(false))}

            <Text style={styles.sectionTitle}>Dosage Information</Text>

            <Text style={styles.label}>Quantity on Hand *</Text>
            <TextInput style={styles.input} value={formData.quantity_on_hand}
              onChangeText={t => update({ quantity_on_hand: t })} placeholder="Enter quantity" keyboardType="numeric" />

            <View style={styles.dosageRow}>
              <View style={styles.dosageColumn}>
                <Text style={styles.label}>Unit per Dose *</Text>
                <TextInput style={styles.input} value={formData.unit_per_dose}
                  onChangeText={t => update({ unit_per_dose: t })} placeholder="Units" keyboardType="numeric" />
              </View>
              <View style={styles.dosageColumn}>
                <Text style={styles.label}>Doses per Day *</Text>
                <TextInput style={styles.input} value={formData.doses_per_day}
                  onChangeText={t => update({ doses_per_day: t })} placeholder="Doses" keyboardType="numeric" />
              </View>
            </View>

            <Text style={styles.label}>Take Times</Text>
            <View style={styles.timesContainer}>
              {formData.take_times.map((time, index) => (
                <View key={index} style={styles.timeChip}>
                  <Text style={styles.timeChipText}>{time}</Text>
                  <TouchableOpacity style={styles.removeTimeButton} onPress={() => removeTakeTime(time)}>
                    <MaterialIcons name="close" size={16} color="#666" />
                  </TouchableOpacity>
                </View>
              ))}
              <TouchableOpacity style={styles.addTimeButton} onPress={() => setShowTimePicker(true)}>
                <MaterialIcons name="add" size={16} color="#2196F3" />
                <Text style={styles.addTimeText}>Add Time</Text>
              </TouchableOpacity>
            </View>

            {showTimePicker && (
              <View style={styles.timePicker}>
                <Text style={styles.label}>Select Time</Text>
                <TextInput style={styles.input} value={newTime} onChangeText={setNewTime}
                  placeholder="HH:MM (24-hour format)" />
                <View style={styles.timePickerButtons}>
                  <TouchableOpacity style={[styles.button, styles.cancelButton]} onPress={() => setShowTimePicker(false)}>
                    <Text style={styles.cancelButtonText}>Cancel</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={[styles.button, styles.addButton]} onPress={addTakeTime}>
                    <Text style={styles.addButtonText}>Add</Text>
                  </TouchableOpacity>
                </View>
              </View>
            )}

            <Text style={styles.sectionTitle}>Refill Reminders</Text>

            <Text style={styles.label}>Refill Lead Days</Text>
            <Text style={styles.labelSubtitle}>Days before running out to remind you</Text>
            {renderOptionGroup(REFILL_LEAD_OPTIONS, formData.refill_lead_days, 'days',
              v => update({ refill_lead_days: v }))}

            <View style={styles.toggleContainer}>
              <Text style={styles.label}>Reorder Reminder Type</Text>
              <View style={styles.toggleButtons}>
                <TouchableOpacity
                  style={[styles.toggleButton, formData.reorder_type === 'days' && styles.toggleButtonActive]}
                  onPress={() => update({ reorder_type: 'days' })}
                >
                  <Text style={[styles.toggleButtonText, formData.reorder_type === 'days' && styles.toggleButtonTextActive]}>
                    Days Left
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.toggleButton, formData.reorder_type === 'quantity' && styles.toggleButtonActive]}
                  onPress={() => update({ reorder_type: 'quantity' })}
                >
                  <Text style={[styles.toggleButtonText, formData.reorder_type === 'quantity' && styles.toggleButtonTextActive]}>
                    Quantity Left
                  </Text>
                </TouchableOpacity>
              </View>
            </View>

            {formData.reorder_type === 'days' ? (
              <>
                <Text style={styles.label}>Days Until Reorder</Text>
                <Text style={styles.labelSubtitle}>Remind when this many days of supply remain</Text>
                {renderOptionGroup(REORDER_DAYS_OPTIONS, formData.reorder_point, 'days',
                  v => update({ reorder_point: v }))}
              </>
            ) : (
              <>
                <Text style={styles.label}>Quantity Remaining</Text>
                <Text style={styles.labelSubtitle}>Remind when pills/capsules drop below this amount</Text>
                {renderOptionGroup(REORDER_QTY_OPTIONS, formData.reorder_qty_point, 'units',
                  v => update({ reorder_qty_point: v }))}
              </>
            )}

            <Text style={styles.label}>Notes</Text>
            <TextInput style={[styles.input, styles.textArea]} value={formData.notes}
              onChangeText={t => update({ notes: t })} placeholder="Enter any additional notes"
              multiline numberOfLines={3} />

            <TouchableOpacity style={styles.saveButton} onPress={handleSave}>
              <Text style={styles.saveButtonText}>{isEditing ? 'Update Medication' : 'Add Medication'}</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  outerContainer: { flex: 1, backgroundColor: '#e8e8e8', padding: 12 },
  prescriptionPadFrame: { flex: 1, backgroundColor: '#fff', borderRadius: 8, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.15, shadowRadius: 8, elevation: 5, borderWidth: 1, borderColor: '#ccc' },
  prescriptionHeader: { backgroundColor: '#f5f5f5', borderTopLeftRadius: 8, borderTopRightRadius: 8, paddingVertical: 16, paddingHorizontal: 24, borderBottomWidth: 2, borderBottomColor: '#2196F3', alignItems: 'flex-start' },
  prescriptionTitle: { fontSize: 42, fontWeight: '300', color: '#2196F3', fontFamily: 'serif' },
  container: { flex: 1 },
  form: { padding: 16 },
  sectionTitle: { fontSize: 18, fontWeight: 'bold', color: '#333', marginTop: 20, marginBottom: 12, borderBottomWidth: 1, borderBottomColor: '#e0e0e0', paddingBottom: 8 },
  label: { fontSize: 14, fontWeight: '600', color: '#333', marginTop: 12, marginBottom: 6 },
  labelSubtitle: { fontSize: 12, color: '#666', marginBottom: 8 },
  input: { borderWidth: 1, borderColor: '#ccc', borderRadius: 4, padding: 12, fontSize: 16, backgroundColor: '#fafafa' },
  textArea: { minHeight: 80, textAlignVertical: 'top' },
  shapeContainer: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 4 },
  shapeOption: { alignItems: 'center', justifyContent: 'center', padding: 12, borderRadius: 8, backgroundColor: '#f5f5f5', borderWidth: 1, borderColor: '#e0e0e0', width: '30%' },
  selectedShape: { backgroundColor: '#e3f2fd', borderColor: '#2196F3' },
  shapeLabel: { marginTop: 4, fontSize: 12, color: '#666' },
  dateToggleContainer: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 16, paddingVertical: 8 },
  dateButton: { flexDirection: 'row', alignItems: 'center', padding: 12, backgroundColor: '#f5f5f5', borderRadius: 4, borderWidth: 1, borderColor: '#ccc', marginTop: 8 },
  dateButtonText: { flex: 1, marginLeft: 8, fontSize: 16, color: '#333' },
  dropdownButton: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 12, backgroundColor: '#f5f5f5', borderRadius: 4, borderWidth: 1, borderColor: '#ccc' },
  dropdownText: { fontSize: 16, color: '#333' },
  dosageRow: { flexDirection: 'row', gap: 12 },
  dosageColumn: { flex: 1 },
  timesContainer: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 4 },
  timeChip: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#e3f2fd', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 16 },
  timeChipText: { fontSize: 14, color: '#1976D2', marginRight: 4 },
  removeTimeButton: { padding: 2 },
  addTimeButton: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 16, borderWidth: 1, borderColor: '#2196F3', borderStyle: 'dashed' },
  addTimeText: { fontSize: 14, color: '#2196F3', marginLeft: 4 },
  timePicker: { backgroundColor: '#f5f5f5', padding: 16, borderRadius: 8, marginTop: 12 },
  timePickerButtons: { flexDirection: 'row', gap: 12, marginTop: 12 },
  button: { flex: 1, padding: 12, borderRadius: 4, alignItems: 'center' },
  cancelButton: { backgroundColor: '#f5f5f5', borderWidth: 1, borderColor: '#ccc' },
  cancelButtonText: { color: '#666', fontSize: 16 },
  addButton: { backgroundColor: '#2196F3' },
  addButtonText: { color: '#fff', fontSize: 16 },
  optionsScroll: { marginTop: 4 },
  optionsContainer: { flexDirection: 'row', gap: 8, paddingVertical: 4 },
  optionButton: { paddingHorizontal: 16, paddingVertical: 10, backgroundColor: '#f5f5f5', borderRadius: 20, borderWidth: 1, borderColor: '#e0e0e0' },
  selectedOption: { backgroundColor: '#2196F3', borderColor: '#2196F3' },
  optionText: { fontSize: 14, color: '#333' },
  selectedOptionText: { color: '#fff', fontWeight: '600' },
  toggleContainer: { marginTop: 16 },
  toggleButtons: { flexDirection: 'row', backgroundColor: '#f5f5f5', borderRadius: 8, padding: 4 },
  toggleButton: { flex: 1, paddingVertical: 10, alignItems: 'center', borderRadius: 6 },
  toggleButtonActive: { backgroundColor: '#2196F3' },
  toggleButtonText: { fontSize: 14, color: '#666', fontWeight: '500' },
  toggleButtonTextActive: { color: '#fff' },
  saveButton: { backgroundColor: '#2196F3', padding: 16, borderRadius: 8, alignItems: 'center', marginTop: 24, marginBottom: 40 },
  saveButtonText: { color: '#fff', fontSize: 18, fontWeight: 'bold' },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  dropdownModal: { backgroundColor: '#fff', borderTopLeftRadius: 16, borderTopRightRadius: 16, maxHeight: '60%', paddingBottom: 20 },
  dropdownHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 16, borderBottomWidth: 1, borderBottomColor: '#e0e0e0' },
  dropdownTitle: { fontSize: 18, fontWeight: 'bold', color: '#333' },
  dropdownOption: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 16, borderBottomWidth: 1, borderBottomColor: '#f0f0f0' },
  dropdownOptionSelected: { backgroundColor: '#e3f2fd' },
  dropdownOptionText: { fontSize: 16, color: '#333' },
  dropdownOptionTextSelected: { color: '#2196F3', fontWeight: '600' },
});

export default MedicationFormScreen;
