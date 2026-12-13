import { response } from '@kit/astro/endpoints';
import secureProps from '@kit/astro/secureProps';

export async function GET(context) {
  const { first_name, last_name } = await secureProps(context);

  return response({
    first_name,
    last_name,
  });
}
