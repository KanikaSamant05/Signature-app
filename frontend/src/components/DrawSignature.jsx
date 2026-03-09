// src/components/DrawSignature.jsx
import { useRef, useState, useEffect } from "react";

function DrawSignature({ setDrawnSignature, color, placeholder = "Draw your signature here" }) {
  const canvasRef = useRef(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [hasContent, setHasContent] = useState(false);

  const getPos = (e, canvas) => {
    const rect = canvas.getBoundingClientRect();
    if (e.touches) {
      return {
        x: e.touches[0].clientX - rect.left,
        y: e.touches[0].clientY - rect.top,
      };
    }
    return { x: e.clientX - rect.left, y: e.clientY - rect.top };
  };

  const startDraw = (e) => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");
    const pos = getPos(e, canvas);
    ctx.beginPath();
    ctx.moveTo(pos.x, pos.y);
    ctx.strokeStyle = color;
    ctx.lineWidth = 2.5;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    setIsDrawing(true);
    setHasContent(true);
  };

  const draw = (e) => {
    if (!isDrawing) return;
    e.preventDefault();
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");
    const pos = getPos(e, canvas);
    ctx.lineTo(pos.x, pos.y);
    ctx.stroke();
  };

  const stopDraw = () => {
    if (!isDrawing) return;
    setIsDrawing(false);
    const canvas = canvasRef.current;
    setDrawnSignature(canvas.toDataURL());
  };

  const clearCanvas = () => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    setDrawnSignature(null);
    setHasContent(false);
  };

  // Update stroke color if changed
  useEffect(() => {}, [color]);

  return (
    <div className="flex flex-col gap-2 flex-1">
      <div className="relative flex-1 border border-dashed border-gray-300 rounded-xl overflow-hidden bg-gray-50" style={{ minHeight: "160px" }}>
        {!hasContent && (
          <span className="absolute inset-0 flex items-center justify-center text-gray-400 text-sm pointer-events-none select-none">
            {placeholder}
          </span>
        )}
        <canvas
          ref={canvasRef}
          width={500}
          height={160}
          className="w-full h-full cursor-crosshair"
          onMouseDown={startDraw}
          onMouseMove={draw}
          onMouseUp={stopDraw}
          onMouseLeave={stopDraw}
          onTouchStart={startDraw}
          onTouchMove={draw}
          onTouchEnd={stopDraw}
        />
      </div>
      {hasContent && (
        <button
          onClick={clearCanvas}
          className="self-start text-xs text-gray-400 hover:text-red-500 underline transition-colors"
        >
          Clear
        </button>
      )}
    </div>
  );
}

export default DrawSignature;