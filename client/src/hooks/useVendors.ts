import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  approveVendor,
  getVendorDetail,
  listApprovedVendors,
  listVendors,
  reviewVendor,
  verifyCredential,
} from '../api/vendors';

export function useVendorsList(userId: string | null) {
  return useQuery({
    queryKey: ['vendors', 'list', userId],
    queryFn: () => listVendors(userId!),
    enabled: Boolean(userId),
  });
}

export function useApprovedVendors(userId: string | null, isStaff: boolean) {
  return useQuery({
    queryKey: ['vendors', 'approved', userId],
    queryFn: () => listApprovedVendors(userId!),
    enabled: Boolean(userId) && isStaff,
  });
}

export function useVendorDetail(userId: string | null, id: string | undefined) {
  return useQuery({
    queryKey: ['vendors', 'detail', userId, id],
    queryFn: () => getVendorDetail(userId!, id!),
    enabled: Boolean(userId) && Boolean(id),
  });
}

export function useVendorActions(userId: string | null, recordId: string) {
  const qc = useQueryClient();
  const invalidate = () => qc.invalidateQueries({ queryKey: ['vendors'] });

  const reviewMutation = useMutation({
    mutationFn: (body: Record<string, unknown>) =>
      reviewVendor(userId!, recordId, body),
    onSuccess: invalidate,
  });

  const verifyMutation = useMutation({
    mutationFn: (p: { credId: string; status: 'verified' | 'rejected' }) =>
      verifyCredential(userId!, recordId, p.credId, p.status),
    onSuccess: invalidate,
  });

  const approveMutation = useMutation({
    mutationFn: () => approveVendor(userId!, recordId),
    onSuccess: invalidate,
  });

  return { reviewMutation, verifyMutation, approveMutation };
}
