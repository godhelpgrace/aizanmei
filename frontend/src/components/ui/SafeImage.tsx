"use client";

import Image, { ImageProps } from "next/image";
import { useState } from "react";

type SafeImageProps = ImageProps & {
  fallback?: string;
};

const DEFAULT_FALLBACKS: Record<string, string> = {
  album:    "/defaults/album-cover.svg",
  artist:   "/defaults/artist-avatar.svg",
  playlist: "/defaults/playlist-cover.svg",
};

export function SafeImage({ fallback, onError, ...props }: SafeImageProps) {
  const [errored, setErrored] = useState(false);

  const src = errored
    ? fallback || DEFAULT_FALLBACKS.album
    : (props.src as string);

  return (
    <Image
      {...props}
      src={src || fallback || DEFAULT_FALLBACKS.album}
      onError={(event) => {
        setErrored(true);
        onError?.(event);
      }}
      alt={props.alt || "图片"}
    />
  );
}
