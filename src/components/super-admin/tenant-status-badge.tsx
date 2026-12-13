import { Badge } from "@/components/ui/badge";
import {
  COMPANY_STATUS,
  COMPANY_STATUS_LABEL,
  type CompanyStatus,
} from "@/lib/constants";
import { cn } from "@/lib/utils";

export function TenantStatusBadge({ status }: { status: string }) {
  const isActive = status === COMPANY_STATUS.ACTIVE;
  const label =
    COMPANY_STATUS_LABEL[status as CompanyStatus] ?? COMPANY_STATUS_LABEL.ACTIVE;

  return (
    <Badge
      variant="outline"
      className={cn(
        "font-medium transition-colors duration-200",
        isActive
          ? "border-emerald-200 bg-emerald-50 text-emerald-800"
          : "border-rose-200 bg-rose-50 text-rose-800"
      )}
    >
      {label}
    </Badge>
  );
}
