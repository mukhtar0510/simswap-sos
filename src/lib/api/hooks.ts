"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import * as api from "./client";
import type { IncidentDetail, RecoveryAction } from "@/types/domain";
import type {
  CreateComplaintRequest,
  CreateDependencyRequest,
  CreateEventRequest,
  CreateIncidentRequest,
  ReviewFactRequest,
  UpdateActionRequest,
  UpdateComplaintRequest,
  UpdateDependencyRequest,
  UpdateIncidentRequest,
  UpdateProfileRequest,
} from "@/types/api";

export const qk = {
  incidents: ["incidents"] as const,
  incident: (id: string) => ["incident", id] as const,
  sources: (q: string) => ["sources", q] as const,
  session: ["session"] as const,
  profile: ["profile"] as const,
};

export function useIncidents() {
  return useQuery({ queryKey: qk.incidents, queryFn: api.listIncidents });
}
export function useIncident(id: string) {
  return useQuery({ queryKey: qk.incident(id), queryFn: () => api.getIncident(id) });
}
export function useSources(q: string) {
  return useQuery({ queryKey: qk.sources(q), queryFn: () => api.listSources(q) });
}

export function useProfile() {
  return useQuery({ queryKey: qk.profile, queryFn: api.getProfile, staleTime: 60_000 });
}
export function useUpdateProfile() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: UpdateProfileRequest) => api.updateProfile(body),
    onSuccess: (profile) => {
      qc.setQueryData(qk.profile, profile);
      return qc.invalidateQueries({ queryKey: qk.session });
    },
  });
}
export function useDeleteAccount() {
  return useMutation({ mutationFn: () => api.deleteAccount() });
}

function useRefresh(id: string) {
  const qc = useQueryClient();
  return () =>
    Promise.all([
      qc.invalidateQueries({ queryKey: qk.incident(id) }),
      qc.invalidateQueries({ queryKey: qk.incidents }),
    ]);
}

export function useCreateIncident() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (b: CreateIncidentRequest) => api.createIncident(b),
    onSuccess: () => qc.invalidateQueries({ queryKey: qk.incidents }),
  });
}
export function useUpdateIncident(id: string) {
  const refresh = useRefresh(id);
  return useMutation({ mutationFn: (b: UpdateIncidentRequest) => api.updateIncident(id, b), onSettled: refresh });
}
export function useAnalyze(id: string) {
  const refresh = useRefresh(id);
  return useMutation({ mutationFn: () => api.analyzeIncident(id), onSettled: refresh });
}
export function useReviewFact(id: string) {
  const refresh = useRefresh(id);
  return useMutation({
    mutationFn: (v: { factId: string; body: ReviewFactRequest }) => api.reviewFact(id, v.factId, v.body),
    onSettled: refresh,
  });
}
export function useDeleteEvidence(id: string) {
  const refresh = useRefresh(id);
  return useMutation({ mutationFn: (evidenceId: string) => api.deleteEvidence(id, evidenceId), onSettled: refresh });
}
export function useCreateEvent(id: string) {
  const refresh = useRefresh(id);
  return useMutation({ mutationFn: (b: CreateEventRequest) => api.createEvent(id, b), onSettled: refresh });
}
export function useGeneratePlan(id: string) {
  const refresh = useRefresh(id);
  return useMutation({ mutationFn: () => api.generateRecoveryPlan(id), onSettled: refresh });
}
/** Optimistic: the status select updates immediately, then the API persists it. */
export function useUpdateAction(id: string) {
  const qc = useQueryClient();
  const refresh = useRefresh(id);
  return useMutation({
    mutationFn: (v: { actionId: string; body: UpdateActionRequest }) => api.updateAction(id, v.actionId, v.body),
    onMutate: async (v) => {
      await qc.cancelQueries({ queryKey: qk.incident(id) });
      const prev = qc.getQueryData<IncidentDetail>(qk.incident(id));
      if (prev) {
        qc.setQueryData<IncidentDetail>(qk.incident(id), {
          ...prev,
          actions: prev.actions.map(
            (a): RecoveryAction =>
              a.id === v.actionId
                ? {
                    ...a,
                    ...(v.body.status ? { status: v.body.status } : {}),
                    ...(v.body.notes !== undefined ? { notes: v.body.notes } : {}),
                  }
                : a,
          ),
        });
      }
      return { prev };
    },
    onError: (_e, _v, ctx) => {
      if (ctx?.prev) qc.setQueryData(qk.incident(id), ctx.prev);
    },
    onSettled: refresh,
  });
}
export function useCreateDependency(id: string) {
  const refresh = useRefresh(id);
  return useMutation({ mutationFn: (b: CreateDependencyRequest) => api.createDependency(id, b), onSettled: refresh });
}
export function useUpdateDependency(id: string) {
  const refresh = useRefresh(id);
  return useMutation({
    mutationFn: (v: { depId: string; body: UpdateDependencyRequest }) => api.updateDependency(id, v.depId, v.body),
    onSettled: refresh,
  });
}
export function useDeleteDependency(id: string) {
  const refresh = useRefresh(id);
  return useMutation({ mutationFn: (depId: string) => api.deleteDependency(id, depId), onSettled: refresh });
}
export function useCreateComplaint(id: string) {
  const refresh = useRefresh(id);
  return useMutation({ mutationFn: (b: CreateComplaintRequest) => api.createComplaint(id, b), onSettled: refresh });
}
export function useUpdateComplaint(id: string) {
  const refresh = useRefresh(id);
  return useMutation({
    mutationFn: (v: { complaintId: string; body: UpdateComplaintRequest }) => api.updateComplaint(id, v.complaintId, v.body),
    onSettled: refresh,
  });
}
