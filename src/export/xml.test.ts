import { describe, expect, it } from 'vitest';
import { escapeXml } from './xml';

describe('escaping text for XML', () => {
  it('escapes the characters that end a tag or an entity', () => {
    expect(escapeXml('a < b && c > d')).toBe('a &lt; b &amp;&amp; c &gt; d');
  });

  it('escapes both kinds of quote, so the text cannot leave an attribute value', () => {
    expect(escapeXml(`x" onload="y' z`)).toBe('x&quot; onload=&quot;y&#39; z');
  });

  it('escapes an ampersand only once, not the ones it adds itself', () => {
    expect(escapeXml('&quot;')).toBe('&amp;quot;');
  });

  it('leaves plain text alone', () => {
    expect(escapeXml('Curve R315 left')).toBe('Curve R315 left');
  });
});
