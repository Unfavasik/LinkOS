import test from 'node:test';
import assert from 'node:assert/strict';
import {
  toSafeHref,
  toSafeExternalUrl,
  toSafeMapsUrl,
  toSafeInstagramUrl,
  toSafeAttachmentUrl,
} from './safeUrl.ts';

test('toSafeHref allows http, https, mailto, tel, and safe relative paths', () => {
  assert.equal(toSafeHref('https://example.com/path?a=1'), 'https://example.com/path?a=1');
  assert.equal(toSafeHref('http://example.com'), 'http://example.com/');
  assert.equal(toSafeHref('mailto:hello@example.com'), 'mailto:hello@example.com');
  assert.equal(toSafeHref('tel:+919876543210'), 'tel:+919876543210');
  assert.equal(toSafeHref('/dashboard'), '/dashboard');
  assert.equal(toSafeHref('#section'), '#section');
});

test('toSafeHref rejects javascript, vbscript, data, control chars, and protocol-relative URLs', () => {
  assert.equal(toSafeHref('javascript:alert(1)'), null);
  assert.equal(toSafeHref('  JaVaScRiPt:alert(1)'), null);
  assert.equal(toSafeHref('java\tscript:alert(1)'), null);
  assert.equal(toSafeHref('vbscript:msgbox(1)'), null);
  assert.equal(toSafeHref('data:text/html,<script>alert(1)</script>'), null);
  assert.equal(toSafeHref('//evil.com/phish'), null);
  assert.equal(toSafeHref('/\\evil.com'), null);
  assert.equal(toSafeHref(''), null);
});

test('toSafeExternalUrl allows only http and https URLs', () => {
  assert.equal(toSafeExternalUrl('https://maps.google.com/?q=delhi'), 'https://maps.google.com/?q=delhi');
  assert.equal(toSafeExternalUrl('mailto:a@b.com'), null);
  assert.equal(toSafeExternalUrl('tel:12345'), null);
  assert.equal(toSafeExternalUrl('/relative'), null);
  assert.equal(toSafeExternalUrl('javascript:alert(1)'), null);
});

test('toSafeMapsUrl falls back safely on javascript: or malformed google_maps_url', () => {
  const fallback = toSafeMapsUrl('javascript:alert(1)', 'Urban Brew Café');
  assert.equal(fallback, 'https://www.google.com/maps/search/?api=1&query=Urban%20Brew%20Caf%C3%A9');
  assert.equal(
    toSafeMapsUrl('https://maps.app.goo.gl/abc123', 'Urban Brew Café'),
    'https://maps.app.goo.gl/abc123',
  );
});

test('toSafeInstagramUrl sanitizes URLs and handles', () => {
  assert.equal(toSafeInstagramUrl('https://instagram.com/myshop', 'myshop'), 'https://instagram.com/myshop');
  assert.equal(toSafeInstagramUrl('http://evil.com/x', 'x'), 'http://evil.com/x');
  assert.equal(toSafeInstagramUrl('javascript:alert(1)', 'myshop'), 'https://instagram.com/myshop');
});

test('toSafeAttachmentUrl allows https/http and raster image data URLs only', () => {
  assert.equal(
    toSafeAttachmentUrl('data:image/webp;base64,UklGRh4AAABXRUJQVlA4TBEAAAAvAAAAAAfQ//73v/+BiOh/AAA='),
    'data:image/webp;base64,UklGRh4AAABXRUJQVlA4TBEAAAAvAAAAAAfQ//73v/+BiOh/AAA=',
  );
  assert.equal(toSafeAttachmentUrl('https://example.supabase.co/storage/v1/file.pdf'), 'https://example.supabase.co/storage/v1/file.pdf');
  assert.equal(toSafeAttachmentUrl('javascript:alert(1)'), null);
  assert.equal(toSafeAttachmentUrl('data:text/html;base64,PHNjcmlwdD5hbGVydCgxKTwvc2NyaXB0Pg=='), null);
  assert.equal(toSafeAttachmentUrl('data:image/svg+xml;base64,PHN2Zz48L3N2Zz4='), null);
});
