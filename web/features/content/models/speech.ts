export interface SpeakOptions {
  rate?: number;
  voice?: 'haru' | 'kenji' | 'aoi' | string;
}

const MALE_VOICE_HINTS = ['male', 'hatsuki', 'ichiro', 'otoya'];
const VOICE_WAIT_MS = 1500;

// Chrome can garbage-collect an utterance mid-speech and silently drop it, so keep a reference until it ends.
let activeUtterance: SpeechSynthesisUtterance | null = null;

function isSupported(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window;
}

function japaneseVoices(): SpeechSynthesisVoice[] {
  return window.speechSynthesis.getVoices().filter((voice) => voice.lang.toLowerCase().startsWith('ja'));
}

/** Voices load asynchronously; the first call after page load often sees an empty list. */
function whenVoicesReady(): Promise<void> {
  const synth = window.speechSynthesis;
  if (synth.getVoices().length > 0) return Promise.resolve();
  return new Promise((resolve) => {
    const done = () => {
      synth.removeEventListener('voiceschanged', done);
      resolve();
    };
    synth.addEventListener('voiceschanged', done);
    window.setTimeout(done, VOICE_WAIT_MS);
  });
}

function pickVoice(voices: SpeechSynthesisVoice[], preference: string | null): SpeechSynthesisVoice | undefined {
  if (voices.length === 0) return undefined;
  if (preference === 'kenji') {
    return voices.find((voice) => MALE_VOICE_HINTS.some((hint) => voice.name.toLowerCase().includes(hint))) ?? voices[0];
  }
  if (preference === 'aoi') return voices[1] ?? voices[0];
  return voices[0];
}

/** True when the browser has at least one Japanese voice; many Linux browsers ship none and stay silent. */
export function hasJapaneseVoice(): boolean {
  return isSupported() && japaneseVoices().length > 0;
}

let warnedNoVoice = false;

/** Silent audio looks like a bug, so say once per page load why nothing is playing. */
function announceMissingVoice(): void {
  if (warnedNoVoice) return;
  warnedNoVoice = true;
  const notice = document.createElement('div');
  notice.setAttribute('role', 'status');
  notice.className =
    'fixed bottom-6 left-1/2 z-[60] max-w-sm -translate-x-1/2 rounded-md border border-border-strong bg-surface-elevated px-4 py-3 text-sm text-text-primary shadow-lift';
  notice.textContent = 'No Japanese voice found on this device, so audio cannot play. Install a Japanese text-to-speech voice in your OS or browser settings.';
  document.body.appendChild(notice);
  window.setTimeout(() => notice.remove(), 6000);
}

export async function speakJapanese(text: string, options?: SpeakOptions): Promise<void> {
  if (!isSupported() || !text.trim()) return;
  const synth = window.speechSynthesis;
  await whenVoicesReady();
  if (japaneseVoices().length === 0) return announceMissingVoice();

  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = 'ja-JP';
  const savedRate = localStorage.getItem('manabu_speech_speed');
  const rate = options?.rate ?? (savedRate ? Number(savedRate) : 1.0);
  utterance.rate = Math.max(0.5, Math.min(Number.isFinite(rate) ? rate : 1.0, 2.0));
  const voice = pickVoice(japaneseVoices(), options?.voice ?? localStorage.getItem('manabu_voice'));
  if (voice) utterance.voice = voice;

  activeUtterance = utterance;
  const release = () => {
    if (activeUtterance === utterance) activeUtterance = null;
  };
  utterance.onend = release;
  utterance.onerror = release;

  // cancel() immediately followed by speak() makes Chrome drop the new utterance; resume and yield a tick first.
  if (synth.speaking || synth.pending) synth.cancel();
  synth.resume();
  window.setTimeout(() => synth.speak(utterance), 0);
}
