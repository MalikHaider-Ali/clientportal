"use client";

import { useCallback, useEffect, useImperativeHandle, useRef, type PointerEvent, type Ref } from "react";

type Point = { x: number; y: number };

export type SignaturePadHandle = {
  clear: () => void;
  /** The drawing as a PNG data URL, or null if nothing has been drawn. */
  toDataUrl: () => string | null;
};

type SignaturePadProps = {
  ref?: Ref<SignaturePadHandle>;
  /** Called when the pad goes from empty to signed, or back. */
  onInkChange: (hasInk: boolean) => void;
  invalid?: boolean;
};

/**
 * A canvas the client signs on with a finger, pen or mouse. Strokes are kept
 * as points in 0–1 coordinates, so the drawing survives a resize or a phone
 * being turned, and can be re-drawn at any resolution for the signed PDF.
 */
export function SignaturePad({ ref, onInkChange, invalid = false }: SignaturePadProps) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const strokes = useRef<Point[][]>([]);
  const drawing = useRef(false);

  const redraw = useCallback(() => {
    const element = canvas.current;
    const context = element?.getContext("2d");
    if (!element || !context) return;

    const { width, height } = element.getBoundingClientRect();
    const ratio = window.devicePixelRatio || 1;
    if (element.width !== Math.round(width * ratio) || element.height !== Math.round(height * ratio)) {
      element.width = Math.round(width * ratio);
      element.height = Math.round(height * ratio);
    }

    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    context.clearRect(0, 0, width, height);
    // Ink color comes from the design tokens.
    context.strokeStyle = getComputedStyle(element).getPropertyValue("--ink-primary").trim();
    context.fillStyle = context.strokeStyle;
    context.lineWidth = 2.2;
    context.lineCap = "round";
    context.lineJoin = "round";

    for (const stroke of strokes.current) {
      if (stroke.length === 1) {
        context.beginPath();
        context.arc(stroke[0].x * width, stroke[0].y * height, 1.2, 0, Math.PI * 2);
        context.fill();
        continue;
      }
      context.beginPath();
      context.moveTo(stroke[0].x * width, stroke[0].y * height);
      for (let index = 1; index < stroke.length - 1; index += 1) {
        // Curve through the midpoints so fast strokes come out smooth, not angular.
        const current = stroke[index];
        const next = stroke[index + 1];
        context.quadraticCurveTo(
          current.x * width,
          current.y * height,
          ((current.x + next.x) / 2) * width,
          ((current.y + next.y) / 2) * height,
        );
      }
      const last = stroke[stroke.length - 1];
      context.lineTo(last.x * width, last.y * height);
      context.stroke();
    }
  }, []);

  useEffect(() => {
    redraw();
    const element = canvas.current;
    if (!element) return;
    const observer = new ResizeObserver(redraw);
    observer.observe(element);
    return () => observer.disconnect();
  }, [redraw]);

  useImperativeHandle(ref, () => ({
    clear() {
      strokes.current = [];
      redraw();
      onInkChange(false);
    },
    toDataUrl() {
      return strokes.current.length > 0 ? (canvas.current?.toDataURL("image/png") ?? null) : null;
    },
  }));

  function pointFrom(event: PointerEvent<HTMLCanvasElement>): Point {
    const box = event.currentTarget.getBoundingClientRect();
    return {
      x: Math.min(1, Math.max(0, (event.clientX - box.left) / box.width)),
      y: Math.min(1, Math.max(0, (event.clientY - box.top) / box.height)),
    };
  }

  function onPointerDown(event: PointerEvent<HTMLCanvasElement>) {
    if (event.button !== 0 && event.pointerType === "mouse") return;
    event.currentTarget.setPointerCapture(event.pointerId);
    drawing.current = true;
    if (strokes.current.length === 0) onInkChange(true);
    strokes.current.push([pointFrom(event)]);
    redraw();
  }

  function onPointerMove(event: PointerEvent<HTMLCanvasElement>) {
    if (!drawing.current) return;
    strokes.current[strokes.current.length - 1]?.push(pointFrom(event));
    redraw();
  }

  function onPointerUp() {
    drawing.current = false;
  }

  return (
    <div
      className={
        "relative h-40 overflow-hidden rounded-md border bg-surface " +
        (invalid ? "border-rejected" : "border-strong")
      }
    >
      {/* The line to sign on. Drawn in the page, so it is not part of the saved signature. */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-6 bottom-9 border-b border-strong" />
      <p aria-hidden="true" className="pointer-events-none absolute inset-x-6 bottom-2.5 text-xs text-ink-muted">
        Sign above the line
      </p>
      <canvas
        ref={canvas}
        role="img"
        aria-label="Signature drawing area. Draw your signature with your finger, a pen or the mouse."
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        // Stops the page scrolling while a finger is drawing.
        className="absolute inset-0 size-full cursor-crosshair touch-none"
      />
    </div>
  );
}
