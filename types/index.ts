// Types for the medication tracker app

export type MedicationShape = 'tablet' | 'capsule' | 'liquid' | 'inhaler' | 'topical' | 'other';

export type DateFormat = 'MM/DD/YYYY' | 'DD/MM/YYYY' | 'YYYY-MM-DD';

export interface Pharmacy {
  id: string;
  name: string;
  address: string;
  phone?: string;
  notes?: string;
}

export interface Prescriber {
  id: string;
  name: string;
  address: string;
  phone?: string;
  specialty?: string;
  notes?: string;
}

export interface Medication {
  id: string;
  name: string;
  strength: string;
  quantity_on_hand: number;
  unit_per_dose: number;
  doses_per_day: number;
  take_times: string[]; // HH:mm format
  notes?: string;
  refill_lead_days: number;
  reorder_point: number;
  reorder_type: 'days' | 'quantity';
  reorder_qty_point: number;
  shape: MedicationShape;
  pharmacy_id?: string;
  prescriber_id?: string;
  last_refilled_date?: string; // ISO format YYYY-MM-DD
}

export interface ReminderSlot {
  id: string;
  time: string; // HH:mm
  medication_ids: string[];
}

export interface InfoLink {
  id: string;
  medication_id: string;
  label: string;
  url: string;
}

export interface Settings {
  id: string;
  date_format: DateFormat;
  default_refill_lead_days: number;
  default_reorder_point: number;
  default_reorder_type: 'days' | 'quantity';
  default_reorder_qty_point: number;
}