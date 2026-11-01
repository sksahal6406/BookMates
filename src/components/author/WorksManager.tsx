'use client'

import { useState } from 'react'
import { ArrowDown, ArrowUp, Pencil, Plus, Trash2 } from 'lucide-react'
import type { Work } from '@prisma/client'
import { WORK_TYPE_LABELS } from '@/lib/authors/options'
import { useCreateWork, useDeleteWork, useReorderWorks, useUpdateWork } from '@/lib/authors/use-author'
import { WorkForm } from './WorkForm'

export function WorksManager({ works }: { works: Work[] }) {
  const [adding, setAdding] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const createWork = useCreateWork()
  const updateWork = useUpdateWork()
  const deleteWork = useDeleteWork()
  const reorderWorks = useReorderWorks()

  function move(index: number, direction: -1 | 1) {
    const target = index + direction
    if (target < 0 || target >= works.length) return
    const ids = works.map((w) => w.id)
    ;[ids[index], ids[target]] = [ids[target], ids[index]]
    reorderWorks.mutate(ids)
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="font-display text-xl font-semibold text-foreground">Works</h2>
        {!adding && (
          <button
            type="button"
            onClick={() => setAdding(true)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-3 py-1.5 text-sm font-medium text-primary-foreground hover:bg-accent"
          >
            <Plus className="h-4 w-4" aria-hidden />
            Add work
          </button>
        )}
      </div>

      {adding && (
        <WorkForm
          submitting={createWork.isPending}
          onCancel={() => setAdding(false)}
          onSubmit={(formData) =>
            createWork.mutate(formData, { onSuccess: () => setAdding(false) })
          }
        />
      )}

      {works.length === 0 && !adding ? (
        <p className="text-sm text-muted-foreground">No works added yet.</p>
      ) : (
        <div className="space-y-3">
          {works.map((work, index) =>
            editingId === work.id ? (
              <WorkForm
                key={work.id}
                initial={work}
                submitting={updateWork.isPending}
                onCancel={() => setEditingId(null)}
                onSubmit={(formData) =>
                  updateWork.mutate({ id: work.id, formData }, { onSuccess: () => setEditingId(null) })
                }
              />
            ) : (
              <div
                key={work.id}
                className="flex items-start justify-between gap-3 rounded-xl border border-border bg-card p-4"
              >
                <div className="min-w-0">
                  <p className="text-xs uppercase tracking-wide text-muted-foreground">
                    {WORK_TYPE_LABELS[work.type]} {work.year ? `· ${work.year}` : ''}
                  </p>
                  <h3 className="font-display text-base font-semibold text-foreground">{work.title}</h3>
                  {work.description && (
                    <p className="mt-1 text-sm text-muted-foreground">{work.description}</p>
                  )}
                </div>
                <div className="flex shrink-0 items-center gap-1">
                  <button
                    type="button"
                    onClick={() => move(index, -1)}
                    disabled={index === 0}
                    aria-label="Move up"
                    className="rounded-lg p-1.5 text-muted-foreground hover:bg-muted disabled:opacity-30"
                  >
                    <ArrowUp className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => move(index, 1)}
                    disabled={index === works.length - 1}
                    aria-label="Move down"
                    className="rounded-lg p-1.5 text-muted-foreground hover:bg-muted disabled:opacity-30"
                  >
                    <ArrowDown className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditingId(work.id)}
                    aria-label="Edit"
                    className="rounded-lg p-1.5 text-muted-foreground hover:bg-muted"
                  >
                    <Pencil className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteWork.mutate(work.id)}
                    aria-label="Remove"
                    className="rounded-lg p-1.5 text-muted-foreground hover:bg-muted"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            )
          )}
        </div>
      )}
    </div>
  )
}
