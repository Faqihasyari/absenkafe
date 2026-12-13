"use client";

import {
  AlertCircle,
  Camera,
  CheckCircle2,
  Loader2,
  MapPin,
  RefreshCw,
  RotateCcw,
} from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState, useTransition } from "react";
import { toast } from "sonner";
import {
  clockIn,
  clockOut,
  type ClockInResultData,
  type ClockOutResultData,
} from "@/actions/attendance";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { OVERTIME_STATUS, UPLOAD_PURPOSE } from "@/lib/constants";
import { formatDateId, formatTimeWib } from "@/lib/date";
import { distanceMeters } from "@/lib/haversine";
import {
  compressCanvasToJpeg,
  uploadPhotoToCloudinary,
} from "@/lib/image-compress";

interface AttendanceCameraProps {
  mode: "CLOCK_IN" | "CLOCK_OUT";
  branch: {
    name: string;
    address: string;
    latitude: number;
    longitude: number;
    radiusMeters: number;
  };
  shiftLabel: string | null;
}

export function AttendanceCamera({
  mode,
  branch,
  shiftLabel,
}: AttendanceCameraProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const previewUrlRef = useRef<string | null>(null);

  const [cameraError, setCameraError] = useState<string | null>(null);
  const [cameraReady, setCameraReady] = useState(false);
  const [photoBlob, setPhotoBlob] = useState<Blob | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  const [coords, setCoords] = useState<{
    latitude: number;
    longitude: number;
  } | null>(null);
  const [gpsStatus, setGpsStatus] = useState<"loading" | "ready" | "error">(
    "loading"
  );
  const [gpsError, setGpsError] = useState<string | null>(null);

  const [submitError, setSubmitError] = useState<string | null>(null);
  const [clockInSuccess, setClockInSuccess] =
    useState<ClockInResultData | null>(null);
  const [clockOutSuccess, setClockOutSuccess] =
    useState<ClockOutResultData | null>(null);

  const [isPending, startTransition] = useTransition();

  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      for (const track of streamRef.current.getTracks()) {
        track.stop();
      }
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  }, []);

  const connectCamera = useCallback(async (isCancelled: () => boolean) => {
    if (!navigator.mediaDevices?.getUserMedia) {
      if (!isCancelled()) {
        setCameraError(
          "Izin kamera diperlukan untuk absen. Aktifkan kamera pada pengaturan browser Anda."
        );
      }
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "user" },
        audio: false,
      });

      if (isCancelled()) {
        for (const track of stream.getTracks()) {
          track.stop();
        }
        return;
      }

      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
      if (!isCancelled()) {
        setCameraReady(true);
      }
    } catch {
      if (!isCancelled()) {
        setCameraError(
          "Izin kamera diperlukan untuk absen. Aktifkan kamera pada pengaturan browser Anda."
        );
      }
    }
  }, []);

  const fetchGpsPosition = useCallback((isCancelled: () => boolean) => {
    if (!navigator.geolocation) {
      if (!isCancelled()) {
        setGpsStatus("error");
        setGpsError(
          "Lokasi tidak dapat diperoleh. Aktifkan GPS dan izinkan akses lokasi, lalu coba lagi."
        );
      }
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        if (isCancelled()) return;
        setCoords({
          latitude: pos.coords.latitude,
          longitude: pos.coords.longitude,
        });
        setGpsStatus("ready");
      },
      () => {
        if (isCancelled()) return;
        setCoords(null);
        setGpsStatus("error");
        setGpsError(
          "Lokasi tidak dapat diperoleh. Aktifkan GPS dan izinkan akses lokasi, lalu coba lagi."
        );
      },
      {
        enableHighAccuracy: true,
        timeout: 15000,
        maximumAge: 0,
      }
    );
  }, []);

  useEffect(() => {
    let cancelled = false;
    const isCancelled = () => cancelled;

    const timer = window.setTimeout(() => {
      void connectCamera(isCancelled);
      fetchGpsPosition(isCancelled);
    }, 0);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
      stopCamera();
      if (previewUrlRef.current) {
        URL.revokeObjectURL(previewUrlRef.current);
      }
    };
  }, [connectCamera, fetchGpsPosition, stopCamera]);

  function handleRetryLocation() {
    setGpsStatus("loading");
    setGpsError(null);
    fetchGpsPosition(() => false);
  }

  async function handleCapture() {
    const video = videoRef.current;
    if (!video || !video.videoWidth || !video.videoHeight) {
      toast.error("Kamera belum siap. Silakan tunggu sebentar.");
      return;
    }

    try {
      const blob = await compressCanvasToJpeg(
        video.videoWidth,
        video.videoHeight,
        (ctx, w, h) => ctx.drawImage(video, 0, 0, w, h),
        800,
        0.8
      );

      if (previewUrlRef.current) {
        URL.revokeObjectURL(previewUrlRef.current);
      }
      const nextUrl = URL.createObjectURL(blob);
      previewUrlRef.current = nextUrl;

      setPhotoBlob(blob);
      setPreviewUrl(nextUrl);
      setSubmitError(null);
      setCameraReady(false);
      stopCamera();
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Gagal mengambil foto."
      );
    }
  }

  function handleRetake() {
    if (previewUrlRef.current) {
      URL.revokeObjectURL(previewUrlRef.current);
      previewUrlRef.current = null;
    }
    setPhotoBlob(null);
    setPreviewUrl(null);
    setSubmitError(null);
    setCameraError(null);
    setCameraReady(false);
    stopCamera();
    void connectCamera(() => false);
  }

  function handleSubmit() {
    if (!photoBlob || !coords) return;
    setSubmitError(null);

    startTransition(async () => {
      try {
        const photoUrl = await uploadPhotoToCloudinary(
          photoBlob,
          UPLOAD_PURPOSE.ATTENDANCE_PHOTO
        );

        if (mode === "CLOCK_IN") {
          const result = await clockIn({
            photoUrl,
            latitude: coords.latitude,
            longitude: coords.longitude,
          });
          if (result.ok && result.data) {
            toast.success(result.message ?? "Absen masuk berhasil.");
            setClockInSuccess(result.data);
          } else if (!result.ok) {
            setSubmitError(result.message);
            toast.error(result.message);
          }
        } else {
          const result = await clockOut({
            photoUrl,
            latitude: coords.latitude,
            longitude: coords.longitude,
          });
          if (result.ok && result.data) {
            toast.success(result.message ?? "Absen pulang berhasil.");
            setClockOutSuccess(result.data);
          } else if (!result.ok) {
            setSubmitError(result.message);
            toast.error(result.message);
          }
        }
      } catch (err) {
        const msg =
          err instanceof Error
            ? err.message
            : "Terjadi kesalahan saat mengirim absen.";
        setSubmitError(msg);
        toast.error(msg);
      }
    });
  }

  if (clockInSuccess) {
    return (
      <Card className="border-emerald-200 bg-emerald-50/40 shadow-xs">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg text-emerald-900">
            <CheckCircle2 className="size-5 text-emerald-700" aria-hidden="true" />
            Absen Masuk Tercatat
          </CardTitle>
          <CardDescription>
            {clockInSuccess.branchName} ({formatDateId(clockInSuccess.workDate)})
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4 text-sm">
          <div className="flex justify-between">
            <span className="text-stone-600">Jam Masuk</span>
            <span className="font-mono font-semibold text-stone-900">
              {formatTimeWib(new Date(clockInSuccess.clockInAt))} WIB
            </span>
          </div>
          {clockInSuccess.lateMinutes > 0 ? (
            <div className="flex justify-between text-amber-900">
              <span>Keterlambatan</span>
              <span className="font-semibold">
                {clockInSuccess.lateMinutes} menit
              </span>
            </div>
          ) : (
            <p className="text-emerald-800">Tepat waktu (tidak terlambat).</p>
          )}
          <Button asChild className="h-11 w-full">
            <Link href="/karyawan">Kembali ke Beranda</Link>
          </Button>
        </CardContent>
      </Card>
    );
  }

  if (clockOutSuccess) {
    return (
      <Card className="border-emerald-200 bg-emerald-50/40 shadow-xs">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg text-emerald-900">
            <CheckCircle2 className="size-5 text-emerald-700" aria-hidden="true" />
            Absen Pulang Tercatat
          </CardTitle>
          <CardDescription>
            {clockOutSuccess.branchName} (
            {formatDateId(clockOutSuccess.workDate)})
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4 text-sm">
          <div className="flex justify-between">
            <span className="text-stone-600">Jam Pulang</span>
            <span className="font-mono font-semibold text-stone-900">
              {formatTimeWib(new Date(clockOutSuccess.clockOutAt))} WIB
            </span>
          </div>
          {clockOutSuccess.overtimeStatus === OVERTIME_STATUS.PENDING ? (
            <Alert>
              <AlertDescription>
                Lembur tercatat {clockOutSuccess.overtimeMinutes} menit. Lembur
                menunggu persetujuan Owner.
              </AlertDescription>
            </Alert>
          ) : (
            <p className="text-stone-600">Tidak ada lembur yang tercatat.</p>
          )}
          <Button asChild className="h-11 w-full">
            <Link href="/karyawan">Kembali ke Beranda</Link>
          </Button>
        </CardContent>
      </Card>
    );
  }

  const estimatedDistance = coords
    ? distanceMeters(
        coords.latitude,
        coords.longitude,
        branch.latitude,
        branch.longitude
      )
    : null;
  const isWithinEstimatedRadius =
    estimatedDistance !== null && estimatedDistance <= branch.radiusMeters;

  return (
    <div className="space-y-4">
      <Card className="border-stone-200 shadow-xs">
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between gap-2">
            <CardTitle className="text-base">
              {mode === "CLOCK_IN" ? "Absen Masuk" : "Absen Pulang"}
            </CardTitle>
            <Badge variant="secondary">Radius {branch.radiusMeters} m</Badge>
          </div>
          <CardDescription>
            {branch.name}
            {shiftLabel ? ` | ${shiftLabel}` : ""}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex items-center justify-between gap-2 rounded-lg border border-stone-200 bg-stone-50 p-3 text-sm">
            <div className="flex min-w-0 items-center gap-2">
              <MapPin
                className="size-4 shrink-0 text-stone-500"
                aria-hidden="true"
              />
              <div className="min-w-0">
                {gpsStatus === "loading" ? (
                  <p className="text-stone-600">Mencari koordinat GPS...</p>
                ) : gpsStatus === "ready" && estimatedDistance !== null ? (
                  <p
                    className={
                      isWithinEstimatedRadius
                        ? "font-medium text-emerald-800"
                        : "font-medium text-rose-700"
                    }
                  >
                    Jarak ke cabang: {Math.round(estimatedDistance)} m (
                    {isWithinEstimatedRadius
                      ? "di dalam radius"
                      : "di luar radius"}
                    )
                  </p>
                ) : (
                  <p className="font-medium text-rose-700">
                    Lokasi belum diperoleh
                  </p>
                )}
              </div>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleRetryLocation}
              disabled={gpsStatus === "loading" || isPending}
              className="h-9 shrink-0"
            >
              <RefreshCw
                className={`size-3.5 ${
                  gpsStatus === "loading" ? "animate-spin" : ""
                }`}
                aria-hidden="true"
              />
              <span className="sr-only">Perbarui Lokasi</span>
            </Button>
          </div>

          {gpsError ? (
            <Alert variant="destructive">
              <AlertCircle className="size-4" aria-hidden="true" />
              <AlertDescription>{gpsError}</AlertDescription>
            </Alert>
          ) : null}

          {cameraError ? (
            <Alert variant="destructive">
              <AlertCircle className="size-4" aria-hidden="true" />
              <AlertDescription>{cameraError}</AlertDescription>
            </Alert>
          ) : null}

          {submitError ? (
            <Alert variant="destructive" role="alert">
              <AlertCircle className="size-4" aria-hidden="true" />
              <AlertDescription>{submitError}</AlertDescription>
            </Alert>
          ) : null}

          <div className="overflow-hidden rounded-xl border border-stone-200 bg-stone-900">
            {previewUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={previewUrl}
                alt="Pratinjau foto absensi"
                className="aspect-[3/4] w-full object-cover"
              />
            ) : (
              <video
                ref={videoRef}
                playsInline
                muted
                autoPlay
                className="aspect-[3/4] w-full scale-x-[-1] object-cover"
              />
            )}
          </div>

          {!previewUrl ? (
            <Button
              type="button"
              variant="secondary"
              disabled={!cameraReady || isPending}
              onClick={handleCapture}
              className="h-12 w-full text-base transition-all duration-150 active:scale-[0.98]"
            >
              <Camera className="mr-2 size-5" aria-hidden="true" />
              Ambil Foto
            </Button>
          ) : (
            <div className="grid grid-cols-2 gap-3">
              <Button
                type="button"
                variant="outline"
                disabled={isPending}
                onClick={handleRetake}
                className="h-12 text-sm transition-all duration-150 active:scale-[0.98]"
              >
                <RotateCcw className="mr-1.5 size-4" aria-hidden="true" />
                Ulangi
              </Button>
              <Button
                type="button"
                disabled={!photoBlob || !coords || isPending}
                onClick={handleSubmit}
                className="h-12 text-sm transition-all duration-150 active:scale-[0.98]"
              >
                {isPending ? (
                  <>
                    <Loader2
                      className="mr-1.5 size-4 animate-spin"
                      aria-hidden="true"
                    />
                    Mengirim...
                  </>
                ) : mode === "CLOCK_IN" ? (
                  "Kirim Absen Masuk"
                ) : (
                  "Kirim Absen Pulang"
                )}
              </Button>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
