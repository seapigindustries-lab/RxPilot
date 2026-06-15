import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createStackNavigator } from '@react-navigation/stack';
import { StatusBar } from 'expo-status-bar';

import { ReminderProvider } from './contexts/ReminderContext';
import { CounterProvider } from './contexts/CounterContext';
import { initDatabase } from './services/database';
import ErrorBoundary from './components/ErrorBoundary';

import HomeScreen from './screens/HomeScreen';
import MedicationsScreen from './screens/MedicationsScreen';
import MedicationFormScreen from './screens/MedicationFormScreen';
import PharmaciesScreen from './screens/PharmaciesScreen';
import PharmacyFormScreen from './screens/PharmacyFormScreen';
import PrescribersScreen from './screens/PrescribersScreen';
import PrescriberFormScreen from './screens/PrescriberFormScreen';
import SettingsScreen from './screens/SettingsScreen';
import { Medication, Pharmacy, Prescriber } from './types';

type MedicationFormParams = {
  medication?: Medication;
};

type PharmacyFormParams = {
  pharmacy?: Pharmacy;
};

type PrescriberFormParams = {
  prescriber?: Prescriber;
};

type RootStackParamList = {
  Home: undefined;
  Medications: undefined;
  MedicationForm: MedicationFormParams;
  Pharmacies: undefined;
  PharmacyForm: PharmacyFormParams;
  Prescribers: undefined;
  PrescriberForm: PrescriberFormParams;
  Settings: undefined;
};

const Stack = createStackNavigator<RootStackParamList>();

export default function App() {
  React.useEffect(() => {
    initDatabase().catch(console.error);
  }, []);

  return (
    <ErrorBoundary>
      <CounterProvider>
        <ReminderProvider>
          <NavigationContainer>
            <StatusBar style="auto" />
            <Stack.Navigator initialRouteName="Home">
              <Stack.Screen
                name="Home"
                component={HomeScreen}
                options={{ title: 'RxPilot' }}
              />
              <Stack.Screen
                name="Medications"
                component={MedicationsScreen}
                options={{ title: 'Medications' }}
              />
              <Stack.Screen
                name="MedicationForm"
                component={MedicationFormScreen as any}
                options={({ route }: any) => ({
                  title: route.params?.medication ? 'Edit Medication' : 'Add Medication',
                })}
              />
              <Stack.Screen
                name="Pharmacies"
                component={PharmaciesScreen}
                options={{ title: 'Pharmacies' }}
              />
              <Stack.Screen
                name="PharmacyForm"
                component={PharmacyFormScreen as any}
                options={({ route }: any) => ({
                  title: route.params?.pharmacy ? 'Edit Pharmacy' : 'Add Pharmacy',
                })}
              />
              <Stack.Screen
                name="Prescribers"
                component={PrescribersScreen}
                options={{ title: 'Prescribers' }}
              />
              <Stack.Screen
                name="PrescriberForm"
                component={PrescriberFormScreen as any}
                options={({ route }: any) => ({
                  title: route.params?.prescriber ? 'Edit Prescriber' : 'Add Prescriber',
                })}
              />
              <Stack.Screen
                name="Settings"
                component={SettingsScreen}
                options={{ title: 'Settings' }}
              />
            </Stack.Navigator>
          </NavigationContainer>
        </ReminderProvider>
      </CounterProvider>
    </ErrorBoundary>
  );
}