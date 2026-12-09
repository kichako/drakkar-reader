import { useCallback } from "react";
import { readerView, type ReaderState, type ReaderUiState } from "../../core";
import { useReaderContext } from "../context/reader-context";
import { useStore } from "./use-store";

const identity = <T,>(value: T) => value;

/** The reading state (or a slice of it). */
export function useReaderState<Selected = ReaderState>(select: (state: ReaderState) => Selected = identity as (state: ReaderState) => Selected){
    return useStore(useReaderContext().runtime.reader.store, select);
}

/** Derived values: effective mode, which pages are visible, whether at the end… */
export function useReaderView(){
    const state = useReaderState();
    return readerView(state);
}

/** The UI state (or a slice of it): bars, settings, scroll mode. */
export function useReaderUi<Selected = ReaderUiState>(select: (state: ReaderUiState) => Selected = identity as (state: ReaderUiState) => Selected){
    return useStore(useReaderContext().runtime.ui, select);
}

/** The reader actions (page turning, zoom, preferences…). */
export function useReaderActions(){
    return useReaderContext().runtime.reader.actions;
}

/** The pages, with the URLs known so far. */
export function usePages(){
    return useStore(useReaderContext().runtime.pages, useCallback(state => state.list, []));
}
