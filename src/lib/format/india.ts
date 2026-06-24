export function formatINR(amount: number): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatIndianNumber(n: number): string {
  return new Intl.NumberFormat("en-IN").format(n);
}

export function formatISTDate(iso?: string): string {
  if (!iso) return "—";
  return new Date(iso).toLocaleString("en-IN", {
    timeZone: "Asia/Kolkata",
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });
}

export function formatISTDateShort(iso?: string): string {
  if (!iso) return "—";
  return new Date(iso).toLocaleDateString("en-IN", {
    timeZone: "Asia/Kolkata",
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export function formatViewsIN(count?: number): string {
  if (!count) return "—";
  if (count >= 10_000_000) return `${(count / 10_000_000).toFixed(2)} Cr views`;
  if (count >= 100_000) return `${(count / 100_000).toFixed(2)} L views`;
  if (count >= 1_000) return `${(count / 1_000).toFixed(1)}K views`;
  return `${formatIndianNumber(count)} views`;
}
