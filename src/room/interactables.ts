export const ROOM_INTERACTION_IDS = [
  "terminal",
  "printer",
  "crt",
  "phone",
  "shop",
  "door",
  "fixtureBoard",
  "altar",
  "radio"
] as const;

export type RoomInteractionId = (typeof ROOM_INTERACTION_IDS)[number];

export interface RoomInteractableDefinition {
  readonly id: RoomInteractionId;
  readonly label: string;
  readonly flavor: string;
}

export const ROOM_INTERACTABLES: readonly RoomInteractableDefinition[] = [
  {
    id: "terminal",
    label: "Terminal central",
    flavor: "La pantalla verde pide una combinada."
  },
  {
    id: "printer",
    label: "Impresora térmica",
    flavor: "El papel está caliente. Todavía no salió nada bueno."
  },
  {
    id: "crt",
    label: "CRT",
    flavor: "El feed parpadea con goles, tarjetas y ruido de cable."
  },
  {
    id: "phone",
    label: "Teléfono rojo",
    flavor: "La Casa llama, respira y corta."
  },
  {
    id: "shop",
    label: "Cajón de cábalas",
    flavor: "El cajón se traba como si supiera algo."
  },
  {
    id: "door",
    label: "Puerta de salida",
    flavor: "Cerrada. La Casa no abre por favor."
  },
  {
    id: "fixtureBoard",
    label: "Tablero de fecha",
    flavor: "Nombres ficticios, mufa real."
  },
  {
    id: "altar",
    label: "Repisa altar",
    flavor: "Velas apagadas, boletos viejos, promesas flojas."
  },
  {
    id: "radio",
    label: "Radio AM",
    flavor: "La radio mastica estática y tira nombres que nadie confirma."
  }
];

export function getInteractableDefinition(
  id: RoomInteractionId
): RoomInteractableDefinition {
  const definition = ROOM_INTERACTABLES.find(
    (interactable) => interactable.id === id
  );

  if (!definition) {
    throw new Error(`Interactable desconocido: ${id}`);
  }

  return definition;
}
