// src/components/signer/DraggableSignature.jsx
import { useRef, useState, useCallback } from "react";

const SIGNER_COLORS = [
  { bg: "bg-pink-100",   border: "border-pink-400",   text: "text-pink-700",   hex: "#f9a8d4" },
  { bg: "bg-blue-100",   border: "border-blue-400",   text: "text-blue-700",   hex: "#93c5fd" },
  { bg: "bg-teal-100",   border: "border-teal-400",   text: "text-teal-700",   hex: "#5eead4" },
  { bg: "bg-purple-100", border: "border-purple-400", text: "text-purple-700", hex: "#c4b5fd" },
  { bg: "bg-yellow-100", border: "border-yellow-400", text: "text-yellow-700", hex: "#fde68a" },
  { bg: "bg-orange-100", border: "border-orange-400", text: "text-orange-700", hex: "#fdba74" },
];

export function getSignerColor(index) {
  return SIGNER_COLORS[index % SIGNER_COLORS.length];
}

/**
 * A draggable + resizable signature field placed on the PDF canvas.
 * Props:
 *   field       { id, x, y, width, height, signerIndex, signerName, type }
 *   onMove      (id, x, y) => void
 *   onResize    (id, width, height) => void
 *   onRemove    (id) => void
 *   selected    boolean
 *   onSelect    (id) => void
 */
export default function DraggableSignature({ field, onMove, onResize, onRemove, selected, onSelect }) {
  const ref = useRef(null);
  const dragStart = useRef(null);
  const resizeStart = useRef(null);
  const color = getSignerColor(field.signerIndex);

  // ── Drag ──────────────────────────────────────────────────────────
  const handleMouseDown = useCallback((e) => {
    if (e.target.dataset.resize) return; // let resize handle it
    e.preventDefault();
    e.stopPropagation();
    onSelect(field.id);
    dragStart.current = { mx: e.clientX, my: e.clientY, fx: field.x, fy: field.y };

    const onMove_ = (ev) => {
      const dx = ev.clientX - dragStart.current.mx;
      const dy = ev.clientY - dragStart.current.my;
      onMove(field.id, dragStart.current.fx + dx, dragStart.current.fy + dy);
    };
    const onUp = () => {
      window.removeEventListener("mousemove", onMove_);
      window.removeEventListener("mouseup", onUp);
    };
    window.addEventListener("mousemove", onMove_);
    window.addEventListener("mouseup", onUp);
  }, [field, onMove, onSelect]);

  // ── Resize ────────────────────────────────────────────────────────
  const handleResizeDown = useCallback((e) => {
    e.preventDefault();
    e.stopPropagation();
    resizeStart.current = { mx: e.clientX, my: e.clientY, fw: field.width, fh: field.height };

    const onResize_ = (ev) => {
      const dw = ev.clientX - resizeStart.current.mx;
      const dh = ev.clientY - resizeStart.current.my;
      onResize(field.id,
        Math.max(80, resizeStart.current.fw + dw),
        Math.max(36, resizeStart.current.fh + dh)
      );
    };
    const onUp = () => {
      window.removeEventListener("mousemove", onResize_);
      window.removeEventListener("mouseup", onUp);
    };
    window.addEventListener("mousemove", onResize_);
    window.addEventListener("mouseup", onUp);
  }, [field, onResize]);

  const typeLabel = field.type === "signature" ? "Signature" : field.type === "initials" ? "Initials" : field.type;

  return (
    <div
      ref={ref}
      onMouseDown={handleMouseDown}
      style={{
        position: "absolute",
        left: field.x,
        top: field.y,
        width: field.width,
        height: field.height,
        cursor: "move",
        userSelect: "none",
        zIndex: selected ? 20 : 10,
      }}
      className={`rounded border-2 ${color.border} ${color.bg} flex flex-col justify-between
        ${selected ? "ring-2 ring-offset-1 ring-blue-400 shadow-lg" : "shadow-sm hover:shadow-md"}`}
    >
      {/* Top bar: signer name + type + delete */}
      <div className={`flex items-center justify-between px-1.5 py-0.5 ${color.bg} rounded-t`}>
        <span className={`text-[10px] font-bold truncate ${color.text}`}>
          {field.signerName || `Signer ${field.signerIndex + 1}`}
        </span>
        <button
          onMouseDown={(e) => { e.stopPropagation(); onRemove(field.id); }}
          className="text-gray-400 hover:text-red-500 text-xs leading-none ml-1 flex-shrink-0"
          title="Remove field"
        >✕</button>
      </div>

      {/* Field label */}
      <div className="flex-1 flex flex-col items-center justify-center px-1">
        <div className={`text-[11px] font-semibold ${color.text} text-center leading-tight`}>
          ✏ {typeLabel}
        </div>
        <div className="text-[9px] text-gray-400 text-center mt-0.5">
          SIGN ID (UUID)
        </div>
      </div>

      {/* Resize handle */}
      <div
        data-resize="true"
        onMouseDown={handleResizeDown}
        style={{ position: "absolute", bottom: 0, right: 0, width: 14, height: 14, cursor: "nwse-resize" }}
        className="bg-gray-300 hover:bg-blue-400 rounded-tl"
        title="Resize"
      />
    </div>
  );
}