import { OVERTIME_STATUS } from "@/lib/constants";
import { combineWib, diffMinutes } from "@/lib/date";

export function calculateAttendanceLate(input: {
  clockInAt: Date;
  workDate: string;
  shiftStartTime: string;
  lateGraceMinutes: number;
}): { lateMinutes: number } {
  const scheduledStart = combineWib(input.workDate, input.shiftStartTime, 0);
  const rawLate = diffMinutes(input.clockInAt, scheduledStart);
  const lateMinutes = rawLate <= input.lateGraceMinutes ? 0 : rawLate;
  return { lateMinutes };
}

export function calculateAttendanceOvertime(input: {
  clockOutAt: Date;
  workDate: string;
  shiftEndTime: string;
  isOvernight: boolean;
  overtimeMinMinutes: number;
}): {
  overtimeMinutes: number;
  overtimeStatus: typeof OVERTIME_STATUS.NONE | typeof OVERTIME_STATUS.PENDING;
} {
  const scheduledEnd = combineWib(
    input.workDate,
    input.shiftEndTime,
    input.isOvernight ? 1 : 0
  );

  if (input.clockOutAt.getTime() <= scheduledEnd.getTime()) {
    return { overtimeMinutes: 0, overtimeStatus: OVERTIME_STATUS.NONE };
  }

  const overtimeRaw = diffMinutes(input.clockOutAt, scheduledEnd);
  if (overtimeRaw > 0 && overtimeRaw >= input.overtimeMinMinutes) {
    return {
      overtimeMinutes: overtimeRaw,
      overtimeStatus: OVERTIME_STATUS.PENDING,
    };
  }

  return { overtimeMinutes: 0, overtimeStatus: OVERTIME_STATUS.NONE };
}
