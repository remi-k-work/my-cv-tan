import { assert, it } from "@effect/vitest";
import { finePointerStore } from "../fine-pointer-store";

it("shares one media-query listener across subscribers and removes it after the last unsubscribe", () => {
  const originalWindow = Object.getOwnPropertyDescriptor(globalThis, "window");
  const changeListeners = new Set<EventListener>();
  let matches = true;
  let addCount = 0;
  let removeCount = 0;

  const mediaQuery = {
    get matches() {
      return matches;
    },
    addEventListener: (_type: string, listener: EventListenerOrEventListenerObject | null) => {
      if (typeof listener === "function") changeListeners.add(listener);
      addCount += 1;
    },
    removeEventListener: (_type: string, listener: EventListenerOrEventListenerObject | null) => {
      if (typeof listener === "function") changeListeners.delete(listener);
      removeCount += 1;
    },
  } as unknown as MediaQueryList;

  Object.defineProperty(globalThis, "window", {
    configurable: true,
    value: { matchMedia: () => mediaQuery },
  });

  try {
    let firstChangeCount = 0;
    let secondChangeCount = 0;
    const unsubscribeFirst = finePointerStore.subscribe(() => firstChangeCount++);
    const unsubscribeSecond = finePointerStore.subscribe(() => secondChangeCount++);

    assert.strictEqual(addCount, 1);
    assert.isTrue(finePointerStore.getSnapshot());

    matches = false;
    for (const listener of changeListeners) listener(new Event("change"));

    assert.strictEqual(firstChangeCount, 1);
    assert.strictEqual(secondChangeCount, 1);
    assert.isFalse(finePointerStore.getSnapshot());

    unsubscribeFirst();
    assert.strictEqual(removeCount, 0);

    unsubscribeSecond();
    assert.strictEqual(removeCount, 1);
  } finally {
    if (originalWindow) Object.defineProperty(globalThis, "window", originalWindow);
    else Reflect.deleteProperty(globalThis, "window");
  }
});
