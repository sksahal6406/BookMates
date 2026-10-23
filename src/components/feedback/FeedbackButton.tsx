'use client'

import { useState } from 'react'
import { usePathname } from 'next/navigation'
import { MessageSquarePlus, X } from 'lucide-react'
import { useSubmitFeedback } from '@/lib/feedback/use-submit-feedback'
import { MAX_IMAGE_BYTES } from '@/lib/uploads/constants'

type FeedbackType = 'bug' | 'suggestion' | 'other'

const TYPE_OPTIONS: { value: FeedbackType; label: string }[] = [
  { value: 'bug', label: 'Report a bug' },
  { value: 'suggestion', label: 'Suggestion' },
  { value: 'other', label: 'Something else' },
]

const inputClass =
  'w-full rounded-lg border border-border bg-card px-3 py-2 text-sm text-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-ring/30'

const chipClass = (active: boolean) =>
  `rounded-full border px-3 py-1.5 text-sm transition-colors ${
    active
      ? 'border-primary bg-primary/10 text-primary'
      : 'border-border bg-card text-muted-foreground hover:text-foreground'
  }`

export function FeedbackButton() {
  const pathname = usePathname()
  const [open, setOpen] = useState(false)
  const [type, setType] = useState<FeedbackType>('bug')
  const [message, setMessage] = useState('')
  const [screenshot, setScreenshot] = useState<File | null>(null)
  const [fileError, setFileError] = useState<string | null>(null)
  const submitFeedback = useSubmitFeedback()

  function reset() {
    setType('bug')
    setMessage('')
    setScreenshot(null)
    setFileError(null)
    submitFeedback.reset()
  }

  function close() {
    setOpen(false)
    reset()
  }

  function handleFilePicked(file: File | undefined) {
    if (!file) return
    if (file.size > MAX_IMAGE_BYTES) {
      setFileError(`Screenshot must be ${MAX_IMAGE_BYTES / (1024 * 1024)} MB or smaller.`)
      return
    }
    setFileError(null)
    setScreenshot(file)
  }

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault()
    if (!message.trim()) return

    const formData = new FormData()
    formData.set('type', type)
    formData.set('message', message.trim())
    formData.set('pageUrl', pathname)
    if (screenshot) formData.set('screenshot', screenshot)

    submitFeedback.mutate(formData, {
      onSuccess: () => {
        setTimeout(close, 1200)
      },
    })
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="fixed bottom-5 right-5 z-40 flex items-center gap-2 rounded-full bg-primary px-4 py-3 text-sm font-medium text-primary-foreground shadow-lg transition-colors hover:bg-accent"
      >
        <MessageSquarePlus className="h-4 w-4" aria-hidden />
        Feedback
      </button>

      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-ink/50" onClick={close} />

          <div className="relative w-full max-w-md overflow-hidden rounded-2xl border border-border bg-card shadow-xl">
            <div className="flex items-center justify-between border-b border-border px-5 py-3">
              <h2 className="font-display text-lg font-semibold">Send feedback</h2>
              <button
                type="button"
                onClick={close}
                aria-label="Close"
                className="rounded-lg p-1.5 text-muted-foreground hover:bg-muted"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {submitFeedback.isSuccess ? (
              <p className="px-5 py-10 text-center text-sm text-foreground">
                Thanks — we got it.
              </p>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4 px-5 py-4">
                <div className="flex flex-wrap gap-2">
                  {TYPE_OPTIONS.map((option) => (
                    <button
                      key={option.value}
                      type="button"
                      onClick={() => setType(option.value)}
                      aria-pressed={type === option.value}
                      className={chipClass(type === option.value)}
                    >
                      {option.label}
                    </button>
                  ))}
                </div>

                <label className="block">
                  <span className="mb-1 block text-xs font-medium text-muted-foreground">
                    What&apos;s going on?
                  </span>
                  <textarea
                    className={inputClass}
                    rows={4}
                    maxLength={2000}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="The more detail, the easier it is for us to fix or build."
                    required
                  />
                </label>

                <div>
                  <span className="mb-1 block text-xs font-medium text-muted-foreground">
                    Screenshot (optional)
                  </span>
                  {screenshot ? (
                    <div className="relative inline-block h-20 w-20 overflow-hidden rounded-lg border border-border">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={URL.createObjectURL(screenshot)}
                        alt=""
                        className="h-full w-full object-cover"
                      />
                      <button
                        type="button"
                        onClick={() => setScreenshot(null)}
                        aria-label="Remove screenshot"
                        className="absolute right-0.5 top-0.5 rounded-full bg-card/90 p-0.5"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </div>
                  ) : (
                    <label className="flex h-20 w-20 cursor-pointer items-center justify-center rounded-lg border border-dashed border-border text-xs text-muted-foreground hover:border-primary hover:text-primary">
                      Attach
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => {
                          handleFilePicked(e.target.files?.[0])
                          e.target.value = ''
                        }}
                      />
                    </label>
                  )}
                  {fileError && <p className="mt-1 text-xs text-accent">{fileError}</p>}
                </div>

                {submitFeedback.isError && (
                  <p className="text-sm text-accent">{(submitFeedback.error as Error).message}</p>
                )}

                <button
                  type="submit"
                  disabled={submitFeedback.isPending || !message.trim()}
                  className="w-full rounded-lg bg-primary px-4 py-2.5 text-sm font-medium text-primary-foreground transition-colors hover:bg-accent disabled:opacity-50"
                >
                  {submitFeedback.isPending ? 'Sending…' : 'Send feedback'}
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </>
  )
}
