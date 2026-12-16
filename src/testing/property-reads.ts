// Clone a fixture and count selected property reads without invoking any of its other getters
export const countPropertyReads = <T extends object, K extends keyof T>(source: T, properties: ReadonlyArray<K>, onRead: (property: K) => void): T => {
  const counted = { ...source };
  for (const property of properties) {
    Object.defineProperty(counted, property, {
      enumerable: true,
      get() {
        onRead(property);
        return source[property];
      },
    });
  }
  return counted;
};
