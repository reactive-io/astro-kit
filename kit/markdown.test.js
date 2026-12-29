import test from 'node:test';
import assert from 'node:assert';

import { renderMarkdown } from './markdown.js';

test('renderMarkdown handles empty and non-string inputs', () => {
  assert.strictEqual(renderMarkdown(''), '');
  assert.strictEqual(renderMarkdown(null), '');
  assert.strictEqual(renderMarkdown(undefined), '');
  assert.strictEqual(renderMarkdown(123), '');
});

test('renderMarkdown renders standard markdown formatting', () => {
  assert.match(renderMarkdown('## Heading'), /<h2>Heading<\/h2>/);
  assert.match(renderMarkdown('**bold** and *italic* and ~~strike~~'), /<strong>bold<\/strong>.*<em>italic<\/em>.*<s>strike<\/s>/);
  assert.match(renderMarkdown('- one\n- two'), /<ul>[\s\S]*<li>one<\/li>[\s\S]*<li>two<\/li>[\s\S]*<\/ul>/);
  assert.match(renderMarkdown('1. first\n2. second'), /<ol>[\s\S]*<li>first<\/li>[\s\S]*<li>second<\/li>[\s\S]*<\/ol>/);
  assert.match(renderMarkdown('> quoted'), /<blockquote>[\s\S]*<p>quoted<\/p>[\s\S]*<\/blockquote>/);
  assert.match(renderMarkdown('---'), /<hr>/);
});

test('renderMarkdown adds safe target and rel to http(s) links and keeps mailto links', () => {
  const httpsHtml = renderMarkdown('[Example](https://example.com)');
  assert.match(httpsHtml, /<a href="https:\/\/example\.com" target="_blank" rel="noopener noreferrer">Example<\/a>/);

  const mailtoHtml = renderMarkdown('[Email](mailto:test@example.com)');
  assert.match(mailtoHtml, /<a href="mailto:test@example\.com">Email<\/a>/);
  assert.doesNotMatch(mailtoHtml, /target="_blank"/);
});

test('renderMarkdown escapes raw HTML tags', () => {
  const scriptHtml = renderMarkdown('<script>alert(1)</script>');
  assert.doesNotMatch(scriptHtml, /<script>/i);
  assert.match(scriptHtml, /&lt;script&gt;alert\(1\)&lt;\/script&gt;/);

  const imgHtml = renderMarkdown('<img src=x onerror=alert(1)>');
  assert.doesNotMatch(imgHtml, /<img/i);
  assert.match(imgHtml, /&lt;img src=x onerror=alert\(1\)&gt;/);
});

test('renderMarkdown blocks unsafe link protocols', () => {
  const jsLink = renderMarkdown('[click](javascript:alert(1))');
  assert.doesNotMatch(jsLink, /<a\b/i);
  assert.doesNotMatch(jsLink, /href=/i);

  const dataLink = renderMarkdown('[click](data:text/html,<script>alert(1)</script>)');
  assert.doesNotMatch(dataLink, /<a\b/i);
  assert.doesNotMatch(dataLink, /<script>/i);
});

test('renderMarkdown allows same-origin images by default and blocks external or bypass URLs', () => {
  assert.match(renderMarkdown('![logo](/favicon.svg)'), /<img src="\/favicon\.svg" alt="logo">/);
  assert.doesNotMatch(renderMarkdown('![bad](//evil.com/x.png)'), /<img/i);
  assert.doesNotMatch(renderMarkdown('![bad](/\\evil.com/x.png)'), /<img/i);
  assert.doesNotMatch(renderMarkdown('![bad](https://evil.com/x.png)'), /<img/i);
  assert.doesNotMatch(renderMarkdown('![bad](data:image/svg+xml,<svg onload=alert(1)>)'), /<img/i);
  assert.doesNotMatch(renderMarkdown('![bad](javascript:alert(1))'), /<img/i);

  assert.match(
    renderMarkdown('![ok](https://app.example.com/a.png)', { origin: 'https://app.example.com' }),
    /<img src="https:\/\/app\.example\.com\/a\.png" alt="ok">/,
  );
  assert.match(
    renderMarkdown('![ok](http://localhost:4321/a.png)', { origin: 'http://localhost:4321' }),
    /<img src="http:\/\/localhost:4321\/a\.png" alt="ok">/,
  );
  assert.doesNotMatch(
    renderMarkdown('![bad](https://other.example.com/a.png)', { origin: 'https://app.example.com' }),
    /<img/i,
  );
  assert.doesNotMatch(
    renderMarkdown('![bad](https://app.example.com/a.png)'),
    /<img/i,
  );
});

test('renderMarkdown enforces HTTPS allowlist for external imageDomains', () => {
  const opts = { origin: 'https://app.example.com', imageDomains: ['CDN.example.com', '*.s3.amazonaws.com'] };

  assert.match(
    renderMarkdown('![cdn](https://cdn.example.com/pic.png)', opts),
    /<img src="https:\/\/cdn\.example\.com\/pic\.png" alt="cdn">/,
  );
  assert.match(
    renderMarkdown('![s3](https://my-bucket.s3.amazonaws.com/pic.png)', opts),
    /<img src="https:\/\/my-bucket\.s3\.amazonaws\.com\/pic\.png" alt="s3">/,
  );

  // Reject non-HTTPS, lookalike suffixes, bare wildcard root, and userinfo bypasses.
  assert.doesNotMatch(renderMarkdown('![http](http://cdn.example.com/pic.png)', opts), /<img/i);
  assert.doesNotMatch(renderMarkdown('![lookalike](https://evil-s3.amazonaws.com/pic.png)', opts), /<img/i);
  assert.doesNotMatch(renderMarkdown('![root](https://s3.amazonaws.com/pic.png)', opts), /<img/i);
  assert.doesNotMatch(renderMarkdown('![userinfo](https://cdn.example.com@evil.com/pic.png)', opts), /<img/i);
  assert.doesNotMatch(renderMarkdown('![other](https://tracker.evil.com/pixel.png)', opts), /<img/i);
});
