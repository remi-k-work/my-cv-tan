// Tilt consumers keep their own motion values while sharing one native capability-change listener.
const FINE_POINTER_QUERY = "(hover: hover) and (pointer: fine)";

const listeners = new Set<() => void>();
let mediaQuery: MediaQueryList | undefined;

const getMediaQuery = () => {
  if (typeof window === "undefined") return undefined;

  mediaQuery ??= window.matchMedia(FINE_POINTER_QUERY);
  return mediaQuery;
};

const notifyListeners = () => {
  for (const listener of listeners) listener();
};

const subscribeFinePointer = (listener: () => void) => {
  const query = getMediaQuery();
  if (!query) return () => {};

  const subscription = () => listener();
  const isFirstSubscriber = listeners.size === 0;
  listeners.add(subscription);

  if (isFirstSubscriber) query.addEventListener("change", notifyListeners);

  return () => {
    listeners.delete(subscription);
    if (listeners.size === 0) query.removeEventListener("change", notifyListeners);
  };
};

const getFinePointerSnapshot = () => getMediaQuery()?.matches ?? false;
const getFinePointerServerSnapshot = () => false;

export const finePointerStore = {
  subscribe: subscribeFinePointer,
  getSnapshot: getFinePointerSnapshot,
  getServerSnapshot: getFinePointerServerSnapshot,
};
