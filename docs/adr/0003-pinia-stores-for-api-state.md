# 0003. Use Pinia Stores as the API State Layer for Views

- Status: accepted
- Date: 2026-12-30

---

## Context

`unwreck-web` is moving from a single health-check smoke page to multiple data-driven views—repository dossiers, a repositories index, a homepage overview, and later service and admin screens. All of these views read from the typed `apiClient` generated from `unwreck-api`'s OpenAPI contract, and several of them need shared repository data, in-flight request cancellation on route changes, consistent loading and retry state, and straightforward unit testing.

Calling `apiClient` directly inside `.vue` view files keeps the first screen short, but quickly duplicates fetch orchestration, error-to-retry mapping, `AbortController` lifecycles, and caching across views. We need a clear boundary between presentation components and backend API communication.

---

## Options Considered

1. **Pinia setup stores (`src/stores/`) as the API state layer for views**:
    - _Pros:_ Keeps views focused on routing and presentation rather than HTTP status codes, cancellation, and caching. Setup stores (`defineStore("...", () => { ... })`) mirror Vue 3's Composition API, keep internal helpers like `AbortController` and `Map` caches private outside reactive state, integrate with Vue DevTools, and isolate cleanly in Vitest via `setActivePinia(createPinia())`. Pinia also fits naturally with upcoming client-wide state (such as viewer preferences and admin session state).
    - _Cons:_ Adds `pinia` as a runtime dependency and introduces a small indirection layer between a view and `apiClient`. Consumers must remember to use `storeToRefs()` when destructuring reactive state from a store.
2. **Direct `apiClient` calls inside each view component**:
    - _Pros:_ Zero extra dependency and no extra store files for simple one-off endpoints.
    - _Cons:_ Mixes HTTP orchestration, error handling, and request cancellation into `.vue` files, makes cross-view data reuse awkward, and forces component mounting just to test API error and race-condition logic.
3. **Custom module-level singleton composables without Pinia**:
    - _Pros:_ Avoids adding Pinia while still pulling fetch logic out of views.
    - _Cons:_ Requires manual reset helpers for every module-level singleton in tests, offers no Vue DevTools store inspection, and duplicates what Pinia already provides once global client stores are needed.
4. **Dedicated async cache library (such as TanStack Query for Vue)**:
    - _Pros:_ Built-in stale-while-revalidate caching, background refetching, deduplication, and retries out of the box.
    - _Cons:_ Heavier dependency and mental model than a read-mostly personal engineering hub needs, where GitHub data only syncs periodically and simple in-memory caching with an explicit force-refresh flag is enough.

---

## Decision

We will adopt Pinia and route backend `apiClient` calls for views through dedicated Pinia setup stores under `src/stores/` (starting with `src/stores/repositoryStore.ts`), registered once in `src/main.ts` with `createPinia()`.

Views call store actions (such as `loadDossier` and `abortDossierLoad`) and read reactive state (`isLoading`, `dossier`, `errorMessage`, `canRetry`) rather than calling `apiClient` directly. Request cancellation (`AbortController`) and in-memory lookup caches (`Map`) live privately inside each store closure so they stay out of Vue's reactivity proxy and can be verified directly in colocated Vitest store specs using `setActivePinia(createPinia())`. Lightweight UI-only singletons that never talk to the backend (such as `useTheme` and `useToast`) remain plain Vue composables under `src/composables/`.

---

## Consequences

- **What gets easier:** View components stay short and focused on layout, API state transitions and stale-request aborts are unit tested without mounting views, navigating back to a previously visited repository is instant via the in-memory cache, and future views share one predictable data-fetching convention.
- **What gets harder:** Adding a new backend-backed view requires adding or extending a store alongside the view, and long-lived tabs hold fetched dossiers in memory until reloaded or explicitly refreshed with `force = true`.
- **When to revisit:** If `unwreck-web` ever needs fine-grained cache invalidation, optimistic mutations, or background polling across many endpoints (where a dedicated query cache library would pay for itself), or if server-side rendering is introduced.
