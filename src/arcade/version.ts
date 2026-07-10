declare const __COMBINADA_RELEASE__: string;
declare const __COMBINADA_BUILD_DATE__: string;
declare const __COMBINADA_COMMIT__: string;

export const COMBINADA_RELEASE = __COMBINADA_RELEASE__;
export const COMBINADA_BUILD_DATE = __COMBINADA_BUILD_DATE__;
export const COMBINADA_COMMIT = __COMBINADA_COMMIT__;
export const COMBINADA_BETA_LABEL = `Combinada Beta ${COMBINADA_RELEASE}`;

export function buildLabel(): string {
  const suffix =
    COMBINADA_COMMIT.length > 0
      ? COMBINADA_COMMIT
      : `build ${COMBINADA_BUILD_DATE}`;

  return `${COMBINADA_BETA_LABEL} · ${suffix}`;
}
