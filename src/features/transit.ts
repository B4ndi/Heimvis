import { FunctionsHttpError } from '@supabase/supabase-js';
import { useQuery } from '@tanstack/react-query';

import { supabase } from '@/lib/supabase';
import { schemas } from '@/lib/validation';

import type { RouteResult } from '../../supabase/functions/transit-route/entur';

// The response shape is defined once, next to the Edge Function that builds it.
export type { Leg, Mode, RouteResult, Trip } from '../../supabase/functions/transit-route/entur';

/** Error codes the transit-route function returns that the screen explains. */
export type TransitErrorCode = 'no_origin' | 'origin_not_found' | 'destination_not_found' | 'upstream' | 'rate_limited';
const KNOWN: TransitErrorCode[] = ['no_origin', 'origin_not_found', 'destination_not_found', 'upstream', 'rate_limited'];

export class TransitError extends Error {
  constructor(public readonly code: TransitErrorCode) {
    super(code);
    this.name = 'TransitError';
  }
}

/**
 * Trips to an event's location. The app only sends the event id (and a start
 * address if the user typed one); the server reads the destination and the
 * household address through RLS and asks Entur. `from` empty = household address.
 */
export function useTransitRoute(eventId: string | undefined, from: string) {
  const start = schemas.homeAddress.parse(from);
  return useQuery({
    queryKey: ['transit', eventId, start],
    enabled: !!eventId,
    staleTime: 2 * 60_000, // departures change; don't hold on to them long
    gcTime: 5 * 60_000,
    retry: false,
    queryFn: async () => {
      const { data, error } = await supabase.functions.invoke<RouteResult>('transit-route', {
        method: 'POST',
        body: start ? { event_id: eventId, from: start } : { event_id: eventId },
      });
      if (error instanceof FunctionsHttpError) {
        const body = (await (error.context as Response).json().catch(() => null)) as { error?: string } | null;
        const code = body?.error as TransitErrorCode | undefined;
        if (code && KNOWN.includes(code)) throw new TransitError(code);
      }
      if (error) throw error;
      return data!;
    },
  });
}
