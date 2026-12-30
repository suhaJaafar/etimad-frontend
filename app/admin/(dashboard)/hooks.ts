"use client";

import { useCallback, useEffect, useState } from "react";
import { ApiError } from "@/lib/api";

function asApiError(caught: unknown): ApiError {
  return caught instanceof ApiError ? caught : new ApiError(0, "حدث خطأ غير متوقع.");
}

/** Loads something of the API once `enabled`, and again on `reload`. `load` must be stable, such as `api.roles`:
 * another one loads again. */
export function useLoad<T>(load: () => Promise<T>, enabled = true) {
  const [data, setData] = useState<T | null>(null);
  const [failure, setFailure] = useState<ApiError | null>(null);
  const [version, setVersion] = useState(0);

  useEffect(() => {
    if (!enabled) return;

    let cancelled = false;

    load()
      .then((loaded) => {
        if (cancelled) return;
        setData(loaded);
        setFailure(null);
      })
      .catch((caught: unknown) => {
        if (!cancelled) setFailure(asApiError(caught));
      });

    return () => {
      cancelled = true;
    };
  }, [load, enabled, version]);

  const reload = useCallback(() => setVersion((current) => current + 1), []);

  return { data, error: failure?.message ?? null, failure, reload };
}

/** Sends a change, keeping its error to show in the form. `done` runs only when it succeeds. */
export function useSubmit() {
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<ApiError | null>(null);

  async function submit(send: () => Promise<unknown>, done: () => void) {
    setSubmitting(true);
    setError(null);

    try {
      await send();
      done();
    } catch (caught) {
      setError(asApiError(caught));
    } finally {
      setSubmitting(false);
    }
  }

  return { submitting, error, submit };
}
