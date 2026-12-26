import {createContext, ReactNode, useCallback, useContext, useMemo, useState} from 'react';
import {AssetKind} from '../types/project';

export interface DraggedAssetPayload {
  assetId: string;
  kind: AssetKind;
  fileName: string;
}

interface DragAssetContextValue {
  draggingAsset: DraggedAssetPayload | null;
  startAssetDrag: (payload: DraggedAssetPayload) => void;
  endAssetDrag: () => void;
}

const DragAssetContext = createContext<DragAssetContextValue>({
  draggingAsset: null,
  startAssetDrag: () => {},
  endAssetDrag: () => {},
});

export const TALEBOUND_ASSET_MIME = 'application/x-talebound-asset';

export function DragAssetProvider({children}: {children: ReactNode}) {
  const [draggingAsset, setDraggingAsset] = useState<DraggedAssetPayload | null>(null);

  const startAssetDrag = useCallback((payload: DraggedAssetPayload) => {
    setDraggingAsset(payload);
  }, []);

  const endAssetDrag = useCallback(() => {
    setDraggingAsset(null);
  }, []);

  const contextValue = useMemo(
    () => ({draggingAsset, startAssetDrag, endAssetDrag}),
    [draggingAsset, startAssetDrag, endAssetDrag],
  );

  return (
    <DragAssetContext.Provider value={contextValue}>
      {children}
    </DragAssetContext.Provider>
  );
}

export function useDragAsset(): DragAssetContextValue {
  return useContext(DragAssetContext);
}

export function readDraggedAsset(
  dataTransfer: DataTransfer | null | undefined,
  fallback: DraggedAssetPayload | null,
): DraggedAssetPayload | null {
  if (dataTransfer) {
    const raw = dataTransfer.getData(TALEBOUND_ASSET_MIME);
    if (raw) {
      try {
        const parsed = JSON.parse(raw) as Partial<DraggedAssetPayload>;
        if (
          typeof parsed.assetId === 'string' &&
          (parsed.kind === 'image' || parsed.kind === 'audio') &&
          typeof parsed.fileName === 'string'
        ) {
          return {
            assetId: parsed.assetId,
            kind: parsed.kind,
            fileName: parsed.fileName,
          };
        }
      } catch {
        // Ignore malformed drag payload
      }
    }
  }
  return fallback;
}

export function isDraggingKind(
  dataTransfer: DataTransfer | null | undefined,
  draggingAsset: DraggedAssetPayload | null,
  acceptedKind?: AssetKind,
): boolean {
  if (draggingAsset) {
    return !acceptedKind || draggingAsset.kind === acceptedKind;
  }
  if (!dataTransfer) return false;
  if (Array.from(dataTransfer.types).includes(TALEBOUND_ASSET_MIME)) {
    return true;
  }
  if (Array.from(dataTransfer.types).includes('Files')) {
    return true;
  }
  return false;
}
