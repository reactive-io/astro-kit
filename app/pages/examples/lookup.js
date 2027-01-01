import { response } from 'astro-kit/astro/endpoints';

import people from './_people';

export async function GET({ url: { searchParams } }) {
  let results;
  const search = searchParams.get('q');

  if (search.length > 2) {
    const match = new RegExp(search);

    results = people
      .filter(({ id, full_name }) => `${id} ${full_name}`.match(match))
      .slice(0, 10)
      .map(({ id, full_name }) => [id, full_name]);
  }
  else {
    results = [];
  }

  return response(results);
};
