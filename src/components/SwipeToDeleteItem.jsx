import React, { useRef, useState } from 'react';
import { Trash2 } from 'lucide-react';

export default function SwipeToDeleteItem({ children, onDelete, className = '' }) {
  const [offsetX, setOffsetX] = useState(0);
  const [swiping, setSwiping] = useState(false);
  const startRef = useRef({ x: 0, y: 0, locked: null });

  const handleTouchStart = (e) => {
    const touch = e.touches?.[0];
    if (!touch) return;
    startRef.current = { x: touch.clientX, y: touch.clientY, locked: null };
    setSwiping(true);
  };

  const handleTouchMove = (e) => {
    if (!swiping) return;
    const touch = e.touches?.[0];
    if (!touch) return;
    const dx = touch.clientX - startRef.current.x;
    const dy = touch.clientY - startRef.current.y;

    if (startRef.current.locked === null) {
      if (Math.abs(dx) > 8 || Math.abs(dy) > 8) {
        startRef.current.locked = Math.abs(dx) > Math.abs(dy) ? 'x' : 'y';
      }
    }

    if (startRef.current.locked === 'x' && dx < 0) {
      setOffsetX(Math.max(-110, dx));
    }
  };

  const handleTouchEnd = () => {
    setSwiping(false);
    if (offsetX <= -85) {
      setOffsetX(0);
      onDelete?.();
    } else {
      setOffsetX(0);
    }
  };

  return (
    <div className={`relative overflow-hidden rounded-2xl ${className}`}>
      {/* Red Delete Reveal Background */}
      <div className="absolute inset-0 bg-red-500 flex items-center justify-end pr-5 rounded-2xl">
        <div className="flex items-center gap-1.5 text-white text-xs font-bold">
          <Trash2 className="w-4 h-4" />
          <span>Thả để xóa</span>
        </div>
      </div>

      {/* Foreground Content */}
      <div
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        style={{
          transform: `translateX(${offsetX}px)`,
          transition: swiping ? 'none' : 'transform 0.2s ease-out',
        }}
        className="relative z-10"
      >
        {children}
      </div>
    </div>
  );
}
