export type Quality = 'performance' | 'high' | 'ultra';
// Keep MSAA buffer allocation bounded on very large or highly scaled displays.
export function renderScale(
  w: number,
  h: number,
  dpr: number,
  quality: Quality
) {
  const requested =
    quality === 'performance'
      ? 1
      : quality === 'ultra'
        ? Math.max(1.75, dpr * 1.35)
        : Math.max(1.25, dpr);
  const budget =
    quality === 'performance'
      ? 2560 * 1440
      : quality === 'ultra'
        ? 5120 * 2880
        : 3840 * 2160;
  return Math.min(
    requested,
    Math.sqrt(budget / (w * h)),
    8192 / Math.max(w, h)
  );
}
