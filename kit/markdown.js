import MarkdownIt from 'markdown-it';

// html: false escapes any raw HTML tags, and markdown-it blocks javascript:/vbscript:/data: links by default.
const md = new MarkdownIt({
  html: false,
  linkify: true,
  breaks: true,
});

const defaultLinkOpen = md.renderer.rules.link_open
  || ((tokens, idx, options, env, self) => self.renderToken(tokens, idx, options));

md.renderer.rules.link_open = (tokens, idx, options, env, self) => {
  const href = tokens[idx].attrGet('href') || '';
  if (/^https?:\/\//i.test(href)) {
    tokens[idx].attrSet('target', '_blank');
    tokens[idx].attrSet('rel', 'noopener noreferrer');
  }
  return defaultLinkOpen(tokens, idx, options, env, self);
};

function isAllowedImageUrl(src) {
  if (typeof src !== 'string') return false;
  const trimmed = src.trim();
  if (!trimmed) return false;

  // Allow root-relative paths, blocking protocol-relative (//) and backslash (/\, /%5C) bypasses.
  if (trimmed.startsWith('/')) {
    return !trimmed.startsWith('//') && !/^\/(\\|%5c)/i.test(trimmed);
  }

  let parsed;
  try {
    parsed = new URL(trimmed);
  }
  catch {
    return false;
  }

  // Domain allowlisting is enforced by CSP img-src; only restrict to safe HTTP(S) protocols here.
  return parsed.protocol === 'https:' || parsed.protocol === 'http:';
}

const defaultImage = md.renderer.rules.image
  || ((tokens, idx, options, env, self) => self.renderToken(tokens, idx, options));

md.renderer.rules.image = (tokens, idx, options, env, self) => {
  const src = tokens[idx].attrGet('src');
  if (!isAllowedImageUrl(src)) return '';
  return defaultImage(tokens, idx, options, env, self);
};

export function renderMarkdown(text) {
  if (typeof text !== 'string' || !text) return '';
  return md.render(text);
}
