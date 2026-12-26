import { newId } from './id';
import { supabase } from './supabase';

const STORAGE_KEY = 'chameli_device_id';
let memoryId: string | null = null;

/** Random id of this browser. Clearing site data makes it count as a new device. */
function deviceId(): string {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) return stored;
  } catch { /* storage blocked: keep the id for this visit only */ }
  memoryId ??= newId();
  try { localStorage.setItem(STORAGE_KEY, memoryId); } catch { /* see above */ }
  return memoryId;
}

const firstMatch = (agent: string, names: [RegExp, string][]) => names.find(([pattern]) => pattern.test(agent))?.[1];

/** Something an admin can recognise, such as "Chrome · Windows". */
export function deviceLabel(agent = navigator.userAgent, touchPoints = navigator.maxTouchPoints): string {
  const browser = firstMatch(agent, [
    [/Edg(e|A|iOS)?\//, 'Edge'], [/OPR\//, 'Opera'], [/SamsungBrowser/, 'Samsung Internet'],
    [/Firefox|FxiOS/, 'Firefox'], [/Chrome|CriOS/, 'Chrome'], [/Safari/, 'Safari'],
  ]) ?? 'Browser';
  const system = firstMatch(agent, [
    [/Tizen|Web0S|SMART-TV|SmartTV|Android TV|GoogleTV/i, 'Smart TV'], [/iPhone/, 'iPhone'], [/iPad/, 'iPad'],
    [/Android/, 'Android'], [/Windows/, 'Windows'], [/CrOS/, 'ChromeOS'],
    // iPads ask for desktop pages by calling themselves a Mac
    [/Macintosh/, touchPoints > 1 ? 'iPad' : 'Mac'], [/Linux/, 'Linux'],
  ]);
  return system ? `${browser} · ${system}` : browser;
}

export type DeviceAnswer = 'ok' | 'suspended' | 'device_limit';

/**
 * Tells the database that the signed-in user is on this device. watching is true
 * while a video plays, false when it stops and null when only the page is open.
 */
export async function reportDevice(watching: boolean | null): Promise<DeviceAnswer> {
  const { data, error } = await supabase.rpc('touch_device', {
    p_device_id: deviceId(), p_label: deviceLabel(), p_watching: watching,
  });
  // Never stop a viewer because a report failed
  if (error) return 'ok';
  // Before migration 016 the answer was false for a suspended account
  if (data === false) return 'suspended';
  return data === 'suspended' || data === 'device_limit' ? data : 'ok';
}
