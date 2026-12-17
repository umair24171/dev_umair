import type { LinkedInDemo } from './linkedin-types';

// The editor and server validate the same two paths without calling a provider.
export function evaluateDemo(demo: LinkedInDemo, values: string[]): string[] {
  const inputs = values.map(value => value.trim().toLowerCase());
  return demo.fields.flatMap(({ rule, expected, issue }, index) => {
    const value = inputs[index];
    if (!value) return [issue];
    if (rule === 'required') return [];
    const target = rule === 'match'
      ? inputs[demo.fields.findIndex(field => field.label === expected)]
      : expected?.trim().toLowerCase();
    return value === target ? [] : [issue];
  });
}
