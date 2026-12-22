/*
 * Copyright 2026 Adobe. All rights reserved.
 * This file is licensed to you under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License. You may obtain a copy
 * of the License at http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software distributed under
 * the License is distributed on an "AS IS" BASIS, WITHOUT WARRANTIES OR REPRESENTATIONS
 * OF ANY KIND, either express or implied. See the License for the specific language
 * governing permissions and limitations under the License.
 */

import React from 'react';

// Decided once, so that a component always calls the same hooks, even if a document is added later.
let hasDocument = typeof document !== 'undefined';

let subscribe = () => () => {};
let getSnapshot = () => false;
// Also called during hydration, where there is a document even if it was added after this file loaded.
let getServerSnapshot = () => typeof document === 'undefined';

/**
 * Whether the component is being rendered to HTML on the server, where event handlers are never
 * attached, and effects never run. Unlike `useIsSSR`, this is false during hydration, so it
 * doesn't change while a component is mounted, and different hooks can be called depending on it.
 *
 * Other renderers without a document, such as React Native, can only be told apart in React 18 and
 * later, so this is always false before that.
 */
export function useIsServerRender(): boolean {
  return (
    !hasDocument &&
    typeof React['useSyncExternalStore'] === 'function' &&
    React['useSyncExternalStore'](subscribe, getSnapshot, getServerSnapshot)
  );
}

/** Used in place of event handlers during server rendering, so that the same props are present. */
export function noop(): void {}
