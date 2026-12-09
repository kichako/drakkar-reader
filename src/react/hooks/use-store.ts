import { useCallback, useSyncExternalStore } from "react";
import type { Store } from "../../core";

/** Reads a slice of a core store and re-renders only when that slice changes. */
export function useStore<State extends object, Selected>(store: Store<State>, select: (state: State) => Selected): Selected {
    const read = useCallback(() => select(store.get()), [store, select]);
    return useSyncExternalStore(store.subscribe, read, read);
}
