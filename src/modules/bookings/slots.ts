/** Non-overlapping 1 h 30 slots, from 07:00 until 22:00. */
export const SLOT_MINUTES = [7 * 60, 8 * 60 + 30, 10 * 60, 11 * 60 + 30, 13 * 60, 14 * 60 + 30, 16 * 60, 17 * 60 + 30, 19 * 60, 20 * 60 + 30]

/** How far ahead a pitch can be requested from the public calendar. */
export const BOOKING_HORIZON_DAYS = 90

export function isSlotStart(hour: number, minute: number) {
  return SLOT_MINUTES.includes(hour * 60 + minute)
}
