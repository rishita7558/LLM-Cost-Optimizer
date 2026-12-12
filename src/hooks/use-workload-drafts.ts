"use client";

import { useCallback, useEffect, useState } from "react";
import { z } from "zod";
import { workloadLineSchema } from "@/lib/validation/workload";
import type { WorkloadFormInput, WorkloadLine } from "@/types/workload";

const STORAGE_KEY = "meterline:workload-drafts:v1";

const storedDraftsSchema = z.array(workloadLineSchema);

function generateId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `wl_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
}

/**
 * Persists non-sensitive workload draft configurations in localStorage.
 * Never stores API keys, emails, or lead information.
 */
export function useWorkloadDrafts() {
  const [workloads, setWorkloads] = useState<WorkloadLine[]>([]);
  const [isHydrated, setIsHydrated] = useState(false);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as unknown;
        const validated = storedDraftsSchema.safeParse(parsed);
        if (validated.success) {
          setWorkloads(validated.data);
        } else {
          // Clear corrupted or outdated draft schema rather than crashing UI
          window.localStorage.removeItem(STORAGE_KEY);
        }
      }
    } catch {
      // Ignore storage access errors (e.g. private browsing restrictions)
    } finally {
      setIsHydrated(true);
    }
  }, []);

  useEffect(() => {
    if (!isHydrated) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(workloads));
    } catch {
      // Ignore quota/storage errors gracefully
    }
  }, [workloads, isHydrated]);

  const addWorkload = useCallback((input: WorkloadFormInput) => {
    const newLine: WorkloadLine = {
      ...input,
      id: generateId(),
      updatedAt: new Date().toISOString(),
    };
    setWorkloads((prev) => [newLine, ...prev]);
    return newLine;
  }, []);

  const updateWorkload = useCallback((id: string, input: WorkloadFormInput) => {
    setWorkloads((prev) =>
      prev.map((item) =>
        item.id === id
          ? {
              ...input,
              id,
              updatedAt: new Date().toISOString(),
            }
          : item
      )
    );
  }, []);

  const deleteWorkload = useCallback((id: string) => {
    setWorkloads((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const clearWorkloads = useCallback(() => {
    setWorkloads([]);
  }, []);

  const replaceWorkloads = useCallback((items: WorkloadFormInput[]) => {
    const now = new Date().toISOString();
    setWorkloads(
      items.map((item) => ({
        ...item,
        id: generateId(),
        updatedAt: now,
      }))
    );
  }, []);

  return {
    workloads,
    isHydrated,
    addWorkload,
    updateWorkload,
    deleteWorkload,
    clearWorkloads,
    replaceWorkloads,
  };
}
