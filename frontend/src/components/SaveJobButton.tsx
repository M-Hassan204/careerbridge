import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Bookmark, LoaderCircle } from 'lucide-react'
import { seekerApi } from '@/api/seeker'
import { ApiError } from '@/api/client'
import { useAuth } from '@/features/auth/useAuth'
import { useLanguage } from '@/i18n/useLanguage'

export function SaveJobButton({ jobId, isSaved, onRemoved }: { jobId: string; isSaved: boolean; onRemoved?: () => void }) {
  const { user } = useAuth()
  const { t } = useLanguage()
  const client = useQueryClient()
  const mutation = useMutation({
    mutationFn: () => isSaved ? seekerApi.removeSavedJob(jobId) : seekerApi.saveJob(jobId),
    onSuccess: async () => {
      await Promise.all([
        client.invalidateQueries({ queryKey: ['public-jobs'] }),
        client.invalidateQueries({ queryKey: ['job'] }),
        client.invalidateQueries({ queryKey: ['seeker-recommendations'] }),
        client.invalidateQueries({ queryKey: ['seeker-saved-jobs'] }),
      ])
      if (isSaved) onRemoved?.()
    },
  })

  if (!user?.roles.includes('JobSeeker')) return null
  const label = isSaved ? t('removeFromSaved') : t('saveJob')
  const errorMessage = mutation.error instanceof ApiError
    ? mutation.error.message
    : t('saveJobError')

  return <span className="save-job-control">
    <button className="save-job-button" type="button" aria-label={label} aria-pressed={isSaved} aria-busy={mutation.isPending} title={label} disabled={mutation.isPending}
      onClick={() => mutation.mutate()}>
      {mutation.isPending ? <LoaderCircle className="spin" size={16} aria-hidden="true" /> : <Bookmark size={16} fill={isSaved ? 'currentColor' : 'none'} aria-hidden="true" />}
      <span>{isSaved ? t('savedJob') : t('saveJob')}</span>
    </button>
    {mutation.isError && <span className="save-job-error" role="alert">{errorMessage}</span>}
  </span>
}
