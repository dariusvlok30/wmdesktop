import { useRef, useEffect, useState } from "react";
import { Trash2 } from "lucide-react";

interface Props {
  value: string | null;
  onChange: (dataUrl: string | null) => void;
}

export default function SignaturePad({ value, onChange }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const drawing = useRef(false);
  const [hasContent, setHasContent] = useState(false);

  useEffect(() => {
    if (value && canvasRef.current) {
      const img = new Image();
      img.onload = () => {
        const ctx = canvasRef.current!.getContext("2d")!;
        ctx.clearRect(0, 0, canvasRef.current!.width, canvasRef.current!.height);
        ctx.drawImage(img, 0, 0);
        setHasContent(true);
      };
      img.src = value;
    }
  }, []);

  function getPos(e: React.MouseEvent | MouseEvent) {
    const rect = canvasRef.current!.getBoundingClientRect();
    return { x: e.clientX - rect.left, y: e.clientY - rect.top };
  }

  function onDown(e: React.MouseEvent) {
    drawing.current = true;
    const ctx = canvasRef.current!.getContext("2d")!;
    ctx.beginPath();
    const pos = getPos(e);
    ctx.moveTo(pos.x, pos.y);
  }

  function onMove(e: React.MouseEvent) {
    if (!drawing.current) return;
    const ctx = canvasRef.current!.getContext("2d")!;
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 2;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    const pos = getPos(e);
    ctx.lineTo(pos.x, pos.y);
    ctx.stroke();
  }

  function onUp() {
    if (!drawing.current) return;
    drawing.current = false;
    const canvas = canvasRef.current!;
    const dataUrl = canvas.toDataURL("image/png");
    setHasContent(true);
    onChange(dataUrl);
  }

  function clear() {
    const canvas = canvasRef.current!;
    canvas.getContext("2d")!.clearRect(0, 0, canvas.width, canvas.height);
    setHasContent(false);
    onChange(null);
  }

  return (
    <div className="space-y-2">
      <div className="relative bg-[#0a0a0a] border border-[#2a2a2a] rounded-lg overflow-hidden">
        <canvas
          ref={canvasRef}
          width={500}
          height={120}
          className="w-full cursor-crosshair touch-none"
          onMouseDown={onDown}
          onMouseMove={onMove}
          onMouseUp={onUp}
          onMouseLeave={onUp}
        />
        {!hasContent && (
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
            <p className="text-[12px] text-[#333]">Sign here</p>
          </div>
        )}
      </div>
      <div className="flex items-center justify-between">
        <p className="text-[11px] text-[#444]">Draw signature with mouse or stylus</p>
        {hasContent && (
          <button onClick={clear} className="flex items-center gap-1 text-[11px] text-[#555] hover:text-red-400 transition-colors">
            <Trash2 className="w-3 h-3" /> Clear
          </button>
        )}
      </div>
    </div>
  );
}
