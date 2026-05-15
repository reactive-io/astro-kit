import uuid from '../uuid';

export function htmlId() {
  return uuid().toLowerCase();
}

export function htmlKey() {
  return Array.from(arguments)
    // Remove any `undefined` items from arguments.
    .filter(item => typeof item !== 'undefined').join('-')
    // Change camelCase to dash-case.
    .replace(/([a-z])([A-Z])/g, '$1-$2')
    // Change capital letters to lowercase letters.
    .replace(/[A-Z]/g, m => m.toLowerCase())
    // Change non-letter or non-number characters to dashs.
    .replace(/[^a-z0-9]/g, '-')
    // Remove any duplicate dashes.
    .replace(/-+/g, '-')
    // Remove any leading or trailing dashes.
    .replace(/^-|-$/g, '');
}

export function byteSize(bytes) {
  return bytes < 1024
    ? `${bytes} B`
    : bytes < 1024 * 1024
      ? `${Math.ceil(bytes / 1024)} KB`
      : `${Math.ceil(bytes / 1024 / 1024)} MB`;
}

// Values for `targetPosition`:
// 'innerHTML': Parses and inserts HTML content into the target.
// 'outerHTML': Parses and overwrites HTML content over the target.
// 'innerText': Inserts only human-readable content into the target.
// 'textContent': Inserts all content including tags into the target.
// 'beforebegin': Parses and inserts HTML above the target.
// 'afterbegin': Parses and inserts HTML as the first child of the target.
// 'beforeend': Parses and inserts HTML as the last child of the target.
// 'afterend': Parses and inserts HTML after the targer.
export function partial(text, targetElement, targetPosition = 'innerHTML') {
  if (/^(innerHTML|innerText|outerHTML|textContent)$/.test(targetPosition)) {
    targetElement[targetPosition] = text;
  }
  else {
    targetElement.insertAdjacentHTML(targetPosition, text);
  }
}
