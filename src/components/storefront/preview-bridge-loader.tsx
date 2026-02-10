'use client';

/**
 * Preview Bridge Loader
 *
 * Conditionally mounts the PreviewBridge when the page is
 * loaded with ?preview=true (i.e., rendered inside the editor iframe).
 * Uses useSearchParams() to check at runtime.
 */

import { useSearchParams } from 'next/navigation';
import { PreviewBridge } from './preview-bridge';

export function PreviewBridgeLoader() {
  const searchParams = useSearchParams();
  const isPreview = searchParams.get('preview') === 'true';

  if (!isPreview) return null;

  return <PreviewBridge />;
}
