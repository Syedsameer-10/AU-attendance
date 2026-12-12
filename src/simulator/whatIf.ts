export interface WhatIfPrediction {
  missedClasses: number;
  projectedTotal: number;
  projectedPresent: number;
  predictedPercentage: number;
  isAboveThreshold: boolean;
}

export const ATTENDANCE_THRESHOLD = 75;

/**
 * Computes attendance projections if the student misses the next 1..4 classes.
 * Formula: Predicted Attendance = Present / (Total Classes Conducted + Missed Classes) * 100
 * Pure calculation; does not modify stored attendance records.
 */
export function calculateWhatIfPredictions(
  presentCount: number,
  totalConducted: number,
  maxMisses = 4
): WhatIfPrediction[] {
  const results: WhatIfPrediction[] = [];
  for (let missed = 1; missed <= maxMisses; missed++) {
    const projectedTotal = totalConducted + missed;
    const rawPerc =
      projectedTotal > 0 ? (presentCount / projectedTotal) * 100 : 0;
    const predictedPercentage = Math.round(rawPerc * 10) / 10;
    results.push({
      missedClasses: missed,
      projectedTotal,
      projectedPresent: presentCount,
      predictedPercentage,
      isAboveThreshold: predictedPercentage >= ATTENDANCE_THRESHOLD,
    });
  }
  return results;
}
