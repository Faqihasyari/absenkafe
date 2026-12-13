"use client";

import { AlertCircle, Loader2, Upload } from "lucide-react";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { submitLeave } from "@/actions/leave";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import {
  LEAVE_TYPE,
  LEAVE_TYPE_LABEL,
  UPLOAD_PURPOSE,
  type LeaveType,
} from "@/lib/constants";
import {
  compressImageFileToJpeg,
  uploadPhotoToCloudinary,
} from "@/lib/image-compress";

export function LeaveForm({ defaultDate }: { defaultDate: string }) {
  const [type, setType] = useState<LeaveType>(LEAVE_TYPE.SICK);
  const [startDate, setStartDate] = useState(defaultDate);
  const [endDate, setEndDate] = useState(defaultDate);
  const [reason, setReason] = useState("");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [fileInputKey, setFileInputKey] = useState(0);
  const [isPending, startTransition] = useTransition();

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErrorMsg(null);

    if (!selectedFile) {
      setErrorMsg("Foto bukti (mis. surat dokter) wajib dilampirkan.");
      return;
    }

    startTransition(async () => {
      try {
        const compressed = await compressImageFileToJpeg(selectedFile, 800, 0.8);
        const attachmentUrl = await uploadPhotoToCloudinary(
          compressed,
          UPLOAD_PURPOSE.LEAVE_PROOF
        );

        const result = await submitLeave({
          type,
          startDate,
          endDate,
          reason,
          attachmentUrl,
        });

        if (result.ok) {
          toast.success(
            result.message ?? "Pengajuan izin berhasil dikirim."
          );
          setReason("");
          setSelectedFile(null);
          setFileInputKey((k) => k + 1);
        } else {
          setErrorMsg(result.message);
          toast.error(result.message);
        }
      } catch (err) {
        const msg =
          err instanceof Error
            ? err.message
            : "Gagal mengirim pengajuan izin.";
        setErrorMsg(msg);
        toast.error(msg);
      }
    });
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4" noValidate>
      {errorMsg ? (
        <Alert variant="destructive" role="alert">
          <AlertCircle className="size-4" aria-hidden="true" />
          <AlertDescription>{errorMsg}</AlertDescription>
        </Alert>
      ) : null}

      <div className="space-y-2">
        <Label htmlFor="leave-type">Jenis Pengajuan</Label>
        <Select
          value={type}
          onValueChange={(val) => setType(val as LeaveType)}
          disabled={isPending}
        >
          <SelectTrigger id="leave-type" className="h-11 w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={LEAVE_TYPE.SICK}>
              {LEAVE_TYPE_LABEL.SICK}
            </SelectItem>
            <SelectItem value={LEAVE_TYPE.PERMIT}>
              {LEAVE_TYPE_LABEL.PERMIT}
            </SelectItem>
            <SelectItem value={LEAVE_TYPE.LEAVE}>
              {LEAVE_TYPE_LABEL.LEAVE}
            </SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-2">
          <Label htmlFor="leave-start">Tanggal Mulai</Label>
          <Input
            id="leave-start"
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            required
            disabled={isPending}
            className="h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="leave-end">Tanggal Selesai</Label>
          <Input
            id="leave-end"
            type="date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            required
            disabled={isPending}
            className="h-11"
          />
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="leave-reason">Alasan</Label>
        <Textarea
          id="leave-reason"
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          placeholder="Jelaskan alasan izin atau sakit (minimal 5 karakter)"
          rows={3}
          required
          disabled={isPending}
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="leave-proof">Foto Bukti (Surat Dokter / Bukti)</Label>
        <Input
          key={fileInputKey}
          id="leave-proof"
          type="file"
          accept="image/*"
          disabled={isPending}
          onChange={(e) => {
            const f = e.target.files?.[0] ?? null;
            setSelectedFile(f);
            setErrorMsg(null);
          }}
          className="h-11 cursor-pointer file:mr-3 file:rounded-md file:border-0 file:bg-stone-100 file:px-3 file:py-1.5 file:text-xs file:font-medium"
        />
        <p className="text-xs text-stone-500">
          Pilih foto dari kamera atau galeri. Foto dikompresi otomatis sebelum
          dikirim.
        </p>
      </div>

      <Button
        type="submit"
        disabled={isPending}
        className="h-12 w-full text-base transition-all duration-150 active:scale-[0.98]"
      >
        {isPending ? (
          <>
            <Loader2 className="mr-2 size-4 animate-spin" aria-hidden="true" />
            Mengirim...
          </>
        ) : (
          <>
            <Upload className="mr-2 size-4" aria-hidden="true" />
            Kirim Pengajuan
          </>
        )}
      </Button>
    </form>
  );
}
