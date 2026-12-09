/** A minimal store: get, set and notify. Any framework can bind to it (React with useSyncExternalStore, Vue with a ref…). */
export interface Store<State> {
    get: () => State;
    set: (patch: Partial<State> | ((state: State) => Partial<State>)) => void;
    subscribe: (listener: () => void) => () => void;
}

export function createStore<State extends object>(initial: State): Store<State> {
    let state = initial;
    const listeners = new Set<() => void>();

    return {
        get: () => state,
        set: patch => {
            const changes = typeof patch === "function" ? patch(state) : patch;
            if (Object.entries(changes).every(([key, value]) => Object.is(state[key as keyof State], value))) return;
            state = { ...state, ...changes };
            for (const listener of listeners) listener();
        },
        subscribe: listener => {
            listeners.add(listener);
            return () => { listeners.delete(listener); };
        },
    };
}
