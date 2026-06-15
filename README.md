# Medication Tracker

A React Native/Expo mobile app for tracking medications, quantities, and reminders.

## Features

- 📱 Track medications with dosage information
- ⏰ Daily reminders grouped by time (one notification per time slot)
- 🔄 Refill warnings with customizable lead time
- 🏥 Pharmacy directory with dropdown selection
- 👨‍⚕️ Prescriber directory 
- 💊 Medication shape icons with rotation Easter egg
- 📊 Dashboard with quick stats and alerts

## Getting Started

### Prerequisites
- Node.js (v14+)
- Expo CLI
- Physical device or emulator (iOS/Android)

### Installation

1. Clone the repository and navigate to the project folder
2. Install dependencies:
   ```bash
   npm install
   ```

3. Start the development server:
   ```bash
   npx expo start
   ```

4. Follow the Expo instructions to run on your device:
   - Scan QR code with Expo Go app (iOS/Android)
   - Press `a` to open on Android emulator
   - Press `i` to open on iOS simulator

## Key Features Explained

### Medication Management
- Add/edit medications with name, strength, form, quantity
- Set dosage information (units per dose, doses per day)
- Configure take times (multiple times per day)
- Set refill warnings (lead days and reorder point)

### Pharmacy & Prescriber Directories
- Add pharmacies with address and contact info
- Add prescribers with name, address, specialty
- Select pharmacy/prescriber for each medication
- Dynamic dropdowns (only show if entries exist)

### Medication Shapes
- Choose from tablet, capsule, liquid, inhaler, topical, other
- Visual icons with color coding
- Tap-to-rotate Easter egg animation

### Smart Reminders
- Group medications by take time to avoid notification spam
- One notification per time slot listing all relevant medications
- Refill warnings based on quantity and consumption rate
- Daily check-ins for refill status

## Project Structure

```
├── components/
│   └── MedicationShapeIcon.tsx    # Icon component with rotation animation
├── contexts/
│   └── ReminderContext.tsx        # Notification scheduling logic
├── screens/
│   ├── HomeScreen.tsx              # Dashboard with quick stats
│   ├── MedicationsScreen.tsx       # Medication list with refill status
│   ├── MedicationFormScreen.tsx    # Add/edit medication form
│   ├── PharmaciesScreen.tsx        # Pharmacy directory
│   ├── PharmacyFormScreen.tsx      # Add/edit pharmacy
│   ├── PrescribersScreen.tsx       # Prescriber directory
│   └── PrescriberFormScreen.tsx    # Add/edit prescriber
├── services/
│   └── database.ts                 # SQLite database operations
├── types/
│   └── index.ts                    # TypeScript type definitions
└── App.tsx                         # Main app with navigation
```

## Data Model

### Medication
- Basic info: name, strength, form, quantity
- Dosage: units per dose, doses per day, take times
- Refill: lead days, reorder point
- Shape: visual representation (tablet, capsule, etc.)
- Relations: pharmacy_id, prescriber_id

### Pharmacy
- Name, address, phone, notes

### Prescriber
- Name, address, specialty, phone, notes

## Development Notes

- Uses SQLite for local data storage
- Expo Notifications for local scheduling
- React Navigation for screen navigation
- TypeScript for type safety
- Tailwind-like styling with StyleSheet

## Future Enhancements

- Cloud sync across devices
- Barcode scanning for medication entry
- Detailed medication information integration
- Export/import functionality
- Enhanced refill tracking with pharmacy integration

## Troubleshooting

- If expo-sqlite gives plugin errors, ensure you're using the legacy import: `expo-sqlite/legacy`
- For Metro bundler issues, try clearing cache: `npx expo start -c`
- Make sure your device/emulator has sufficient storage for the SQLite database