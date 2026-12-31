export const formatNumber = (n: number) => n.toLocaleString("en-IN");

export function formatDaysAgo(days: number | null): string {
  if (days === null) return "None logged yet";
  if (days <= 0) return "Today";
  return days === 1 ? "1 day ago" : `${days} days ago`;
}
