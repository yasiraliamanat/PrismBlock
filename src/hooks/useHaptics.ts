export function triggerHaptic(
  enabled: boolean,
  pattern: 'tap' | 'place' | 'clear' | 'error' | 'victory'
): void {
  if (!enabled || typeof navigator === 'undefined' || typeof navigator.vibrate !== 'function') {
    return;
  }
  try {
    switch (pattern) {
      case 'tap':
        navigator.vibrate(10);
        break;
      case 'place':
        navigator.vibrate(18);
        break;
      case 'clear':
        navigator.vibrate([22, 24, 32]);
        break;
      case 'error':
        navigator.vibrate([30, 30, 30]);
        break;
      case 'victory':
        navigator.vibrate([25, 35, 25, 35, 50]);
        break;
    }
  } catch {
    // Ignore unsupported environments
  }
}
