/** A new id, such as v-3f9c1a2b. Kept out of the components, because rendering must stay pure. */
export const newId = (prefix: string) => `${prefix}-${Math.random().toString(36).slice(2, 10)}`;
