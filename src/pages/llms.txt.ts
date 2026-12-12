import type { APIContext } from 'astro';
import { studioReference } from '../data/studio-reference';

export async function GET({ site }: APIContext) {
  return studioReference(site!, false);
}
