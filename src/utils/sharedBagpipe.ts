import { BagpipeTypes } from '../interfaces';
import { currentBrand } from '../brand';

// Query parameter that carries the sender's instrument in a shared link: /app/play/<id>?bagpipe=bd
export const bagpipeParam = 'bagpipe';

// A known instrument of this site, or undefined for a missing or unknown value
export const parseBagpipeParam = (search: string): BagpipeTypes | undefined => {
  const value = new URLSearchParams(search).get(bagpipeParam);
  return value && currentBrand.instruments.includes(value as BagpipeTypes) ? (value as BagpipeTypes) : undefined;
};

// `url` with the sender's instrument added, so the link opens with the same instrument
export const withBagpipeParam = (url: string, bagpipeType: BagpipeTypes) => {
  try {
    const result = new URL(url, window.location.origin);
    result.searchParams.set(bagpipeParam, bagpipeType);
    return result.toString();
  } catch (e) {
    return url;
  }
};

let isRead = false;
let shared: BagpipeTypes | undefined;

// The instrument of the shared link this page was opened with. Read once, when
// the app starts, and then taken out of the address bar, so reloading the page
// or copying its address doesn't apply it again.
export const sharedBagpipe = (): BagpipeTypes | undefined => {
  if (isRead || typeof window === 'undefined') return shared;
  isRead = true;
  const params = new URLSearchParams(window.location.search);
  if (!params.has(bagpipeParam)) return undefined;
  shared = parseBagpipeParam(window.location.search);
  params.delete(bagpipeParam);
  const search = params.toString();
  window.history.replaceState(
    window.history.state,
    '',
    `${window.location.pathname}${search ? `?${search}` : ''}${window.location.hash}`
  );
  return shared;
};

// Once the user's own settings have been loaded and overridden, the link has done its job
export const clearSharedBagpipe = () => {
  isRead = true;
  shared = undefined;
};
