import React, { createContext, useContext, useState, useEffect } from 'react';
import * as Notifications from 'expo-notifications';
import { Medication } from '../types';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
  }),
});

interface ReminderContextType {
  scheduleReminders: (medications: Medication[]) => void;
  cancelAllReminders: () => void;
  isScheduled: boolean;
}

const ReminderContext = createContext<ReminderContextType | null>(null);

export const useReminders = () => {
  const context = useContext(ReminderContext);
  if (!context) throw new Error('useReminders must be used within ReminderProvider');
  return context;
};

export const ReminderProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [isScheduled, setIsScheduled] = useState(false);

  useEffect(() => {
    Notifications.requestPermissionsAsync();
  }, []);

  const scheduleReminders = async (medications: Medication[]) => {
    try {
      await Notifications.cancelAllScheduledNotificationsAsync();

      const timeSlots: Record<string, Medication[]> = {};
      medications.forEach(med => {
        med.take_times.forEach(time => {
          if (!timeSlots[time]) timeSlots[time] = [];
          timeSlots[time].push(med);
        });
      });

      for (const [time, meds] of Object.entries(timeSlots)) {
        const [hours, minutes] = time.split(':').map(Number);
        const medNames = meds.map(med => `${med.name} (${med.strength})`).join(', ');

        await Notifications.scheduleNotificationAsync({
          content: {
            title: `Medication Reminder - ${time}`,
            body: `Time to take: ${medNames}`,
            data: { time, medications: meds.map(m => m.id) },
          },
          trigger: { hour: hours, minute: minutes, repeats: true },
        });
      }

      for (const med of medications) {
        const daysLeft = Math.floor(med.quantity_on_hand / (med.unit_per_dose * med.doses_per_day));
        if (daysLeft <= med.refill_lead_days) {
          await Notifications.scheduleNotificationAsync({
            content: {
              title: 'Refill Reminder',
              body: `${med.name} needs refill in ${daysLeft} days (Current quantity: ${med.quantity_on_hand})`,
              data: { medicationId: med.id, type: 'refill' },
            },
            trigger: { seconds: 86400, repeats: true },
          });
        }
      }

      setIsScheduled(true);
    } catch (error) {
      console.error('Failed to schedule reminders:', error);
    }
  };

  const cancelAllReminders = async () => {
    try {
      await Notifications.cancelAllScheduledNotificationsAsync();
      setIsScheduled(false);
    } catch (error) {
      console.error('Failed to cancel reminders:', error);
    }
  };

  return (
    <ReminderContext.Provider value={{ scheduleReminders, cancelAllReminders, isScheduled }}>
      {children}
    </ReminderContext.Provider>
  );
};
