"use client";

import { Search } from "lucide-react";
import { useRouter } from "next/navigation";
import { startTransition, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

interface BranchOption {
  id: string;
  name: string;
}

export function EmployeeFilters({
  branches,
  initialBranchId,
  initialQuery,
}: {
  branches: BranchOption[];
  initialBranchId: string;
  initialQuery: string;
}) {
  const router = useRouter();
  const [branchId, setBranchId] = useState(initialBranchId || "ALL");
  const [query, setQuery] = useState(initialQuery);

  function applyFilters(nextBranch: string, nextQuery: string) {
    const params = new URLSearchParams();
    if (nextBranch && nextBranch !== "ALL") {
      params.set("cabang", nextBranch);
    }
    if (nextQuery.trim()) {
      params.set("q", nextQuery.trim());
    }
    const qs = params.toString();
    startTransition(() => {
      router.push(qs ? `/dashboard/karyawan?${qs}` : "/dashboard/karyawan");
    });
  }

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        applyFilters(branchId, query);
      }}
      className="flex flex-col gap-3 sm:flex-row sm:items-center"
    >
      <div className="relative flex-1">
        <Search
          className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-stone-400"
          aria-hidden="true"
        />
        <Input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Cari nama karyawan..."
          aria-label="Cari nama karyawan"
          className="h-10 pl-9"
        />
      </div>

      <Select
        value={branchId}
        onValueChange={(val) => {
          setBranchId(val);
          applyFilters(val, query);
        }}
      >
        <SelectTrigger className="h-10 w-full sm:w-52" aria-label="Filter cabang">
          <SelectValue placeholder="Semua Cabang" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="ALL">Semua Cabang</SelectItem>
          {branches.map((b) => (
            <SelectItem key={b.id} value={b.id}>
              {b.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      <Button type="submit" variant="secondary" className="h-10">
        Cari
      </Button>
    </form>
  );
}
