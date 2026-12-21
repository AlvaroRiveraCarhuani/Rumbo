import { useCallback, useEffect, useState } from 'react';

export interface NodePosition {
  readonly x: number;
  readonly y: number;
}

export type NodePositionMap = Readonly<Record<string, NodePosition>>;

function loadPositions(storageKey: string): NodePositionMap {
  try {
    const raw = window.localStorage.getItem(storageKey);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== 'object') return {};
    return parsed as NodePositionMap;
  } catch {
    return {};
  }
}

function persistPositions(storageKey: string, next: NodePositionMap): void {
  try {
    if (Object.keys(next).length === 0) {
      window.localStorage.removeItem(storageKey);
    } else {
      window.localStorage.setItem(storageKey, JSON.stringify(next));
    }
  } catch {
    // Ignore storage quota / private mode errors
  }
}

export function useNodePositions(storageKey: string) {
  const [positions, setPositions] = useState<NodePositionMap>(() => loadPositions(storageKey));

  useEffect(() => {
    setPositions(loadPositions(storageKey));
  }, [storageKey]);

  const setPosition = useCallback(
    (id: string, pos: NodePosition) => {
      const rounded: NodePosition = {
        x: Math.round(pos.x),
        y: Math.round(pos.y),
      };
      setPositions((prev) => {
        const next = { ...prev, [id]: rounded };
        persistPositions(storageKey, next);
        return next;
      });
    },
    [storageKey],
  );

  const clearPositions = useCallback(() => {
    setPositions({});
    persistPositions(storageKey, {});
  }, [storageKey]);

  return {
    positions,
    hasCustomPositions: Object.keys(positions).length > 0,
    setPosition,
    clearPositions,
  };
}
