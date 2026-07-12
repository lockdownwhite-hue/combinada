import { describe, expect, it } from 'vitest';
import { normalizeOscillatorType, ProceduralAudio, REQUIRED_TRANSIENT_CUES } from './proceduralAudio';

describe('Combinada procedural audio', () => {
  it('does not crash without browser audio and clears phase-owned voices', async () => {
    const audio = new ProceduralAudio();
    await expect(audio.unlock()).resolves.toBeUndefined();
    expect(() => audio.play('KICKOFF')).not.toThrow();
    expect(() => audio.startAmbience('MATCH')).not.toThrow();
    expect(audio.debugAmbienceActive()).toBe(false);
    expect(() => audio.playCharm('DRAW_MAGNET', 2)).not.toThrow();
    expect(() => ['PHONE_RING', 'RESERVE', 'FUSION', 'MATCHDAY_CLOSE'].forEach((cue) => audio.play(cue as never))).not.toThrow();
    expect(() => audio.phaseChanged()).not.toThrow();
    expect(audio.debugVoiceCount()).toBe(0);
    audio.setLevel('mute');
    expect(audio.getLevel()).toBe('mute');
    expect(() => audio.dispose()).not.toThrow();
  });

  it('never reports a continuous ambience source', () => {
    const audio = new ProceduralAudio();
    expect(audio.debugSnapshot()).toMatchObject({ activeSources: 0, activeOscillators: 0, continuousSources: 0, phaseOwner: null });
    audio.startAmbience('MATCH');
    expect(audio.debugSnapshot().continuousSources).toBe(0);
    audio.phaseChanged();
    expect(audio.debugSnapshot().activeSources).toBe(0);
    audio.dispose();
  });

  it('declares every physical interaction and payoff as a bounded transient cue', () => {
    expect(REQUIRED_TRANSIENT_CUES).toEqual(expect.arrayContaining([
      'HOVER', 'BUTTON', 'CAMERA_FOCUS', 'BOARD_UPDATE', 'TOKEN_MOVE', 'PHONE_ANSWER',
      'KICKOFF', 'TICKET', 'GOAL', 'VAR', 'YELLOW_CARD', 'RED_CARD', 'BANK', 'HOLD',
      'PARLAY_LINE', 'PERFECT_PARLAY', 'FUSION', 'RESERVE', 'MATCHDAY_CLOSE', 'RUN_CLEAR', 'RUN_LOSS',
    ]));
    expect(new Set(REQUIRED_TRANSIENT_CUES).size).toBe(REQUIRED_TRANSIENT_CUES.length);
  });

  it('replaces thin sine oscillators with a fuller transient waveform', () => {
    expect(normalizeOscillatorType('sine')).toBe('triangle');
    expect(normalizeOscillatorType('square')).toBe('square');
    expect(normalizeOscillatorType('sawtooth')).toBe('sawtooth');
  });
});
