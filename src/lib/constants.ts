export const OPEN_ATTENDANCE_WINDOW_HOURS = 18;

export const COMPANY_STATUS = {
  ACTIVE: "ACTIVE",
  SUSPENDED: "SUSPENDED",
} as const;
export type CompanyStatus = (typeof COMPANY_STATUS)[keyof typeof COMPANY_STATUS];

export const ROLE = {
  SUPER_ADMIN: "SUPER_ADMIN",
  OWNER: "OWNER",
  EMPLOYEE: "EMPLOYEE",
} as const;
export type Role = (typeof ROLE)[keyof typeof ROLE];

export const SALARY_TYPE = {
  MONTHLY: "MONTHLY",
  DAILY: "DAILY",
} as const;
export type SalaryType = (typeof SALARY_TYPE)[keyof typeof SALARY_TYPE];

export const OVERTIME_STATUS = {
  NONE: "NONE",
  PENDING: "PENDING",
  APPROVED: "APPROVED",
  REJECTED: "REJECTED",
} as const;
export type OvertimeStatus =
  (typeof OVERTIME_STATUS)[keyof typeof OVERTIME_STATUS];

export const LEAVE_TYPE = {
  SICK: "SICK",
  PERMIT: "PERMIT",
  LEAVE: "LEAVE",
} as const;
export type LeaveType = (typeof LEAVE_TYPE)[keyof typeof LEAVE_TYPE];

export const REQUEST_STATUS = {
  PENDING: "PENDING",
  APPROVED: "APPROVED",
  REJECTED: "REJECTED",
} as const;
export type RequestStatus = (typeof REQUEST_STATUS)[keyof typeof REQUEST_STATUS];

export const LATE_PENALTY_TYPE = {
  FLAT_PER_EVENT: "FLAT_PER_EVENT",
  PER_MINUTE: "PER_MINUTE",
} as const;
export type LatePenaltyType =
  (typeof LATE_PENALTY_TYPE)[keyof typeof LATE_PENALTY_TYPE];

export const PERIOD_STATUS = {
  DRAFT: "DRAFT",
  FINALIZED: "FINALIZED",
} as const;
export type PeriodStatus = (typeof PERIOD_STATUS)[keyof typeof PERIOD_STATUS];

export const PAYSLIP_ITEM_TYPE = {
  EARNING: "EARNING",
  DEDUCTION: "DEDUCTION",
} as const;
export type PayslipItemType =
  (typeof PAYSLIP_ITEM_TYPE)[keyof typeof PAYSLIP_ITEM_TYPE];

export const UPLOAD_PURPOSE = {
  ATTENDANCE_PHOTO: "ATTENDANCE_PHOTO",
  LEAVE_PROOF: "LEAVE_PROOF",
} as const;
export type UploadPurpose = (typeof UPLOAD_PURPOSE)[keyof typeof UPLOAD_PURPOSE];

export const ROLE_HOME: Record<Role, string> = {
  SUPER_ADMIN: "/super-admin",
  OWNER: "/dashboard",
  EMPLOYEE: "/karyawan",
};

export const COMPANY_STATUS_LABEL: Record<CompanyStatus, string> = {
  ACTIVE: "Aktif",
  SUSPENDED: "Ditangguhkan",
};

export const ROLE_LABEL: Record<Role, string> = {
  SUPER_ADMIN: "Super Admin",
  OWNER: "Owner",
  EMPLOYEE: "Karyawan",
};

export const SALARY_TYPE_LABEL: Record<SalaryType, string> = {
  MONTHLY: "Bulanan",
  DAILY: "Harian",
};

export const LEAVE_TYPE_LABEL: Record<LeaveType, string> = {
  SICK: "Sakit",
  PERMIT: "Izin",
  LEAVE: "Cuti",
};

export const REQUEST_STATUS_LABEL: Record<RequestStatus, string> = {
  PENDING: "Menunggu",
  APPROVED: "Disetujui",
  REJECTED: "Ditolak",
};

export const OVERTIME_STATUS_LABEL: Record<OvertimeStatus, string> = {
  NONE: "Tidak Ada Lembur",
  PENDING: "Menunggu",
  APPROVED: "Disetujui",
  REJECTED: "Ditolak",
};

export const PERIOD_STATUS_LABEL: Record<PeriodStatus, string> = {
  DRAFT: "Draf",
  FINALIZED: "Final",
};

export const PAYSLIP_ITEM_TYPE_LABEL: Record<PayslipItemType, string> = {
  EARNING: "Pendapatan",
  DEDUCTION: "Potongan",
};

export const LATE_PENALTY_TYPE_LABEL: Record<LatePenaltyType, string> = {
  FLAT_PER_EVENT: "Tetap per Kejadian",
  PER_MINUTE: "Per Menit",
};

export type ActionResult<T = undefined> =
  | { ok: true; message?: string; data?: T }
  | { ok: false; message: string; fieldErrors?: Record<string, string[]> };
