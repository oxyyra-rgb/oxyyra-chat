export const TYPING_SPEED_KEY='oxyyra:typingSpeedWpm:v1';
export const TYPING_SPEEDS=[20,40,60,80,100,120,180,240,0] as const;
export type TypingSpeed=typeof TYPING_SPEEDS[number];
// Keep the existing 8ms insertion pace until the user chooses a WPM preset.
export function normalizeTypingSpeed(value:unknown):TypingSpeed{
  return typeof value==='number'&&TYPING_SPEEDS.some(speed=>speed===value)?value as TypingSpeed:0;
}
// Conventional five-character words; browser/editor work can make actual WPM lower.
export function typingIntervalMs(value:unknown){const speed=normalizeTypingSpeed(value);return speed===0?8:60000/(speed*5);}
export async function readTypingSpeed():Promise<TypingSpeed>{
  try{const saved=await chrome.storage.local.get(TYPING_SPEED_KEY);return normalizeTypingSpeed(saved[TYPING_SPEED_KEY]);}
  catch{return 0;}
}
