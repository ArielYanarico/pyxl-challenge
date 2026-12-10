import { useMutation, useQueryClient } from '@tanstack/react-query';
import {
  createManualDraft,
  intakeWithAi,
  type IntakeAiPayload,
  type ManualDraftPayload,
} from '../api/vendors';

export function useIntake(userId: string | null) {
  const queryClient = useQueryClient();

  const aiMutation = useMutation({
    mutationFn: (payload: IntakeAiPayload) => {
      if (!userId) throw new Error('Select a demo session first');
      return intakeWithAi(userId, payload);
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['vendors'] });
    },
  });

  const manualMutation = useMutation({
    mutationFn: (payload: ManualDraftPayload) => {
      if (!userId) throw new Error('Select a demo session first');
      return createManualDraft(userId, payload);
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['vendors'] });
    },
  });

  return { aiMutation, manualMutation };
}
