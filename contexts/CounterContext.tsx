import React, { createContext, useContext, useState, useCallback, useRef, useEffect } from 'react';
import { Animated, Easing } from 'react-native';

interface CounterState {
  medicationCount: number;
  pharmacyCount: number;
  prescriberCount: number;
  urgentRefillCount: number;
}

interface CounterContextType extends CounterState {
  refreshAllCounts: () => Promise<void>;
  incrementMedication: () => void;
  decrementMedication: () => void;
  incrementPharmacy: () => void;
  decrementPharmacy: () => void;
  incrementPrescriber: () => void;
  decrementPrescriber: () => void;
  setUrgentRefillCount: (count: number) => void;
}

const CounterContext = createContext<CounterContextType | null>(null);

export const useCounter = () => {
  const context = useContext(CounterContext);
  if (!context) throw new Error('useCounter must be used within CounterProvider');
  return context;
};

const COUNTER_KEYS: (keyof CounterState)[] = ['medicationCount', 'pharmacyCount', 'prescriberCount', 'urgentRefillCount'];

export const CounterProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [counts, setCounts] = useState<CounterState>({
    medicationCount: 0,
    pharmacyCount: 0,
    prescriberCount: 0,
    urgentRefillCount: 0,
  });

  const anims = useRef(
    Object.fromEntries(COUNTER_KEYS.map(k => [k, new Animated.Value(1)])) as Record<keyof CounterState, Animated.Value>
  );

  const lastAnimTime = useRef<Partial<Record<keyof CounterState, number>>>({});

  useEffect(() => {
    return () => Object.values(anims.current).forEach(a => a.stopAnimation());
  }, []);

  const animateCounter = useCallback((key: keyof CounterState) => {
    const now = Date.now();
    const last = lastAnimTime.current[key];
    if (last && now - last < 500) return;
    lastAnimTime.current[key] = now;

    const anim = anims.current[key];
    anim.setValue(1);
    Animated.sequence([
      Animated.timing(anim, { toValue: 1.2, duration: 150, easing: Easing.out(Easing.ease), useNativeDriver: true }),
      Animated.timing(anim, { toValue: 1, duration: 150, easing: Easing.in(Easing.ease), useNativeDriver: true }),
    ]).start();
  }, []);

  const refreshAllCounts = useCallback(async () => {
    try {
      const { getMedicationCount, getPharmacyCount, getPrescriberCount, getUrgentRefillCount } = require('../services/database');
      const [medCount, pharmCount, prescCount, urgentCount] = await Promise.all([
        getMedicationCount(), getPharmacyCount(), getPrescriberCount(), getUrgentRefillCount(),
      ]);
      setCounts({ medicationCount: medCount, pharmacyCount: pharmCount, prescriberCount: prescCount, urgentRefillCount: urgentCount });
    } catch (error) {
      console.error('Failed to refresh counts:', error);
    }
  }, []);

  const makeUpdater = (key: keyof CounterState, delta: number) =>
    useCallback(() => {
      setCounts(prev => ({ ...prev, [key]: Math.max(0, (prev[key] as number) + delta) }));
      animateCounter(key);
    }, [animateCounter]);

  const incrementMedication = makeUpdater('medicationCount', 1);
  const decrementMedication = makeUpdater('medicationCount', -1);
  const incrementPharmacy = makeUpdater('pharmacyCount', 1);
  const decrementPharmacy = makeUpdater('pharmacyCount', -1);
  const incrementPrescriber = makeUpdater('prescriberCount', 1);
  const decrementPrescriber = makeUpdater('prescriberCount', -1);

  const setUrgentRefillCount = useCallback((count: number) => {
    setCounts(prev => {
      if (count !== prev.urgentRefillCount) {
        animateCounter('urgentRefillCount');
      }
      return { ...prev, urgentRefillCount: count };
    });
  }, [animateCounter]);

  return (
    <CounterContext.Provider value={{
      ...counts, refreshAllCounts,
      incrementMedication, decrementMedication,
      incrementPharmacy, decrementPharmacy,
      incrementPrescriber, decrementPrescriber,
      setUrgentRefillCount,
    }}>
      {children}
    </CounterContext.Provider>
  );
};
