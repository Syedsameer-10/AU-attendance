import * as SecureStore from 'expo-secure-store';

const LAST_AUTH_AT_KEY = 'au_last_auth_at';
const LAST_AUTH_DATE_KEY = 'au_last_auth_date';

function getTodayDateString(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export async function recordAuthenticatedSession(): Promise<void> {
  const nowIso = new Date().toISOString();
  const today = getTodayDateString();
  await SecureStore.setItemAsync(LAST_AUTH_AT_KEY, nowIso);
  await SecureStore.setItemAsync(LAST_AUTH_DATE_KEY, today);
}

export async function clearAuthenticatedSession(): Promise<void> {
  await SecureStore.deleteItemAsync(LAST_AUTH_AT_KEY);
  await SecureStore.deleteItemAsync(LAST_AUTH_DATE_KEY);
}

export async function getSessionStatus(): Promise<{
  authenticatedToday: boolean;
  lastAuthAt: string | null;
}> {
  const lastAuthAt = await SecureStore.getItemAsync(LAST_AUTH_AT_KEY);
  const lastAuthDate = await SecureStore.getItemAsync(LAST_AUTH_DATE_KEY);
  return {
    authenticatedToday: Boolean(lastAuthAt && lastAuthDate === getTodayDateString()),
    lastAuthAt,
  };
}
