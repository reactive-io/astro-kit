import { pages, pagesDir, injectedPages } from 'virtual:astro-kit/pages';
import { toRoutePattern, createModuleHandler } from './module-core.js';

export { toRoutePattern, createModuleHandler };
export default createModuleHandler(pages, pagesDir, injectedPages);
