import {
  createContext,
  useContext,
  useState,
  useCallback,
  useEffect,
  type ReactNode,
} from 'react';
import type { OKRData, KeyResult } from '../types/okr';

const STORAGE_KEY_DATA = 'okr-tracker-data';
const STORAGE_KEY_CUSTOMER = 'okr-tracker-customer';

function loadFromStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (raw === null) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

interface OKRContextValue {
  data: OKRData | null;
  customerName: string;
  setCustomerName: (name: string) => void;
  loadData: (data: OKRData) => void;
  updateScore: (
    phaseIndex: number,
    krIndex: number,
    score: number | null
  ) => void;
  addKeyResult: (phaseIndex: number, kr: KeyResult) => void;
  updateKeyResult: (
    phaseIndex: number,
    krIndex: number,
    kr: Partial<KeyResult>
  ) => void;
  moveKeyResult: (
    fromPhase: number,
    krIndex: number,
    toPhase: number,
    updates?: Partial<KeyResult>
  ) => void;
  reorderKeyResult: (
    phaseIndex: number,
    fromIndex: number,
    toIndex: number
  ) => void;
  deleteKeyResult: (phaseIndex: number, krIndex: number) => void;
  resetData: () => void;
}

const OKRContext = createContext<OKRContextValue | null>(null);

export function OKRProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<OKRData | null>(() =>
    loadFromStorage<OKRData | null>(STORAGE_KEY_DATA, null)
  );
  const [customerName, setCustomerName] = useState<string>(() =>
    loadFromStorage<string>(STORAGE_KEY_CUSTOMER, '')
  );

  // Sync to localStorage on every state change
  useEffect(() => {
    if (data === null) {
      localStorage.removeItem(STORAGE_KEY_DATA);
    } else {
      localStorage.setItem(STORAGE_KEY_DATA, JSON.stringify(data));
    }
  }, [data]);

  useEffect(() => {
    if (customerName) {
      localStorage.setItem(STORAGE_KEY_CUSTOMER, JSON.stringify(customerName));
    } else {
      localStorage.removeItem(STORAGE_KEY_CUSTOMER);
    }
  }, [customerName]);

  const loadData = useCallback((newData: OKRData) => {
    setData(structuredClone(newData));
  }, []);

  const updateScore = useCallback(
    (phaseIndex: number, krIndex: number, score: number | null) => {
      setData((prev) => {
        if (!prev) return prev;
        const next = structuredClone(prev);
        next.okrs[phaseIndex].key_results[krIndex].score = score;
        return next;
      });
    },
    []
  );

  const addKeyResult = useCallback(
    (phaseIndex: number, kr: KeyResult) => {
      setData((prev) => {
        if (!prev) return prev;
        const next = structuredClone(prev);
        next.okrs[phaseIndex].key_results.push(kr);
        return next;
      });
    },
    []
  );

  const updateKeyResult = useCallback(
    (phaseIndex: number, krIndex: number, updates: Partial<KeyResult>) => {
      setData((prev) => {
        if (!prev) return prev;
        const next = structuredClone(prev);
        const kr = next.okrs[phaseIndex].key_results[krIndex];
        Object.assign(kr, updates);
        return next;
      });
    },
    []
  );

  const deleteKeyResult = useCallback(
    (phaseIndex: number, krIndex: number) => {
      setData((prev) => {
        if (!prev) return prev;
        const next = structuredClone(prev);
        next.okrs[phaseIndex].key_results.splice(krIndex, 1);
        return next;
      });
    },
    []
  );

  const moveKeyResult = useCallback(
    (fromPhase: number, krIndex: number, toPhase: number, updates?: Partial<KeyResult>) => {
      setData((prev) => {
        if (!prev) return prev;
        const next = structuredClone(prev);
        const [kr] = next.okrs[fromPhase].key_results.splice(krIndex, 1);
        if (updates) Object.assign(kr, updates);
        next.okrs[toPhase].key_results.push(kr);
        return next;
      });
    },
    []
  );

  const reorderKeyResult = useCallback(
    (phaseIndex: number, fromIndex: number, toIndex: number) => {
      if (fromIndex === toIndex) return;
      setData((prev) => {
        if (!prev) return prev;
        const next = structuredClone(prev);
        const krs = next.okrs[phaseIndex].key_results;
        const [moved] = krs.splice(fromIndex, 1);
        krs.splice(toIndex, 0, moved);
        return next;
      });
    },
    []
  );

  const resetData = useCallback(() => {
    setData(null);
    setCustomerName('');
    localStorage.removeItem(STORAGE_KEY_DATA);
    localStorage.removeItem(STORAGE_KEY_CUSTOMER);
  }, []);

  return (
    <OKRContext.Provider
      value={{
        data,
        customerName,
        setCustomerName,
        loadData,
        updateScore,
        addKeyResult,
        updateKeyResult,
        moveKeyResult,
        reorderKeyResult,
        deleteKeyResult,
        resetData,
      }}
    >
      {children}
    </OKRContext.Provider>
  );
}

export function useOKR() {
  const ctx = useContext(OKRContext);
  if (!ctx) throw new Error('useOKR must be used within OKRProvider');
  return ctx;
}
