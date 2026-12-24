'use client';

import { useCallback, useSyncExternalStore } from 'react';

import {
    type EstimateState,
    followEstimate,
    getEstimateState,
} from '@/lib/difficulty/client';

const noEstimate = () => undefined;

/**
 * The stats service's estimate for a question, shared with every other part
 * of the page that asks the same one.
 *
 * @param body The question's request body; nothing asks nothing
 * @param isUrgent Asked before the requests already waiting
 * @returns Nothing before the service is asked
 */
export function useEstimate(
    body: string | undefined,
    isUrgent = false
): EstimateState | undefined {
    const follow = useCallback(
        (notify: () => void) =>
            body ? followEstimate(body, notify, isUrgent) : () => {},
        [body, isUrgent]
    );
    return useSyncExternalStore(
        follow,
        () => (body ? getEstimateState(body) : undefined),
        noEstimate
    );
}
