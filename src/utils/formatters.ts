export function formatSyncTimestamp(iso: string | null): string {
  if (!iso) return 'Never synced';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return 'Unknown';

  return date.toLocaleString(undefined, {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function getClassModeLabel(code: string): string {
  switch (code.toUpperCase()) {
    case 'L':
      return 'LECTURE';
    case 'P':
    case 'LAB':
      return 'LAB';
    case 'T':
      return 'TUTORIAL';
    default:
      return code || 'CLASS';
  }
}
