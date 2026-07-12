import { createUniqueRun, transitionUnique, type BuildLabBlueprint, type UniqueCommand, type UniqueEvent, type UniqueMode, type UniqueRunState } from '../core/unique';

export class UniqueSession {
  private current: UniqueRunState;
  private readonly commandLog: UniqueCommand[] = [];
  private recentEvents: UniqueEvent[] = [];

  constructor(seed: string, mode: UniqueMode, blueprint?: BuildLabBlueprint) {
    this.current = createUniqueRun({ seed, mode, ...(blueprint ? { blueprint } : {}) });
  }

  state(): UniqueRunState { return this.current; }
  commands(): readonly UniqueCommand[] { return this.commandLog; }
  events(): readonly UniqueEvent[] { return this.recentEvents; }
  dispatch(command: UniqueCommand): UniqueRunState {
    const result = transitionUnique(this.current, command);
    if (result.state !== this.current && JSON.stringify(result.state) !== JSON.stringify(this.current)) this.commandLog.push(command);
    this.current = result.state; this.recentEvents = result.events;
    return this.current;
  }
}
