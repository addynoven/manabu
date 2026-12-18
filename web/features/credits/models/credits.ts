import creditsJson from './credits.json';
import type { CreditsData } from './credits.types';

// credits.json is generated from data/build/sources.json by `python3 data/build/build.py attribution`.
export const CREDITS: CreditsData = creditsJson;
