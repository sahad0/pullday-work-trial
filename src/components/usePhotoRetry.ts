import { onlineManager } from '@tanstack/react-query';
import { useEffect, useState } from 'react';

// Remembers that a photo failed, and tries it again when the internet comes back.
export function usePhotoRetry(url?: string | null) {
  // Keeps the url and not just "failed", so a recycled list row starts fresh with its next card.
  const [failedUrl, setFailedUrl] = useState<string | null>(null);

  // Only a photo that failed listens.
  useEffect(() => {
    if (!failedUrl) return;
    return onlineManager.subscribe((online) => {
      if (online) setFailedUrl(null);
    });
  }, [failedUrl]);

  return {
    showPhoto: Boolean(url) && url !== failedUrl,
    onError: () => setFailedUrl(url ?? null),
  };
}
