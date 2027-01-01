Astro Kit
=========

Astro Kit is an Open Source Astro Component Interface Toolkit, based on [Bootstrap](https://getbootstrap.com/) and powered by [AWS](https://aws.amazon.com/). Astro Kit offers numerous Bootstrap-based components that accelerate the development of interactive and responsive web applications, while using AWS for backend session and data management.

Get Started
-----------

1. Install `astro-kit` in your Astro project.
2. Add the `astroKit()` integration to your `astro.config.mjs`:
   ```js
   import { defineConfig } from 'astro/config';
   import astroKit from 'astro-kit';

   export default defineConfig({
     output: 'server',
     integrations: [astroKit()],
   });
   ```
3. Import the base styles in your SCSS entry file:
   ```scss
   @use "astro-kit/scss";
   ```
4. Import components using either barrel or direct package exports:
   ```astro
   ---
   import { Grid, Card, Button } from 'astro-kit/components';
   // or:
   import Grid from 'astro-kit/components/Grid.astro';
   ---
   ```

Open Source
-----------

Astro Kit is an Open Source project covered under the [MIT-0 License](./LICENSE).
