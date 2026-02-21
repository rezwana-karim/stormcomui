'use client';

/**
 * Preview Bridge Loader
 *
 * Conditionally mounts the PreviewBridge and InspectorOverlay when the page is
 * loaded with ?preview=true (i.e., rendered inside the editor iframe).
 * Uses useSearchParams() to check at runtime.
 */

import { useSearchParams } from 'next/navigation';
import { PreviewBridge } from './preview-bridge';

/**
 * In the storefront zone the InspectorOverlay is omitted — it is a
 * dashboard-only component loaded inside the editor iframe.  When the
 * dashboard editor embeds the storefront preview it communicates via
 * postMessage through PreviewBridge.  The overlay, if needed in the
 * future, should be lazy-loaded from the dashboard zone's bundle.
 */

export function PreviewBridgeLoader() {
  const searchParams = useSearchParams();
  const isPreview = searchParams.get('preview') === 'true';

  if (!isPreview) return null;

  return <PreviewBridge />;
}
