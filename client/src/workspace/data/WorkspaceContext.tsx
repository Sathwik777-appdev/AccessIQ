import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { createSampleService, type ScanService } from './service';
import { createLiveService } from './live-service';
import type { ScanListItem, SiteScan } from './types';

export type WorkspaceMode = 'live' | 'sample';

interface WorkspaceValue {
  /** 'live' runs the real crawler and keeps scans in the database; 'sample' shows generated demo data. */
  mode: WorkspaceMode;
  setMode: (mode: WorkspaceMode) => void;
  /** Live mode without a session: the UI asks the visitor to sign in. */
  needsSignIn: boolean;
  service: ScanService;
  scans: ScanListItem[];
  /** The scan the workspace is looking at. */
  current: SiteScan | null;
  /** True while the scan list or the current scan is being fetched. */
  loading: boolean;
  /** Set when the scan list couldn't be loaded. */
  error: string | null;
  select: (id: string) => void;
  refresh: () => Promise<void>;
  /** Fetch any scan (e.g. for comparisons). */
  load: (id: string) => Promise<SiteScan | null>;
}

const Ctx = createContext<WorkspaceValue | null>(null);
const SELECTED_KEY = 'accessiq.workspace.selected';
const MODE_KEY = 'accessiq.workspace.mode';

const readMode = (): WorkspaceMode | null => {
  // ?data=sample|live (e.g. the landing page's "Explore the sample workspace" link) wins over the saved choice
  const q = new URLSearchParams(window.location.search).get('data');
  if (q === 'live' || q === 'sample') {
    try {
      localStorage.setItem(MODE_KEY, q);
    } catch {
      // not persisted
    }
    return q;
  }
  try {
    const v = localStorage.getItem(MODE_KEY);
    return v === 'live' || v === 'sample' ? v : null;
  } catch {
    return null;
  }
};

export const WorkspaceProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, loading: authLoading } = useAuth();
  const [mode, setModeState] = useState<WorkspaceMode>(() => readMode() ?? 'live');
  const [unauthorized, setUnauthorized] = useState(false);

  const sample = useMemo(() => createSampleService(), []);
  // a fresh live service per user, so one account's cached scans never show for another
  const userKey = user?.email ?? '';
  const live = useMemo(() => {
    void userKey;
    return createLiveService(() => setUnauthorized(true));
  }, [userKey]);
  const service = mode === 'live' ? live : sample;

  useEffect(() => setUnauthorized(false), [user]);

  const needsSignIn = mode === 'live' && !authLoading && (!user || unauthorized);
  const ready = mode === 'sample' || (!authLoading && !needsSignIn);

  // the list is tagged with the service it came from, so a mode switch never mixes sample ids with live ones
  const [list, setList] = useState<{ owner: ScanService | null; items: ScanListItem[] }>({ owner: null, items: [] });
  const scans = useMemo(() => (list.owner === service ? list.items : []), [list, service]);
  const [error, setError] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(() => sessionStorage.getItem(SELECTED_KEY));
  const [current, setCurrent] = useState<SiteScan | null>(null);
  const [scanLoading, setScanLoading] = useState(false);

  const refresh = useCallback(async () => {
    try {
      const items = await service.listScans();
      setList({ owner: service, items });
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not load scans.');
      setList({ owner: service, items: [] });
    }
  }, [service]);

  useEffect(() => {
    setCurrent(null);
    setError(null);
    if (ready) void refresh();
  }, [ready, refresh]);

  useEffect(() => {
    if (!scans.length) {
      setCurrent(null);
      return;
    }
    const id = selectedId && scans.some((s) => s.id === selectedId) ? selectedId : scans[0].id;
    let alive = true;
    setScanLoading(true);
    service
      .getScan(id)
      .then((scan) => alive && setCurrent(scan))
      .catch(() => alive && setCurrent(null))
      .finally(() => alive && setScanLoading(false));
    return () => {
      alive = false;
    };
  }, [scans, selectedId, service]);

  const select = useCallback((id: string) => {
    sessionStorage.setItem(SELECTED_KEY, id);
    setSelectedId(id);
  }, []);

  const setMode = useCallback((m: WorkspaceMode) => {
    try {
      localStorage.setItem(MODE_KEY, m);
    } catch {
      // the choice just won't persist
    }
    setModeState(m);
  }, []);

  const loading = !ready || list.owner !== service || scanLoading;

  const value = useMemo<WorkspaceValue>(
    () => ({ mode, setMode, needsSignIn, service, scans, current, loading, error, select, refresh, load: (id) => service.getScan(id) }),
    [mode, setMode, needsSignIn, service, scans, current, loading, error, select, refresh],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
};

export function useWorkspace(): WorkspaceValue {
  const v = useContext(Ctx);
  if (!v) throw new Error('useWorkspace must be used inside WorkspaceProvider');
  return v;
}
