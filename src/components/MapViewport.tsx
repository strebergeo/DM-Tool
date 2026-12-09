import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';

/**
 * Gemeinsame „feste Bühne“ für Map-Creator und Battlemap (Spielmodus).
 *
 * - Die Bühne hat eine feste Größe (füllt den freien Platz im Fenster), es gibt keine Scrollbalken.
 * - Die Karte wird per CSS-Transform verschoben (flüssig, ohne Scroll-Grenzen).
 * - Mausrad zoomt auf die Mausposition, Verschieben per mittlerer Maustaste / Leertaste / Werkzeug.
 * - „Einpassen“ wählt die größte Kachelgröße, bei der die ganze Karte sichtbar ist, und zentriert sie.
 * - `cellPx` bleibt die echte Pixelgröße einer Kachel (keine Skalierung), damit alle bestehenden
 *   Maus-/Koordinatenberechnungen unverändert funktionieren.
 */

export const MIN_CELL_PX = 8;
export const MAX_CELL_PX = 128;
const FIT_PADDING = 12;
const KEEP_VISIBLE_PX = 96;
const WHEEL_ZOOM_STEP = 1.12;

interface Camera {
  cellPx: number;
  ox: number;
  oy: number;
}

interface UseMapCameraOptions {
  cols: number;
  rows: number;
  /** Ändert sich der Wert (z. B. Karten-ID), wird die Karte neu eingepasst. */
  resetKey: string;
  /** Platz in px, der unter der Bühne frei bleiben soll. */
  reserveBottom?: number;
  /**
   * Große Karten (z. B. 120×120): Würde „Einpassen“ die Kacheln kleiner als `minCellPx` machen,
   * startet die Ansicht stattdessen oben links mit `startCellPx` großen Kacheln.
   * Der „Einpassen“-Knopf zeigt weiterhin die ganze Karte.
   */
  comfortableStart?: { minCellPx: number; startCellPx: number };
  /**
   * Obere und linke Kartenkante bleiben fest an der Bühnenkante (Orientierung beim Bauen):
   * Die Karte lässt sich nur so weit verschieben, wie sie reicht – nie ins Leere über/links von Feld 0,0.
   */
  pinTopLeft?: boolean;
  /**
   * Nur mit `pinTopLeft`: Die Karte lässt sich auch nach links/oben über den rechten/unteren Rand
   * hinaus verschieben (mindestens ~96 px bleiben sichtbar), egal wie groß sie ist. Nur die linke und
   * obere Kante bleiben fest. So bleiben auch kleine Karten frei beweglich (Spielmodus).
   */
  pinFreeEnd?: boolean;
  /**
   * Startpunkt (Feld), auf den die Ansicht zentriert wird – im Spielmodus der im Map-Creator
   * gesetzte Spieler-Startpunkt. Ohne Angabe wird die ganze Karte zentriert.
   * Die Kachelgröße ist dabei mindestens `focusCellPx`, damit der Startpunkt wirklich
   * in der Mitte liegt und nicht nur die ganze Karte eingepasst wird.
   * Zusammen mit `pinTopLeft` bleibt die Kante fest: Liegt der Startpunkt nahe am linken/oberen Rand,
   * sitzt er links/oberhalb der Mitte, statt leeren Raum neben der Karte zu zeigen.
   */
  focusCell?: { x: number; y: number } | null;
  focusCellPx?: number;
}

export interface MapCamera {
  cellPx: number;
  offset: { x: number; y: number };
  isPanning: boolean;
  isReady: boolean;
  stageHeight: number;
  outerRef: React.RefObject<HTMLDivElement | null>;
  /** Ganze Karte sichtbar machen und zentrieren. */
  fit: () => void;
  /** Ansicht wieder auf den Startpunkt zentrieren (ohne Startpunkt: wie `fit`). */
  focus: () => void;
  /** Zoomen um einen Faktor, optional um einen Punkt (in Bühnen-Pixeln). */
  zoomBy: (factor: number, anchor?: { x: number; y: number }) => void;
  /** Kachelgröße direkt setzen (zoomt um die Bühnenmitte). */
  setCellPx: (next: number) => void;
  /** Ansicht um Pixel verschieben (positive Werte bewegen die Karte nach rechts/unten). */
  panBy: (dx: number, dy: number) => void;
  /** Ziehen starten (Mausposition in Client-Koordinaten). */
  beginPan: (clientX: number, clientY: number) => void;
  /** Größe (Spalten/Zeilen), die bei der gegebenen Kachelgröße die Bühne genau füllt. */
  screenGridSize: (targetCellPx?: number) => { cols: number; rows: number } | null;
}

const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));

export function useMapCamera({
  cols,
  rows,
  resetKey,
  reserveBottom = 16,
  comfortableStart,
  pinTopLeft = false,
  pinFreeEnd = false,
  focusCell = null,
  focusCellPx = 48,
}: UseMapCameraOptions): MapCamera {
  const outerRef = useRef<HTMLDivElement | null>(null);
  const [camera, setCamera] = useState<Camera>({ cellPx: 40, ox: 0, oy: 0 });
  const [viewport, setViewport] = useState<{ w: number; h: number } | null>(null);
  const [stageHeight, setStageHeight] = useState<number>(520);
  const [isPanning, setIsPanning] = useState(false);

  const cameraRef = useRef(camera);
  cameraRef.current = camera;
  const viewportRef = useRef(viewport);
  viewportRef.current = viewport;
  const gridRef = useRef({ cols, rows });
  gridRef.current = { cols, rows };
  const adjustedRef = useRef(false);
  const lastKeyRef = useRef('');
  const lastViewportRef = useRef<{ w: number; h: number } | null>(null);
  const panCleanupRef = useRef<(() => void) | null>(null);

  const pinRef = useRef(pinTopLeft);
  pinRef.current = pinTopLeft;
  const pinFreeRef = useRef(pinFreeEnd);
  pinFreeRef.current = pinFreeEnd;
  const focusRef = useRef(focusCell);
  focusRef.current = focusCell;
  const focusPxRef = useRef(focusCellPx);
  focusPxRef.current = focusCellPx;

  const clampOffset = useCallback(
    (ox: number, oy: number, cellPx: number, vw: number, vh: number) => {
      const mapW = gridRef.current.cols * cellPx;
      const mapH = gridRef.current.rows * cellPx;
      if (pinRef.current) {
        // Kante 0,0 bleibt oben links; verschiebbar nur bis zum rechten/unteren Kartenrand
        // (mit `pinFreeEnd`: bis nur noch ein Streifen der Karte sichtbar bleibt)
        const keepX = Math.min(KEEP_VISIBLE_PX, mapW, vw);
        const keepY = Math.min(KEEP_VISIBLE_PX, mapH, vh);
        const minX = pinFreeRef.current
          ? Math.min(FIT_PADDING, keepX - mapW)
          : Math.min(FIT_PADDING, vw - FIT_PADDING - mapW);
        const minY = pinFreeRef.current
          ? Math.min(FIT_PADDING, keepY - mapH)
          : Math.min(FIT_PADDING, vh - FIT_PADDING - mapH);
        return {
          ox: Math.round(clamp(ox, minX, FIT_PADDING)),
          oy: Math.round(clamp(oy, minY, FIT_PADDING)),
        };
      }
      const keepX = Math.min(KEEP_VISIBLE_PX, mapW, vw);
      const keepY = Math.min(KEEP_VISIBLE_PX, mapH, vh);
      return {
        ox: Math.round(clamp(ox, keepX - mapW, vw - keepX)),
        oy: Math.round(clamp(oy, keepY - mapH, vh - keepY)),
      };
    },
    []
  );

  const computeFit = useCallback((vw: number, vh: number): Camera => {
    const { cols: c, rows: r } = gridRef.current;
    const fitX = (vw - FIT_PADDING * 2) / Math.max(1, c);
    const fitY = (vh - FIT_PADDING * 2) / Math.max(1, r);
    const cellPx = clamp(Math.floor(Math.min(fitX, fitY)), MIN_CELL_PX, MAX_CELL_PX);
    if (pinRef.current) return { cellPx, ox: FIT_PADDING, oy: FIT_PADDING };
    return {
      cellPx,
      ox: Math.round((vw - c * cellPx) / 2),
      oy: Math.round((vh - r * cellPx) / 2),
    };
  }, []);

  const comfortableRef = useRef(comfortableStart);
  comfortableRef.current = comfortableStart;

  // Ansicht auf den Startpunkt zentrieren (Feldmitte = Bühnenmitte); null ohne Startpunkt
  const computeFocus = useCallback(
    (vw: number, vh: number): Camera | null => {
      const f = focusRef.current;
      const { cols: c, rows: r } = gridRef.current;
      if (!f || f.x < 0 || f.y < 0 || f.x >= c || f.y >= r) return null;
      const whole = computeFit(vw, vh);
      const cellPx = clamp(Math.max(whole.cellPx, focusPxRef.current), MIN_CELL_PX, MAX_CELL_PX);
      return {
        cellPx,
        ...clampOffset(vw / 2 - (f.x + 0.5) * cellPx, vh / 2 - (f.y + 0.5) * cellPx, cellPx, vw, vh),
      };
    },
    [computeFit, clampOffset]
  );

  // Startansicht beim Laden: Startpunkt zentriert – sonst ganze Karte (bei sehr großen Karten
  // bequeme Kachelgröße oben links)
  const computeStart = useCallback(
    (vw: number, vh: number): Camera => {
      const focused = computeFocus(vw, vh);
      if (focused) return focused;
      const whole = computeFit(vw, vh);
      const comfy = comfortableRef.current;
      if (comfy && whole.cellPx < comfy.minCellPx) {
        return { cellPx: comfy.startCellPx, ox: FIT_PADDING, oy: FIT_PADDING };
      }
      return whole;
    },
    [computeFit, computeFocus]
  );

  // Höhe der Bühne: freier Platz bis zum unteren Fensterrand (mindestens ~55 % der Fensterhöhe)
  useEffect(() => {
    let raf = 0;
    const compute = () => {
      raf = 0;
      const el = outerRef.current;
      if (!el) return;
      const top = el.getBoundingClientRect().top + window.scrollY;
      const avail = window.innerHeight - top - reserveBottom;
      const minH = Math.max(420, Math.round(window.innerHeight * 0.55));
      const next = Math.round(Math.min(window.innerHeight - 24, Math.max(minH, avail)));
      setStageHeight((prev) => (prev === next ? prev : next));
    };
    const schedule = () => {
      if (!raf) raf = requestAnimationFrame(compute);
    };
    schedule();
    window.addEventListener('resize', schedule);
    const ro = new ResizeObserver(schedule);
    ro.observe(document.body);
    return () => {
      window.removeEventListener('resize', schedule);
      ro.disconnect();
      if (raf) cancelAnimationFrame(raf);
    };
  }, [reserveBottom]);

  // Bühnengröße messen
  useLayoutEffect(() => {
    const el = outerRef.current;
    if (!el) return;
    const measure = () => {
      const w = el.clientWidth;
      const h = el.clientHeight;
      if (w <= 0 || h <= 0) return;
      setViewport((prev) => (prev && prev.w === w && prev.h === h ? prev : { w, h }));
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Einpassen bei neuer Karte / neuer Rastergröße; bei Größenänderung der Bühne anpassen
  useLayoutEffect(() => {
    if (!viewport) return;
    const key = `${resetKey}|${cols}|${rows}|${focusCell ? `${focusCell.x},${focusCell.y}` : '-'}`;
    const keyChanged = key !== lastKeyRef.current;
    const sizeChanged =
      !lastViewportRef.current ||
      lastViewportRef.current.w !== viewport.w ||
      lastViewportRef.current.h !== viewport.h;
    lastKeyRef.current = key;
    lastViewportRef.current = viewport;

    if (keyChanged) {
      adjustedRef.current = false;
      setCamera(computeStart(viewport.w, viewport.h));
      return;
    }
    if (sizeChanged) {
      if (!adjustedRef.current) {
        setCamera(computeStart(viewport.w, viewport.h));
      } else {
        setCamera((prev) => ({
          ...prev,
          ...clampOffset(prev.ox, prev.oy, prev.cellPx, viewport.w, viewport.h),
        }));
      }
    }
  }, [viewport, resetKey, cols, rows, focusCell?.x, focusCell?.y, computeStart, clampOffset]);

  const fit = useCallback(() => {
    const v = viewportRef.current;
    if (!v) return;
    adjustedRef.current = false;
    setCamera(computeFit(v.w, v.h));
  }, [computeFit]);

  const focus = useCallback(() => {
    const v = viewportRef.current;
    if (!v) return;
    const next = computeFocus(v.w, v.h);
    adjustedRef.current = false;
    setCamera(next ?? computeFit(v.w, v.h));
  }, [computeFocus, computeFit]);

  const zoomBy = useCallback(
    (factor: number, anchor?: { x: number; y: number }) => {
      const v = viewportRef.current;
      if (!v) return;
      adjustedRef.current = true;
      setCamera((prev) => {
        let next = Math.round(prev.cellPx * factor);
        if (next === prev.cellPx) next = prev.cellPx + (factor > 1 ? 1 : -1);
        next = clamp(next, MIN_CELL_PX, MAX_CELL_PX);
        if (next === prev.cellPx) return prev;
        const a = anchor ?? { x: v.w / 2, y: v.h / 2 };
        const wx = (a.x - prev.ox) / prev.cellPx;
        const wy = (a.y - prev.oy) / prev.cellPx;
        const pos = clampOffset(a.x - wx * next, a.y - wy * next, next, v.w, v.h);
        return { cellPx: next, ...pos };
      });
    },
    [clampOffset]
  );

  const setCellPx = useCallback(
    (next: number) => {
      const current = cameraRef.current.cellPx;
      if (next === current) return;
      zoomBy(next / current);
    },
    [zoomBy]
  );

  const panBy = useCallback(
    (dx: number, dy: number) => {
      const v = viewportRef.current;
      if (!v) return;
      adjustedRef.current = true;
      setCamera((prev) => ({
        ...prev,
        ...clampOffset(prev.ox + dx, prev.oy + dy, prev.cellPx, v.w, v.h),
      }));
    },
    [clampOffset]
  );

  const beginPan = useCallback(
    (clientX: number, clientY: number) => {
      const v = viewportRef.current;
      if (!v) return;
      panCleanupRef.current?.();
      adjustedRef.current = true;
      const start = {
        x: clientX,
        y: clientY,
        ox: cameraRef.current.ox,
        oy: cameraRef.current.oy,
      };
      let latest = { x: clientX, y: clientY };
      let raf = 0;
      setIsPanning(true);

      const apply = () => {
        raf = 0;
        const vp = viewportRef.current;
        if (!vp) return;
        setCamera((prev) => ({
          ...prev,
          ...clampOffset(
            start.ox + (latest.x - start.x),
            start.oy + (latest.y - start.y),
            prev.cellPx,
            vp.w,
            vp.h
          ),
        }));
      };
      const onMove = (e: MouseEvent) => {
        latest = { x: e.clientX, y: e.clientY };
        if (!raf) raf = requestAnimationFrame(apply);
      };
      const cleanup = () => {
        window.removeEventListener('mousemove', onMove);
        window.removeEventListener('mouseup', onUp);
        if (raf) cancelAnimationFrame(raf);
        panCleanupRef.current = null;
      };
      const onUp = () => {
        if (raf) {
          cancelAnimationFrame(raf);
          apply();
        }
        cleanup();
        setIsPanning(false);
      };
      window.addEventListener('mousemove', onMove);
      window.addEventListener('mouseup', onUp);
      panCleanupRef.current = cleanup;
    },
    [clampOffset]
  );

  useEffect(() => () => panCleanupRef.current?.(), []);

  // Mausrad: auf Mausposition zoomen (nicht-passiver Listener, damit die Seite nicht scrollt)
  useEffect(() => {
    const el = outerRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const rect = el.getBoundingClientRect();
      zoomBy(e.deltaY < 0 ? WHEEL_ZOOM_STEP : 1 / WHEEL_ZOOM_STEP, {
        x: e.clientX - rect.left,
        y: e.clientY - rect.top,
      });
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, [zoomBy]);

  const screenGridSize = useCallback((targetCellPx = 48) => {
    const v = viewportRef.current;
    if (!v) return null;
    return {
      cols: Math.max(4, Math.floor((v.w - FIT_PADDING * 2) / targetCellPx)),
      rows: Math.max(4, Math.floor((v.h - FIT_PADDING * 2) / targetCellPx)),
    };
  }, []);

  return {
    cellPx: camera.cellPx,
    offset: { x: camera.ox, y: camera.oy },
    isPanning,
    isReady: viewport !== null,
    stageHeight,
    outerRef,
    fit,
    focus,
    zoomBy,
    setCellPx,
    panBy,
    beginPan,
    screenGridSize,
  };
}

interface MapViewportProps {
  camera: MapCamera;
  className?: string;
  onMouseDown?: React.MouseEventHandler<HTMLDivElement>;
  onMouseMove?: React.MouseEventHandler<HTMLDivElement>;
  onMouseUp?: React.MouseEventHandler<HTMLDivElement>;
  onContextMenu?: React.MouseEventHandler<HTMLDivElement>;
  /** Elemente, die fest auf der Bühne sitzen (werden nicht mit der Karte verschoben). */
  overlay?: React.ReactNode;
  children: React.ReactNode;
}

export const MapViewport: React.FC<MapViewportProps> = ({
  camera,
  className = '',
  onMouseDown,
  onMouseMove,
  onMouseUp,
  onContextMenu,
  overlay,
  children,
}) => (
  <div
    ref={camera.outerRef}
    onMouseDown={onMouseDown}
    onMouseMove={onMouseMove}
    onMouseUp={onMouseUp}
    onContextMenu={onContextMenu}
    className={`relative w-full overflow-hidden rounded-lg border border-slate-800 bg-[#080B10] ${className}`}
    style={{ height: camera.stageHeight }}
  >
    <div
      style={{
        position: 'absolute',
        left: 0,
        top: 0,
        transform: `translate3d(${camera.offset.x}px, ${camera.offset.y}px, 0)`,
        willChange: 'transform',
        visibility: camera.isReady ? 'visible' : 'hidden',
      }}
    >
      {children}
    </div>
    {overlay}
  </div>
);
