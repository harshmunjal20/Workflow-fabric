// Fixed launch date so redeployments never restart existing accounts' trials.
const launch = Date.parse("2027-01-01T08:40:00Z");
const duration = 30 * 24 * 60 * 60 * 1000;

export function trialEndsAt(createdAt: Date) {
  return Math.max(launch, new Date(createdAt).getTime()) + duration;
}
