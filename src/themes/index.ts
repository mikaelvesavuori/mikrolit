import { molnDark } from './moln-dark.js';
import { molnLight } from './moln-light.js';
import { nord } from './nord.js';

/** All built-in themes in registration order. */
export const builtinThemes = [molnDark, molnLight, nord] as const;

export { molnDark, molnLight, nord };
