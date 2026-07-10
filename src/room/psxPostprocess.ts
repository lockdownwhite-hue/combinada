import { NoToneMapping, SRGBColorSpace, type WebGLRenderer } from "three";

const INTERNAL_RESOLUTION_SCALE = 0.46;

export function applyPsxRenderSettings(renderer: WebGLRenderer): void {
  renderer.setPixelRatio(INTERNAL_RESOLUTION_SCALE);
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.toneMapping = NoToneMapping;
  renderer.shadowMap.enabled = false;
  renderer.autoClear = true;
}
