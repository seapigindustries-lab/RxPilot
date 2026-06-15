import * as SQLite from 'expo-sqlite/legacy';
import { Medication, Pharmacy, Prescriber, Settings, DateFormat } from '../types';

const db = SQLite.openDatabase('medication_tracker.db');

const ERR = (_: any, err: any) => { console.error('DB Error:', err); return false; };
const ID = () => Date.now().toString();
const parseTimes = (val: string) => { try { return JSON.parse(val); } catch { return ['08:00']; } };

const collect = <T>(rows: SQLite.ResultSet['rows']): T[] => {
  const items: T[] = [];
  for (let i = 0; i < rows.length; i++) items.push(rows.item(i));
  return items;
};

interface RowCount { count: number; }

const tables = [
  `CREATE TABLE IF NOT EXISTS pharmacies (
    id TEXT PRIMARY KEY, name TEXT NOT NULL, address TEXT NOT NULL, phone TEXT, notes TEXT
  )`,
  `CREATE TABLE IF NOT EXISTS prescribers (
    id TEXT PRIMARY KEY, name TEXT NOT NULL, address TEXT NOT NULL, phone TEXT, specialty TEXT, notes TEXT
  )`,
  `CREATE TABLE IF NOT EXISTS medications (
    id TEXT PRIMARY KEY, name TEXT NOT NULL, strength TEXT NOT NULL,
    quantity_on_hand INTEGER NOT NULL, unit_per_dose INTEGER NOT NULL, doses_per_day INTEGER NOT NULL,
    take_times TEXT NOT NULL, notes TEXT, refill_lead_days INTEGER NOT NULL,
    reorder_point INTEGER NOT NULL, reorder_type TEXT DEFAULT 'days', reorder_qty_point INTEGER DEFAULT 5,
    shape TEXT NOT NULL, pharmacy_id TEXT, prescriber_id TEXT, last_refilled_date TEXT,
    FOREIGN KEY (pharmacy_id) REFERENCES pharmacies (id),
    FOREIGN KEY (prescriber_id) REFERENCES prescribers (id)
  )`,
  `CREATE TABLE IF NOT EXISTS settings (
    id TEXT PRIMARY KEY, date_format TEXT DEFAULT 'MM/DD/YYYY',
    default_refill_lead_days INTEGER DEFAULT 7, default_reorder_point INTEGER DEFAULT 5,
    default_reorder_type TEXT DEFAULT 'days', default_reorder_qty_point INTEGER DEFAULT 5
  )`,
  `CREATE TABLE IF NOT EXISTS info_links (
    id TEXT PRIMARY KEY, medication_id TEXT NOT NULL, label TEXT NOT NULL, url TEXT NOT NULL,
    FOREIGN KEY (medication_id) REFERENCES medications (id) ON DELETE CASCADE
  )`,
];

const seedSettingsSql = `INSERT OR IGNORE INTO settings (id, date_format, default_refill_lead_days, default_reorder_point, default_reorder_type, default_reorder_qty_point) VALUES (?, ?, ?, ?, ?, ?)`;
const seedSettingsParams = ['default', 'MM/DD/YYYY', 7, 5, 'days', 5];

export const initDatabase = () => new Promise<void>(resolve => {
  db.transaction(tx => {
    let i = 0;
    const next = () => {
      if (i < tables.length) {
        tx.executeSql(tables[i++], [], () => next(), ERR);
      } else {
        tx.executeSql(seedSettingsSql, seedSettingsParams, () => resolve(), ERR);
      }
    };
    next();
  });
});

// -- Pharmacy --
export const insertPharmacy = (p: Omit<Pharmacy, 'id'>): Promise<string> => {
  const id = ID();
  return new Promise(resolve => {
    db.transaction(tx => {
      tx.executeSql('INSERT INTO pharmacies (id, name, address, phone, notes) VALUES (?, ?, ?, ?, ?)',
        [id, p.name, p.address, p.phone || null, p.notes || null],
        () => resolve(id), ERR);
    });
  });
};

export const fetchPharmacies = (): Promise<Pharmacy[]> => new Promise(resolve => {
  db.transaction(tx => {
    tx.executeSql('SELECT * FROM pharmacies ORDER BY name', [],
      (_, { rows }) => resolve(collect<Pharmacy>(rows)), ERR);
  });
});

export const updatePharmacy = (p: Pharmacy): Promise<void> => new Promise(resolve => {
  db.transaction(tx => {
    tx.executeSql('UPDATE pharmacies SET name = ?, address = ?, phone = ?, notes = ? WHERE id = ?',
      [p.name, p.address, p.phone || null, p.notes || null, p.id], () => resolve(), ERR);
  });
});

export const deletePharmacy = (id: string): Promise<void> => new Promise(resolve => {
  db.transaction(tx => {
    tx.executeSql('DELETE FROM pharmacies WHERE id = ?', [id], () => resolve(), ERR);
  });
});

export const getPharmacyCount = (): Promise<number> => new Promise(resolve => {
  db.transaction(tx => {
    tx.executeSql('SELECT COUNT(*) as count FROM pharmacies', [],
      (_, { rows }) => resolve(rows.item(0).count), ERR);
  });
});

// -- Prescriber --
export const insertPrescriber = (p: Omit<Prescriber, 'id'>): Promise<string> => {
  const id = ID();
  return new Promise(resolve => {
    db.transaction(tx => {
      tx.executeSql('INSERT INTO prescribers (id, name, address, phone, specialty, notes) VALUES (?, ?, ?, ?, ?, ?)',
        [id, p.name, p.address, p.phone || null, p.specialty || null, p.notes || null],
        () => resolve(id), ERR);
    });
  });
};

export const fetchPrescribers = (): Promise<Prescriber[]> => new Promise(resolve => {
  db.transaction(tx => {
    tx.executeSql('SELECT * FROM prescribers ORDER BY name', [],
      (_, { rows }) => resolve(collect<Prescriber>(rows)), ERR);
  });
});

export const updatePrescriber = (p: Prescriber): Promise<void> => new Promise(resolve => {
  db.transaction(tx => {
    tx.executeSql('UPDATE prescribers SET name = ?, address = ?, phone = ?, specialty = ?, notes = ? WHERE id = ?',
      [p.name, p.address, p.phone || null, p.specialty || null, p.notes || null, p.id],
      () => resolve(), ERR);
  });
});

export const deletePrescriber = (id: string): Promise<void> => new Promise(resolve => {
  db.transaction(tx => {
    tx.executeSql('DELETE FROM prescribers WHERE id = ?', [id], () => resolve(), ERR);
  });
});

export const getPrescriberCount = (): Promise<number> => new Promise(resolve => {
  db.transaction(tx => {
    tx.executeSql('SELECT COUNT(*) as count FROM prescribers', [],
      (_, { rows }) => resolve(rows.item(0).count), ERR);
  });
});

// -- Medication --
const getMedicationParams = (m: Medication | Omit<Medication, 'id'>) => [
  m.name, m.strength, m.quantity_on_hand, m.unit_per_dose, m.doses_per_day,
  JSON.stringify(m.take_times), m.notes || null,
  m.refill_lead_days, m.reorder_point, m.reorder_type || 'days', m.reorder_qty_point || 5,
  m.shape, m.pharmacy_id || null, m.prescriber_id || null, m.last_refilled_date || null,
];

const mapMedication = (item: any): Medication => ({
  ...item,
  take_times: parseTimes(item.take_times),
});

export const insertMedication = (m: Omit<Medication, 'id'>): Promise<string> => {
  const id = ID();
  return new Promise(resolve => {
    db.transaction(tx => {
      tx.executeSql(
        'INSERT INTO medications (id, name, strength, quantity_on_hand, unit_per_dose, doses_per_day, take_times, notes, refill_lead_days, reorder_point, reorder_type, reorder_qty_point, shape, pharmacy_id, prescriber_id, last_refilled_date) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
        [id, ...getMedicationParams(m)],
        () => resolve(id), ERR);
    });
  });
};

export const fetchMedications = (): Promise<Medication[]> => new Promise(resolve => {
  db.transaction(tx => {
    tx.executeSql('SELECT * FROM medications ORDER BY name', [],
      (_, { rows }) => resolve(collect<any>(rows).map(mapMedication)), ERR);
  });
});

export const updateMedication = (m: Medication): Promise<void> => new Promise(resolve => {
  db.transaction(tx => {
    tx.executeSql(
      'UPDATE medications SET name = ?, strength = ?, quantity_on_hand = ?, unit_per_dose = ?, doses_per_day = ?, take_times = ?, notes = ?, refill_lead_days = ?, reorder_point = ?, reorder_type = ?, reorder_qty_point = ?, shape = ?, pharmacy_id = ?, prescriber_id = ?, last_refilled_date = ? WHERE id = ?',
      [...getMedicationParams(m), m.id],
      () => resolve(), ERR);
  });
});

export const deleteMedication = (id: string): Promise<void> => new Promise(resolve => {
  db.transaction(tx => {
    tx.executeSql('DELETE FROM medications WHERE id = ?', [id], () => resolve(), ERR);
  });
});

export const getMedicationCount = (): Promise<number> => new Promise(resolve => {
  db.transaction(tx => {
    tx.executeSql('SELECT COUNT(*) as count FROM medications', [],
      (_, { rows }) => resolve(rows.item(0).count), ERR);
  });
});

export const getUrgentRefillCount = (): Promise<number> => new Promise(resolve => {
  db.transaction(tx => {
    tx.executeSql('SELECT COUNT(*) as count FROM medications WHERE (quantity_on_hand / (unit_per_dose * doses_per_day)) <= refill_lead_days', [],
      (_, { rows }) => resolve(rows.item(0).count), ERR);
  });
});

// -- Settings --
export const getSettings = (): Promise<Settings> => new Promise(resolve => {
  db.transaction(tx => {
    tx.executeSql('SELECT * FROM settings WHERE id = ?', ['default'],
      (_, { rows }) => {
        resolve(rows.length > 0 ? rows.item(0) : {
          id: 'default', date_format: 'MM/DD/YYYY' as DateFormat,
          default_refill_lead_days: 7, default_reorder_point: 5,
          default_reorder_type: 'days', default_reorder_qty_point: 5,
        });
      }, ERR);
  });
});

export const updateSettings = (s: Partial<Settings>): Promise<void> => new Promise(resolve => {
  db.transaction(tx => {
    tx.executeSql('UPDATE settings SET date_format = ?, default_refill_lead_days = ?, default_reorder_point = ?, default_reorder_type = ?, default_reorder_qty_point = ? WHERE id = ?',
      [s.date_format || 'MM/DD/YYYY', s.default_refill_lead_days || 7, s.default_reorder_point || 5, s.default_reorder_type || 'days', s.default_reorder_qty_point || 5, 'default'],
      () => resolve(), ERR);
  });
});
