import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth-helpers";
import { isCloudinaryConfigured, uploadImageBuffer } from "@/lib/cloudinary";
import { imageUploadConstraints } from "@/lib/validations";

export const runtime = "nodejs";

/**
 * Admin-only image upload endpoint.
 * Accepts multipart/form-data with one or more `files` entries,
 * validates type/size, uploads to Cloudinary and returns secure URLs.
 */
export async function POST(req: Request) {
  const admin = await requireAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (!isCloudinaryConfigured()) {
    return NextResponse.json(
      { error: "Image storage is not configured. Set the Cloudinary environment variables." },
      { status: 503 }
    );
  }

  let formData: FormData;
  try {
    formData = await req.formData();
  } catch {
    return NextResponse.json({ error: "Invalid form data" }, { status: 400 });
  }

  const files = formData.getAll("files").filter((f): f is File => f instanceof File);
  if (files.length === 0) {
    return NextResponse.json({ error: "No files provided" }, { status: 400 });
  }
  if (files.length > 8) {
    return NextResponse.json({ error: "A maximum of 8 images is allowed" }, { status: 400 });
  }

  for (const file of files) {
    if (!imageUploadConstraints.allowedTypes.includes(file.type as never)) {
      return NextResponse.json(
        { error: `"${file.name}" is not a supported image type (JPEG, PNG or WebP)` },
        { status: 400 }
      );
    }
    if (file.size > imageUploadConstraints.maxSizeBytes) {
      return NextResponse.json(
        { error: `"${file.name}" exceeds the 4 MB size limit` },
        { status: 400 }
      );
    }
  }

  try {
    const urls: string[] = [];
    for (const file of files) {
      const buffer = Buffer.from(await file.arrayBuffer());
      urls.push(await uploadImageBuffer(buffer));
    }
    return NextResponse.json({ urls });
  } catch (error) {
    console.error("[upload] Cloudinary upload failed:", error);
    return NextResponse.json(
      { error: "Image upload failed. Please try again." },
      { status: 502 }
    );
  }
}
