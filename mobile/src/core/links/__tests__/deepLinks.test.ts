import { describe, it, expect } from 'vitest';
import {
  buildInviteLink,
  buildInviteShareMessage,
  normalizeInviteCode,
  parseInviteLink,
} from '../deepLinks';

describe('deepLinks', () => {
  it('normalizes dashed lowercase codes', () => {
    expect(normalizeInviteCode('k7mq-2xrd')).toBe('K7MQ2XRD');
  });

  it('rejects codes with ambiguous characters or wrong length', () => {
    expect(normalizeInviteCode('K7MQ2XR0')).toBeNull();
    expect(normalizeInviteCode('ABC')).toBeNull();
  });

  it('parses custom-scheme and https invite links', () => {
    expect(parseInviteLink('manabu://invite/K7MQ2XRD')).toBe('K7MQ2XRD');
    expect(parseInviteLink('https://manabu-admin.vercel.app/invite/k7mq-2xrd?x=1')).toBe('K7MQ2XRD');
  });

  it('ignores non-invite and malformed links', () => {
    expect(parseInviteLink('manabu://friends')).toBeNull();
    expect(parseInviteLink('http://evil.example/invite/K7MQ2XRD')).toBeNull();
    expect(parseInviteLink('manabu://invite/%E0%A4%A')).toBeNull();
  });

  it('round-trips a built link', () => {
    const link = buildInviteLink('k7mq2xrd');
    expect(parseInviteLink(link)).toBe('K7MQ2XRD');
    expect(buildInviteShareMessage('K7MQ2XRD')).toContain(link);
  });

  it('refuses to build links for invalid codes', () => {
    expect(() => buildInviteLink('nope')).toThrow();
  });
});
