import { useEffect, useRef, useState } from "react";

import { getInteractableDefinition } from "../../room/interactables";
import { CombinadaRoomScene } from "../../room/RoomScene";
import { useGameStore } from "../../state/useGameStore";

import type { RoomInteractionId } from "../../room/interactables";

export function RoomViewport() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const roomMessage = useGameStore((state) => state.roomMessage);
  const interactWithRoom = useGameStore((state) => state.interactWithRoom);
  const [hovered, setHovered] = useState<RoomInteractionId | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;

    if (!canvas) {
      return undefined;
    }

    const roomScene = new CombinadaRoomScene({
      canvas,
      onHover: setHovered,
      onInteract: interactWithRoom
    });

    return () => {
      roomScene.dispose();
    };
  }, [interactWithRoom]);

  const hoverLabel = hovered ? getInteractableDefinition(hovered).label : null;

  return (
    <section className="room-viewport" aria-label="Habitación de la Casa">
      <canvas
        ref={canvasRef}
        aria-label="Habitación fija con objetos clickeables"
        data-testid="room-canvas"
      />
      <div className="scanline-overlay" aria-hidden="true" />
      <div className="crt-noise-overlay" aria-hidden="true" />
      <div className="crt-vignette-overlay" aria-hidden="true" />
      <div className="room-toast" aria-live="polite">
        <strong>{hoverLabel ?? "Pieza cerrada"}</strong>
        <p>{roomMessage}</p>
      </div>
    </section>
  );
}
