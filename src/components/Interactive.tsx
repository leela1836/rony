import React from "react";
import { setInteractive } from "../hitTest";

interface Props {
  children: React.ReactNode;
  className?: string;
  style?: React.CSSProperties;
}

/**
 * Wrap any element that should receive mouse events with this component.
 * On hover, it tells the Rust side to stop ignoring cursor events so clicks
 * land on the overlay rather than passing through to the window below.
 */
export default function Interactive({ children, className = "", style }: Props) {
  return (
    <div
      className={`interactive ${className}`}
      style={style}
      onPointerEnter={() => setInteractive(true)}
      onPointerLeave={() => setInteractive(false)}
    >
      {children}
    </div>
  );
}
