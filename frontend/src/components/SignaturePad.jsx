import { useEffect, useRef, useState } from 'react';
import { Button } from './Button';
import { cn } from '../utils/cn';
import { t } from '../utils/strings';

export function SignaturePad({ onSave, className = '' }) {
  const canvasRef = useRef(null);
  const drawingRef = useRef(false);
  const [hasInk, setHasInk] = useState(false);
  const [feedback, setFeedback] = useState('');

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) {
      return;
    }
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      return;
    }
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = '#172B46';
    ctx.lineWidth = 2.5;
  }, []);

  const getPoint = (event) => {
    const canvas = canvasRef.current;
    const rect = canvas.getBoundingClientRect();
    return {
      x: (event.clientX - rect.left) * (canvas.width / rect.width),
      y: (event.clientY - rect.top) * (canvas.height / rect.height),
    };
  };

  const handlePointerDown = (event) => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!ctx) {
      return;
    }
    canvas.setPointerCapture(event.pointerId);
    const point = getPoint(event);
    ctx.beginPath();
    ctx.moveTo(point.x, point.y);
    drawingRef.current = true;
    setFeedback('');
  };

  const handlePointerMove = (event) => {
    if (!drawingRef.current) {
      return;
    }
    const ctx = canvasRef.current?.getContext('2d');
    if (!ctx) {
      return;
    }
    const point = getPoint(event);
    ctx.lineTo(point.x, point.y);
    ctx.stroke();
    setHasInk(true);
  };

  const handlePointerUp = () => {
    drawingRef.current = false;
  };

  const handleClear = () => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!ctx) {
      return;
    }
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    setHasInk(false);
    setFeedback('');
  };

  const handleSave = () => {
    if (!hasInk) {
      setFeedback(t('signatureEmpty'));
      return;
    }
    const dataUrl = canvasRef.current?.toDataURL('image/png') ?? '';
    setFeedback(t('signatureSaved'));
    onSave?.(dataUrl);
  };

  return (
    <div className={cn('flex min-w-0 max-w-full flex-col gap-3', className)}>
      <p className="text-[13px] text-[var(--color-muted)]">{t('signatureHint')}</p>
      <div className="min-w-0 w-full overflow-hidden rounded-[var(--radius-input)] border border-[var(--color-border)] bg-[var(--color-white)]">
        <canvas
          ref={canvasRef}
          width={560}
          height={180}
          aria-label="Signature canvas"
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          className="block h-[160px] w-full max-w-full min-w-0 cursor-crosshair touch-none"
        />
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-[13px] font-medium text-[var(--color-muted)]">{feedback}</span>
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" onClick={handleClear}>
            {t('actionClear')}
          </Button>
          <Button variant="primary" icon="download" onClick={handleSave}>
            {t('actionSaveSignature')}
          </Button>
        </div>
      </div>
    </div>
  );
}
