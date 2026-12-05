import { supabase, isSupabaseConfigured } from "@/lib/supabase";

const BUCKET_NAME = "firm-logos";
const MAX_FILE_SIZE = 5 * 1024 * 1024;

const LOGO_EXTENSIONS: Readonly<Record<string, string>> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

export const uploadLogo = async (
  file: File,
  userId: string
): Promise<{ url: string | null; error: any }> => {
  if (!isSupabaseConfigured || !supabase) {
    return {
      url: null,
      error: { message: "Supabase is not configured" },
    };
  }

  try {
    if (
      !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(
        userId
      )
    ) {
      return {
        url: null,
        error: { message: "Invalid firm owner identity." },
      };
    }

    if (
      !Object.prototype.hasOwnProperty.call(
        LOGO_EXTENSIONS,
        file.type
      )
    ) {
      return {
        url: null,
        error: {
          message: "Invalid file type. Please upload JPG, PNG, or WebP.",
        },
      };
    }

    if (file.size <= 0) {
      return {
        url: null,
        error: { message: "The selected image is empty." },
      };
    }

    if (file.size > MAX_FILE_SIZE) {
      return {
        url: null,
        error: {
          message: "File too large. Maximum size is 5 MB.",
        },
      };
    }

    const extension = LOGO_EXTENSIONS[file.type];

    const fileName =
      `${userId}-${crypto.randomUUID()}.${extension}`;

    const filePath = `logos/${fileName}`;

    const { error: uploadError } = await supabase.storage
      .from(BUCKET_NAME)
      .upload(filePath, file, {
        cacheControl: "3600",
        upsert: false,
        contentType: file.type,
      });

    if (uploadError) {
      return {
        url: null,
        error: uploadError,
      };
    }

    const { data } = supabase.storage
      .from(BUCKET_NAME)
      .getPublicUrl(filePath);

    return {
      url: data.publicUrl,
      error: null,
    };
  } catch (error) {
    return { url: null, error };
  }
};

// Retain the exported interface for compatibility.
// Physical image deletion is reserved for trusted backend
// maintenance. Profile removal must clear the reference
// without deleting the underlying storage object.
export const deleteLogo = async (
  _logoUrl: string
): Promise<{ error: any }> => ({
  error: {
    message:
      "Physical logo deletion is disabled. Remove the logo from the firm profile and save your changes.",
  },
});
