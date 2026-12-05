import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

type VideoLookup = {
  firmId: string;
  videoUrl: string | null;
};

export function usePublicPremiumVideo(
  firmId: string | undefined,
  enabled = true
): string | null {
  const [lookup, setLookup] =
    useState<VideoLookup | null>(null);

  useEffect(() => {
    let active = true;

    setLookup(null);

    if (!enabled || !firmId || !supabase) {
      return;
    }

    const loadVideo = async () => {
      try {
        const { data, error } = await supabase.rpc(
          "epbl_get_public_premium_videos"
        );

        if (!active) return;

        if (error || !Array.isArray(data)) {
          setLookup(null);
          return;
        }

        const row = data.find(
          item => String(item.firm_id) === firmId
        );

        setLookup({
          firmId,
          videoUrl:
            typeof row?.video_url === "string"
              ? row.video_url.trim() || null
              : null,
        });
      } catch {
        if (active) setLookup(null);
      }
    };

    void loadVideo();

    const refresh = () => {
      if (!active) return;
      setLookup(null);
      void loadVideo();
    };

    window.addEventListener("focus", refresh);

    return () => {
      active = false;
      window.removeEventListener("focus", refresh);
    };
  }, [firmId, enabled]);

  return enabled && lookup?.firmId === firmId
    ? lookup?.videoUrl ?? null
    : null;
}
