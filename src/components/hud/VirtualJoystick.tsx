"use client";

import React, { useRef, useState } from "react";

interface VirtualJoystickProps {
  onMoveVector: (x: number, y: number) => void;
}

const MAX_RADIUS = 38;

export function VirtualJoystick({ onMoveVector }: VirtualJoystickProps) {
  const baseRef = useRef<HTMLDivElement | null>(null);
  const [knobOffset, setKnobOffset] = useState<{ x: number; y: number }>({
    x: 0,
    y: 0,
  });
  const [activePointerId, setActivePointerId] = useState<number | null>(null);

  const updateFromClientCoords = (clientX: number, clientY: number) => {
    const baseEl = baseRef.current;
    if (!baseEl) {
      return;
    }
    const rect = baseEl.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;

    const dx = clientX - centerX;
    const dy = clientY - centerY;
    const dist = Math.hypot(dx, dy);

    const clampedDist = Math.min(dist, MAX_RADIUS);
    const angle = Math.atan2(dy, dx);

    const kx = dist === 0 ? 0 : Math.cos(angle) * clampedDist;
    const ky = dist === 0 ? 0 : Math.sin(angle) * clampedDist;

    setKnobOffset({ x: kx, y: ky });

    const normX = Number((kx / MAX_RADIUS).toFixed(3));
    const normY = Number((ky / MAX_RADIUS).toFixed(3));
    onMoveVector(normX, normY);
  };

  const resetStick = () => {
    setActivePointerId(null);
    setKnobOffset({ x: 0, y: 0 });
    onMoveVector(0, 0);
  };

  return (
    <div className="flex flex-col items-center gap-1 select-none">
      <div
        ref={baseRef}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          setActivePointerId(e.pointerId);
          updateFromClientCoords(e.clientX, e.clientY);
        }}
        onPointerMove={(e) => {
          if (activePointerId !== e.pointerId) {
            return;
          }
          updateFromClientCoords(e.clientX, e.clientY);
        }}
        onPointerUp={(e) => {
          if (activePointerId === e.pointerId) {
            resetStick();
          }
        }}
        onPointerCancel={(e) => {
          if (activePointerId === e.pointerId) {
            resetStick();
          }
        }}
        role="slider"
        aria-label="Joystick Virtual Gerak Karakter"
        aria-valuemin={-1}
        aria-valuemax={1}
        aria-valuenow={0}
        tabIndex={0}
        className="relative flex h-24 w-24 touch-none items-center justify-center rounded-full border-2 border-slate-600 bg-slate-800/90"
      >
        <div className="pointer-events-none h-10 w-10 rounded-full border border-slate-500/40" />
        <div
          style={{
            transform: `translate(${knobOffset.x}px, ${knobOffset.y}px)`,
          }}
          className="pointer-events-none absolute h-10 w-10 rounded-full border-2 border-sky-200 bg-sky-500 shadow-md"
        />
      </div>
      <span className="text-[11px] font-medium text-slate-400">
        Joystick Sentuh
      </span>
    </div>
  );
}
