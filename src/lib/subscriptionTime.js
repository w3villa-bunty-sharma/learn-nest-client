export function getRemainingPlanTime(expiresAt, currentTime) {
  const expirationTime = Date.parse(expiresAt);

  if (!Number.isFinite(expirationTime)) {
    return { label: "Expiration time unavailable", expired: false };
  }

  if (currentTime === null) {
    return { label: "Calculating...", expired: false };
  }

  const remainingSeconds = Math.ceil((expirationTime - currentTime) / 1000);

  if (remainingSeconds <= 0) {
    return { label: "Expired", expired: true };
  }

  const days = Math.floor(remainingSeconds / 86400);
  const hours = Math.floor((remainingSeconds % 86400) / 3600);
  const minutes = Math.floor((remainingSeconds % 3600) / 60);
  const seconds = remainingSeconds % 60;

  if (days > 0) {
    return {
      label: `${days}d ${String(hours).padStart(2, "0")}h ${String(
        minutes
      ).padStart(2, "0")}m`,
      expired: false,
    };
  }

  if (hours > 0) {
    return {
      label: `${hours}h ${String(minutes).padStart(2, "0")}m ${String(
        seconds
      ).padStart(2, "0")}s`,
      expired: false,
    };
  }

  if (minutes > 0) {
    return { label: `${minutes}m ${seconds}s`, expired: false };
  }

  return { label: `${seconds}s`, expired: false };
}
