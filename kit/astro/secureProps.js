import { getEnvironmentKey, encryptString, decryptString } from '@astrojs/runtime/_internal/core/encryption.js';
import { stringify, parse } from 'devalue';

const EnvrionmentKey = await getEnvironmentKey();

export default async function secureProps(input) {
  const query = input?.url.searchParams.get('p');
  const props = input?.props;

  // If a SecureProps query param is given, decrypt and return.
  // Else, return Astro.props as this begins a new param event.
  return query
    ? await fromSecureProps(query)
    : props;
}

export async function toSecureProps(props) {
  return await encryptString(EnvrionmentKey, stringify(props));
}

export async function fromSecureProps(cypherText) {
  try {
    const plainText = await decryptString(EnvrionmentKey, cypherText);
    return parse(plainText);
  }
  catch {
    throw new Error('Your request has failed! Reload the page and try again.');
  }
}
