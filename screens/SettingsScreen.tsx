import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { Settings as SettingsType, DateFormat } from '../types';
import { getSettings, updateSettings } from '../services/database';

const DATE_FORMAT_OPTIONS: { value: DateFormat; label: string; example: string }[] = [
  { value: 'MM/DD/YYYY', label: 'US Format', example: '02/10/2026' },
  { value: 'DD/MM/YYYY', label: 'European Format', example: '10/02/2026' },
  { value: 'YYYY-MM-DD', label: 'ISO Format', example: '2026-02-10' },
];

const REFILL_LEAD_OPTIONS = [7, 14, 21, 30, 60];
const REORDER_DAYS_OPTIONS = [3, 5, 7, 10, 14];
const REORDER_QTY_OPTIONS = [5, 10, 15, 20, 30];

const SettingsScreen: React.FC<{ navigation: any }> = ({ navigation }) => {
  const [settings, setSettings] = useState<SettingsType>({
    id: 'default',
    date_format: 'MM/DD/YYYY',
    default_refill_lead_days: 7,
    default_reorder_point: 5,
    default_reorder_type: 'days',
    default_reorder_qty_point: 5,
  });

  useEffect(() => {
    loadSettings();
  }, []);

  const loadSettings = async () => {
    try {
      const loadedSettings = await getSettings();
      setSettings(loadedSettings);
    } catch (error) {
      console.error('Failed to load settings:', error);
    }
  };

  const handleDateFormatChange = async (format: DateFormat) => {
    try {
      await updateSettings({ date_format: format });
      setSettings({ ...settings, date_format: format });
    } catch (error) {
      console.error('Failed to update date format:', error);
      Alert.alert('Error', 'Failed to save setting');
    }
  };

  const handleRefillLeadChange = async (days: number) => {
    try {
      await updateSettings({ default_refill_lead_days: days });
      setSettings({ ...settings, default_refill_lead_days: days });
    } catch (error) {
      console.error('Failed to update refill lead days:', error);
      Alert.alert('Error', 'Failed to save setting');
    }
  };

  const handleReorderPointChange = async (point: number) => {
    try {
      await updateSettings({ default_reorder_point: point });
      setSettings({ ...settings, default_reorder_point: point });
    } catch (error) {
      console.error('Failed to update reorder point:', error);
      Alert.alert('Error', 'Failed to save setting');
    }
  };

  const handleReorderTypeChange = async (type: 'days' | 'quantity') => {
    try {
      await updateSettings({ default_reorder_type: type });
      setSettings({ ...settings, default_reorder_type: type });
    } catch (error) {
      console.error('Failed to update reorder type:', error);
      Alert.alert('Error', 'Failed to save setting');
    }
  };

  const handleReorderQtyPointChange = async (point: number) => {
    try {
      await updateSettings({ default_reorder_qty_point: point });
      setSettings({ ...settings, default_reorder_qty_point: point });
    } catch (error) {
      console.error('Failed to update reorder qty point:', error);
      Alert.alert('Error', 'Failed to save setting');
    }
  };

  const formatExampleDate = () => {
    const today = new Date();
    const day = today.getDate();
    const month = today.getMonth() + 1;
    const year = today.getFullYear();

    switch (settings.date_format) {
      case 'MM/DD/YYYY':
        return `${month.toString().padStart(2, '0')}/${day.toString().padStart(2, '0')}/${year}`;
      case 'DD/MM/YYYY':
        return `${day.toString().padStart(2, '0')}/${month.toString().padStart(2, '0')}/${year}`;
      case 'YYYY-MM-DD':
        return `${year}-${month.toString().padStart(2, '0')}-${day.toString().padStart(2, '0')}`;
      default:
        return today.toLocaleDateString();
    }
  };

  return (
    <ScrollView style={styles.container}>
      <View style={styles.content}>
        {/* Date Format Section */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <MaterialIcons name="calendar-today" size={24} color="#2196F3" />
            <Text style={styles.sectionTitle}>Date Format</Text>
          </View>
          
          <Text style={styles.sectionDescription}>
            Choose how dates are displayed throughout the app
          </Text>

          <View style={styles.formatOptions}>
            {DATE_FORMAT_OPTIONS.map((option) => (
              <TouchableOpacity
                key={option.value}
                style={[
                  styles.formatOption,
                  settings.date_format === option.value && styles.selectedFormat,
                ]}
                onPress={() => handleDateFormatChange(option.value)}
              >
                <View style={styles.formatInfo}>
                  <Text style={styles.formatLabel}>{option.label}</Text>
                  <Text style={styles.formatExample}>{option.example}</Text>
                </View>
                {settings.date_format === option.value && (
                  <MaterialIcons name="check-circle" size={24} color="#2196F3" />
                )}
              </TouchableOpacity>
            ))}
          </View>

          <View style={styles.previewCard}>
            <Text style={styles.previewLabel}>Preview</Text>
            <Text style={styles.previewDate}>{formatExampleDate()}</Text>
          </View>
        </View>

        {/* Default Refill Settings */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <MaterialIcons name="refresh" size={24} color="#4CAF50" />
            <Text style={styles.sectionTitle}>Default Refill Settings</Text>
          </View>

          <Text style={styles.sectionDescription}>
            These defaults will be applied to new medications
          </Text>

          <Text style={styles.subsectionLabel}>Default Refill Lead Time</Text>
          <Text style={styles.subsectionSubtitle}>Days before running out to remind you</Text>
          <View style={styles.optionsContainer}>
            {REFILL_LEAD_OPTIONS.map((option) => (
              <TouchableOpacity
                key={option}
                style={[
                  styles.optionButton,
                  settings.default_refill_lead_days === option && styles.selectedOption,
                ]}
                onPress={() => handleRefillLeadChange(option)}
              >
                <Text style={[
                  styles.optionText,
                  settings.default_refill_lead_days === option && styles.selectedOptionText,
                ]}>
                  {option} days
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          {/* Reorder Type Toggle */}
          <Text style={styles.subsectionLabel}>Default Reorder Reminder Type</Text>
          <Text style={styles.subsectionSubtitle}>Choose how to track when to reorder</Text>
          <View style={styles.toggleButtons}>
            <TouchableOpacity
              style={[
                styles.toggleButton,
                settings.default_reorder_type === 'days' && styles.toggleButtonActive,
              ]}
              onPress={() => handleReorderTypeChange('days')}
            >
              <Text style={[
                styles.toggleButtonText,
                settings.default_reorder_type === 'days' && styles.toggleButtonTextActive,
              ]}>
                Days Left
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[
                styles.toggleButton,
                settings.default_reorder_type === 'quantity' && styles.toggleButtonActive,
              ]}
              onPress={() => handleReorderTypeChange('quantity')}
            >
              <Text style={[
                styles.toggleButtonText,
                settings.default_reorder_type === 'quantity' && styles.toggleButtonTextActive,
              ]}>
                Quantity Left
              </Text>
            </TouchableOpacity>
          </View>

          {/* Reorder Point Options */}
          {settings.default_reorder_type === 'days' ? (
            <>
              <Text style={styles.subsectionLabel}>Default Days Until Reorder</Text>
              <Text style={styles.subsectionSubtitle}>Remind when this many days of supply remain</Text>
              <View style={styles.optionsContainer}>
                {REORDER_DAYS_OPTIONS.map((option) => (
                  <TouchableOpacity
                    key={option}
                    style={[
                      styles.optionButton,
                      settings.default_reorder_point === option && styles.selectedOption,
                    ]}
                    onPress={() => handleReorderPointChange(option)}
                  >
                    <Text style={[
                      styles.optionText,
                      settings.default_reorder_point === option && styles.selectedOptionText,
                    ]}>
                      {option} days
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </>
          ) : (
            <>
              <Text style={styles.subsectionLabel}>Default Quantity Remaining</Text>
              <Text style={styles.subsectionSubtitle}>Remind when pills/capsules drop below this amount</Text>
              <View style={styles.optionsContainer}>
                {REORDER_QTY_OPTIONS.map((option) => (
                  <TouchableOpacity
                    key={option}
                    style={[
                      styles.optionButton,
                      settings.default_reorder_qty_point === option && styles.selectedOption,
                    ]}
                    onPress={() => handleReorderQtyPointChange(option)}
                  >
                    <Text style={[
                      styles.optionText,
                      settings.default_reorder_qty_point === option && styles.selectedOptionText,
                    ]}>
                      {option} units
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </>
          )}
        </View>

        {/* About Section */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <MaterialIcons name="info" size={24} color="#FF9800" />
            <Text style={styles.sectionTitle}>About</Text>
          </View>

          <View style={styles.aboutCard}>
            <Text style={styles.aboutText}>Medication Tracker</Text>
            <Text style={styles.aboutVersion}>Version 1.0.0</Text>
            <Text style={styles.aboutDescription}>
              Keep track of your medications, set reminders, and never miss a refill.
            </Text>
          </View>
        </View>
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  content: {
    padding: 16,
  },
  section: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.2,
    shadowRadius: 1.41,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    marginLeft: 12,
  },
  sectionDescription: {
    fontSize: 14,
    color: '#666',
    marginBottom: 16,
  },
  subsectionLabel: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#333',
    marginTop: 12,
    marginBottom: 4,
  },
  subsectionSubtitle: {
    fontSize: 12,
    color: '#888',
    marginBottom: 8,
  },
  formatOptions: {
    gap: 8,
  },
  formatOption: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 12,
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    backgroundColor: '#fff',
  },
  selectedFormat: {
    borderColor: '#2196F3',
    backgroundColor: '#E3F2FD',
  },
  formatInfo: {
    flex: 1,
  },
  formatLabel: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
  },
  formatExample: {
    fontSize: 14,
    color: '#666',
  },
  previewCard: {
    backgroundColor: '#E3F2FD',
    padding: 16,
    borderRadius: 8,
    marginTop: 16,
    alignItems: 'center',
  },
  previewLabel: {
    fontSize: 12,
    color: '#666',
    marginBottom: 4,
  },
  previewDate: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#2196F3',
  },
  optionsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  optionButton: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 20,
    backgroundColor: '#fff',
  },
  selectedOption: {
    backgroundColor: '#2196F3',
    borderColor: '#2196F3',
  },
  optionText: {
    fontSize: 14,
    color: '#333',
  },
  selectedOptionText: {
    color: '#fff',
    fontWeight: 'bold',
  },
  toggleButtons: {
    flexDirection: 'row',
    backgroundColor: '#f5f5f5',
    borderRadius: 8,
    padding: 4,
  },
  toggleButton: {
    flex: 1,
    paddingVertical: 12,
    alignItems: 'center',
    borderRadius: 6,
  },
  toggleButtonActive: {
    backgroundColor: '#2196F3',
  },
  toggleButtonText: {
    fontSize: 14,
    color: '#666',
    fontWeight: '500',
  },
  toggleButtonTextActive: {
    color: '#fff',
  },
  aboutCard: {
    backgroundColor: '#FFF3E0',
    padding: 16,
    borderRadius: 8,
    alignItems: 'center',
  },
  aboutText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
  },
  aboutVersion: {
    fontSize: 14,
    color: '#666',
    marginBottom: 8,
  },
  aboutDescription: {
    fontSize: 14,
    color: '#666',
    textAlign: 'center',
  },
});

export default SettingsScreen;
