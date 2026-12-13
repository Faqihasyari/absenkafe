"use client";

import Image from "next/image";
import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

export function PhotoPreviewDialog({
  url,
  title,
  description,
  thumbnailClassName = "h-12 w-12 rounded-md border border-stone-200 object-cover",
}: {
  url: string;
  title: string;
  description?: string;
  thumbnailClassName?: string;
}) {
  const [open, setOpen] = useState(false);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <button
          type="button"
          className="group relative inline-flex overflow-hidden rounded-md transition-transform duration-150 hover:scale-[1.03] active:scale-[0.98]"
          aria-label={`Lihat ${title}`}
        >
          <Image
            src={url}
            alt={title}
            width={96}
            height={96}
            unoptimized
            className={thumbnailClassName}
          />
        </button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          {description ? (
            <DialogDescription>{description}</DialogDescription>
          ) : null}
        </DialogHeader>
        <div className="overflow-hidden rounded-lg border border-stone-200 bg-stone-100">
          <Image
            src={url}
            alt={title}
            width={800}
            height={800}
            unoptimized
            className="max-h-[70dvh] w-full object-contain"
          />
        </div>
      </DialogContent>
    </Dialog>
  );
}
