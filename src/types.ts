/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface ScheduleRow {
  id: string;
  name: string;
  division: string;
  team: string; // e.g. "CASHIER TEAM"
  days: string[]; // 7 elements, indexed 0 (Monday) to 6 (Sunday)
  gender?: "MALE" | "FEMALE";
}

export interface PantryDay {
  day: string; // SENIN, SELASA, etc.
  assignees: string[];
}

export interface ScheduleData {
  weekId: string; // "YYYY-MM-DD" e.g., "2026-06-15" representing Monday of that week
  period: string; // e.g. "15 - 21 Juni 2026"
  locked: boolean;
  note: string; // "Bagus 1, Bagus Semuaa."
  rows: ScheduleRow[];
  pantry: PantryDay[];
  holidays?: boolean[]; // 7 elements (index 0=Monday to 6=Sunday)
  holidayNames?: string[]; // 7 elements for Indonesian public holiday names
}

export interface LockRequest {
  password?: string;
  locked: boolean;
}
