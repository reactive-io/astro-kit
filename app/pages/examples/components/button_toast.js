import { response } from 'astro-kit/astro/endpoints';
import secureProps from 'astro-kit/astro/secureProps';

export async function GET(context) {
  const { first_name, last_name } = await secureProps(context, { required: true });

  return response({
    icon: 'cash', // default to ButtonRemote icon
    head: 'Toast Engaged', // default to ButtonRemote text
    body: `Good Job ${first_name} ${last_name} your request is complete!`,
  });
}
