"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import { toast } from "sonner";
import { ImagePlus, X, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { imageUploadConstraints } from "@/lib/validations";

/**
 * Multi-image upload with client-side validation and instant preview.
 * Files are uploaded to /api/upload (which stores them in Cloudinary)
 * and the returned secure URLs are kept in the parent form state.
 */
export function ImageUpload({
  value,
  onChange,
}: {
  value: string[];
  onChange: (urls: string[]) => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);

  const handleFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return;

    const list = Array.from(files).slice(0, 8 - value.length);
    for (const file of list) {
      if (!imageUploadConstraints.allowedTypes.includes(file.type as never)) {
        toast.error(`"${file.name}" must be a JPEG, PNG or WebP image`);
        return;
      }
      if (file.size > imageUploadConstraints.maxSizeBytes) {
        toast.error(`"${file.name}" exceeds the 4 MB limit`);
        return;
      }
    }

    setUploading(true);
    try {
      const formData = new FormData();
      list.forEach((f) => formData.append("files", f));
      const res = await fetch("/api/upload", { method: "POST", body: formData });
      const body = await res.json();
      if (!res.ok) {
        toast.error(body.error ?? "Upload failed");
        return;
      }
      onChange([...value, ...(body.urls as string[])]);
    } catch {
      toast.error("Upload failed. Please try again.");
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  };

  return (
    <div>
      <div className="grid grid-cols-3 gap-3 sm:grid-cols-4">
        {value.map((url, i) => (
          <div key={url} className="group relative aspect-square overflow-hidden rounded-md border bg-muted">
            <Image src={url} alt={`Product image ${i + 1}`} fill sizes="160px" className="object-cover" />
            {i === 0 && (
              <span className="absolute left-1 top-1 rounded bg-primary px-1.5 py-0.5 text-[10px] font-bold text-primary-foreground">
                Main
              </span>
            )}
            <button
              type="button"
              onClick={() => onChange(value.filter((u) => u !== url))}
              className="absolute right-1 top-1 rounded-full bg-black/60 p-1 text-white opacity-0 transition-opacity group-hover:opacity-100"
              aria-label="Remove image"
            >
              <X className="h-3 w-3" />
            </button>
          </div>
        ))}
        {value.length < 8 && (
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            disabled={uploading}
            className="flex aspect-square flex-col items-center justify-center gap-1 rounded-md border border-dashed text-muted-foreground hover:border-foreground hover:text-foreground"
          >
            {uploading ? (
              <Loader2 className="h-5 w-5 animate-spin" />
            ) : (
              <>
                <ImagePlus className="h-5 w-5" />
                <span className="text-xs">Upload</span>
              </>
            )}
          </button>
        )}
      </div>
      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        multiple
        hidden
        onChange={(e) => void handleFiles(e.target.files)}
      />
      <p className="mt-2 text-xs text-muted-foreground">
        JPEG, PNG or WebP · max 4 MB each · up to 8 images. First image is the main image.
      </p>
    </div>
  );
}
