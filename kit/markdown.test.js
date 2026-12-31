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

test('renderMarkdown allows safe HTTP(S) and root-relative images and blocks unsafe protocols or bypasses', () => {
  assert.match(renderMarkdown('![logo](/favicon.svg)'), /<img src="\/favicon\.svg" alt="logo">/);
  assert.match(
    renderMarkdown('![cdn](https://cdn.example.com/pic.png)'),
    /<img src="https:\/\/cdn\.example\.com\/pic\.png" alt="cdn">/,
  );
  assert.match(
    renderMarkdown('![local](http://localhost:4321/a.png)'),
    /<img src="http:\/\/localhost:4321\/a\.png" alt="local">/,
  );

  assert.doesNotMatch(renderMarkdown('![bad](//evil.com/x.png)'), /<img/i);
  assert.doesNotMatch(renderMarkdown('![bad](/\\evil.com/x.png)'), /<img/i);
  assert.doesNotMatch(renderMarkdown('![bad](data:image/svg+xml,<svg onload=alert(1)>)'), /<img/i);
  assert.doesNotMatch(renderMarkdown('![bad](data:image/png;base64,iVBORw0KGgo=)'), /<img/i);
  assert.doesNotMatch(renderMarkdown('![bad](javascript:alert(1))'), /<img/i);
});
