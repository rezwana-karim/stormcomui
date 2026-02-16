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
import { InspectorOverlay } from '../dashboard/storefront/editor/inspector-overlay';

export function PreviewBridgeLoader() {
  const searchParams = useSearchParams();
  const isPreview = searchParams.get('preview') === 'true';

  if (!isPreview) return null;

  return (
    <>
      <PreviewBridge />
      <InspectorOverlay />
    </>
  );
}
