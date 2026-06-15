# Code Review Report - Medication Tracker

**Project:** Medication Tracker (React Native + Expo)  
**Review Date:** February 22, 2026  
**Reviewer:** Senior Staff-Level Code Review  
**Scope:** Production Constraints: Correctness > Security > Reliability > Performance > Readability

---

## Executive Summary

- **Overall Assessment:** Functional MVP with solid foundations but several production-critical gaps
- **Architecture:** Clean separation with contexts, services, screens, and components
- **Strengths:** TypeScript usage, component organization, state management patterns
- **Critical Gaps:** No input validation, no error boundaries, SQL injection risks, missing error handling
- **Test Coverage:** None (0% - major risk for production)

---

## Top Risks

### 1. SQL Injection Vulnerability in Database Queries
**Severity:** Critical  
**Why it matters:** User-provided data (e.g., medication names, addresses) flows directly into SQL queries without parameterized sanitization in some paths.  
**Evidence:**  
- `services/database.ts:287` - `JSON.stringify(medication.take_times)` - array data inserted without validation
- `services/database.ts:110` - Pharmacy/prescriber data inserted with string concatenation via `|| null`
**Recommended Fix:**  
```typescript
// Validate all inputs before database operations
const validateStringInput = (value: unknown, fieldName: string): string => {
  if (typeof value !== 'string') throw new Error(`${fieldName} must be a string`);
  if (value.length > 1000) throw new Error(`${fieldName} exceeds max length`);
  return value;
};

// Use parameterized queries - already done in most places, but verify ALL params
```

---

### 2. No Error Boundaries - App Will Crash on Runtime Errors
**Severity:** Critical  
**Why it matters:** React Native has no error boundary wrapper. Any uncaught exception will display a blank screen with no recovery option.  
**Evidence:**  
- `App.tsx` - No error boundary wrapping NavigationContainer
- All screen components lack try/catch for async operations
**Recommended Fix:**  
```typescript
// Create ErrorBoundary.tsx
import React from 'react';
import { View, Text, Button } from 'react-native';

export class ErrorBoundary extends React.Component {
  state = { hasError: false, error: null };
  
  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error };
  }
  
  componentDidCatch(error: Error, info: React.ErrorInfo) {
    console.error('Error caught:', error, info.componentStack);
  }
  
  render() {
    if (this.state.hasError) {
      return (
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', padding: 20 }}>
          <Text style={{ fontSize: 18, marginBottom: 20 }}>Something went wrong</Text>
          <Button title="Try Again" onPress={() => this.setState({ hasError: false })} />
        </View>
      );
    }
    return this.props.children;
  }
}
```

---

### 3. No Input Validation on Form Data
**Severity:** High  
**Why it matters:** Medication names, quantities, and other fields accept any input without validation. Negative quantities, empty names, or malformed data can corrupt the database.  
**Evidence:**  
- `MedicationFormScreen.tsx` - No validation before calling `insertMedication`
- `services/database.ts:274-303` - Accepts any values without bounds checking
**Recommended Fix:**  
```typescript
// Add validation in MedicationFormScreen.tsx before handleSave
const validateMedication = (data: typeof formData): void => {
  if (!data.name.trim()) throw new Error('Medication name is required');
  if (data.name.length > 100) throw new Error('Name too long');
  
  const qty = parseInt(data.quantity_on_hand);
  if (isNaN(qty) || qty < 0) throw new Error('Invalid quantity');
  if (qty > 10000) throw new Error('Quantity exceeds maximum (10000)');
  
  const doses = parseInt(data.doses_per_day);
  if (isNaN(doses) || doses < 1 || doses > 24) throw new Error('Doses per day must be 1-24');
};
```

---

### 4. Division by Zero Risk in Refill Calculations
**Severity:** High  
**Why it matters:** `unit_per_dose` or `doses_per_day` could be 0, causing NaN/infinity values.  
**Evidence:**  
- `contexts/ReminderContext.tsx:72` - `med.quantity_on_hand / (med.unit_per_dose * med.doses_per_day)` - no guard against zero
- `screens/HomeScreen.tsx` - Similar calculation without guards
**Recommended Fix:**  
```typescript
// Safe calculation function
const calculateDaysLeft = (med: Medication): number => {
  const dailyUsage = med.unit_per_dose * med.doses_per_day;
  if (dailyUsage <= 0) return Infinity; // Or throw error
  return Math.floor(med.quantity_on_hand / dailyUsage);
};
```

---

### 5. Unused Exports and Dead Code
**Severity:** Medium  
**Why it matters:** `useAnimatedCounterStyle` and `getAnimatedStyle` in CounterContext.tsx are exported but broken (line 191-196).  
**Evidence:**  
- `contexts/CounterContext.tsx:189-202` - Dead code, never used
**Recommended Fix:** Remove unused exports or fix them properly.

---

### 6. Inconsistent Error Handling in Database Operations
**Severity:** Medium  
**Why it matters:** Some database operations silently fail with no user feedback.  
**Evidence:**  
- `services/database.ts:106-117` - Promise wraps error but no cleanup on transaction failure
- `contexts/CounterContext.tsx:89-109` - Error swallowed with only console.error
**Recommended Fix:**  
```typescript
// Add user-facing error handling
const refreshAllCounts = useCallback(async () => {
  try {
    // ... existing code
  } catch (error) {
    console.error('Failed to refresh counts:', error);
    // Consider adding to a toast/notification system for user visibility
    throw error; // Re-throw for callers to handle
  }
}, []);
```

---

### 7. No Retry Logic or Idempotency for Network Operations
**Severity:** Medium  
**Why it matters:** Notification scheduling (ReminderContext) has no retry on failure.  
**Evidence:**  
- `contexts/ReminderContext.tsx:33-92` - Single attempt only, no retry with jitter
**Recommended Fix:**  
```typescript
const scheduleWithRetry = async (fn: () => Promise<void>, retries = 3) => {
  for (let i = 0; i < retries; i++) {
    try {
      await fn();
      return;
    } catch (error) {
      if (i === retries - 1) throw error;
      await new Promise(r => setTimeout(r, Math.random() * 1000 * Math.pow(2, i)));
    }
  }
};
```

---

### 8. Hardcoded Magic Numbers Throughout Codebase
**Severity:** Low  
**Why it matters:** Maintainability issue - values like 7, 14, 21, 30, 60 for refill days are hardcoded in multiple places.  
**Evidence:**  
- `types/index.ts` - Settings defaults
- `screens/SettingsScreen.tsx` - REFILL_LEAD_OPTIONS array  
- `services/database.ts:58-60` - Default values
**Recommended Fix:** Create a constants file:
```typescript
// constants/index.ts
export const REFILl_LEAD_DAYS_OPTIONS = [7, 14, 21, 30, 60] as const;
export const REORDER_POINT_OPTIONS = [3, 5, 7, 10, 14] as const;
export const MAX_QUANTITY = 10000;
export const MAX_NAME_LENGTH = 100;
```

---

### 9. Missing Indexes on Frequently Queried Columns
**Severity:** Low  
**Why it matters:** SQLite will do full table scans for `take_times` and calculation queries.  
**Evidence:**  
- `services/database.ts:395-397` - `WHERE (quantity_on_hand / ...) <= refill_lead_days` requires scan
**Recommended Fix:** Add indexes after initial implementation testing:
```sql
CREATE INDEX IF NOT EXISTS idx_medications_refill ON medications(quantity_on_hand, refill_lead_days);
```

---

### 10. No Logging/Observability Strategy
**Severity:** Low  
**Why it matters:** No structured logging, no crash reporting, no analytics.  
**Evidence:**  
- All error handling uses bare `console.error`
- No integration with crash reporting (Sentry, etc.)
**Recommended Fix:** Add structured logging:
```typescript
const logger = {
  error: (ctx: string, err: Error) => console.error(JSON.stringify({ 
    timestamp: new Date().toISOString(), 
    level: 'error', 
    context: ctx, 
    message: err.message 
  })),
  info: (ctx: string, msg: string) => console.log(JSON.stringify({
    timestamp: new Date().toISOString(),
    level: 'info',
    context: ctx,
    message: msg
  }))
};
```

---

## Quick Wins

1. **Add ErrorBoundary** to App.tsx (lines 52-107) - 30 min work
2. **Add input validation** to MedicationFormScreen - 1 hour work  
3. **Add zero-division guard** in reminder calculations - 15 min work
4. **Remove dead code** (CounterContext line 189-202) - 5 min work
5. **Add constants file** for magic numbers - 30 min work

---

## Non-Blocking Suggestions (Future Improvements)

1. **Add unit tests** - Critical for production. Start with database operations and validation
2. **Add E2E tests** with Detox or Cypress  
3. **Integrate Sentry** for crash reporting
4. **Add migration system** for database schema changes
5. **Implement proper loading states** - Currently screens show blank while loading
6. **Add optimistic updates** for better UX on slow devices
7. **Consider React Query** for better data synchronization
8. **Add biometric authentication** for medication data privacy
9. **Implement proper pagination** for large medication lists
10. **Add export/backup** functionality for user data

---

## Metrics

- **Lines of Code (excluding node_modules):** ~2,500 TSX/TS files
- **Cyclomatic Complexity:** Low - simple conditional flows
- **Bundle Size:** Not measured (needs build)
- **Test Coverage:** 0%
- **TypeScript Strict Mode:** Partial (some `any` types in navigation)

---

## Questions / Missing Context

1. What is the target deployment platform (App Store, Google Play, enterprise distribution)?
2. Are there any compliance requirements (HIPAA, GDPR) for medication data?
3. What is the expected offline-first vs. cloud-sync model?
4. Are there plans for multi-user or caregiver features?
5. What crash reporting/monitoring solution is preferred?

---

**Review Complete**
