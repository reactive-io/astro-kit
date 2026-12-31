import { getActionContext, ActionError } from 'astro:actions';

import { createActionHandler } from './action-core.js';

export default createActionHandler({ getActionContext, ActionError });
