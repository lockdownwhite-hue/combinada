import { useEffect, useState } from "react";

import {
  isAudioMuted,
  playCabinaSound,
  startCabinaAudio,
  subscribeToAudioMute,
  toggleAudioMuted
} from "./audioManager";

export function MuteToggle() {
  const [muted, setMuted] = useState(isAudioMuted);

  useEffect(() => subscribeToAudioMute(setMuted), []);

  return (
    <button
      aria-pressed={muted}
      className="ghost-button audio-toggle"
      type="button"
      onClick={() => {
        const nextMuted = toggleAudioMuted();

        if (!nextMuted) {
          startCabinaAudio();
          playCabinaSound("terminalClick");
        }
      }}
    >
      {muted ? "Audio apagado" : "Audio activo"}
    </button>
  );
}
