import { response } from 'astro-kit/astro/endpoints';
import secureProps from 'astro-kit/astro/secureProps';

export async function GET(context) {
  const { first_name, last_name } = await secureProps(context, { required: true });

  return response({
    first_name,
    last_name,
  });
}
