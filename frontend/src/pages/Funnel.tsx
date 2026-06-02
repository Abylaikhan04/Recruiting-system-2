import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import api from '../api'
import { Candidate, STAGES, Stage } from '../types'
import { PageHeader } from '../components/ui'

export default function Funnel() {
  const [candidates, setCandidates] = useState<Candidate[]>([])
  const [dragId, setDragId] = useState<number | null>(null)

  const load = () => {
    api.get('/candidates', { params: { per_page: 500 } }).then((r) => setCandidates(r.data.data))
  }
  useEffect(load, [])

  const move = async (id: number, stage: Stage) => {
    setCandidates((cs) => cs.map((c) => (c.id === id ? { ...c, stage } : c)))
    await api.put(`/candidates/${id}`, { stage })
  }

  return (
    <div>
      <PageHeader title="Воронка подбора" subtitle="Перетащите карточку кандидата между этапами" />
      <div className="flex gap-4 overflow-x-auto pb-4">
        {STAGES.map((s) => {
          const items = candidates.filter((c) => c.stage === s.value)
          return (
            <div
              key={s.value}
              className="w-72 flex-shrink-0"
              onDragOver={(e) => e.preventDefault()}
              onDrop={() => { if (dragId) move(dragId, s.value); setDragId(null) }}
            >
              <div className="mb-2 flex items-center justify-between px-1">
                <span className="text-sm font-medium text-slate-700">{s.label}</span>
                <span className={`badge ${s.color}`}>{items.length}</span>
              </div>
              <div className="space-y-2 rounded-xl bg-slate-100/70 p-2 min-h-[120px]">
                {items.map((c) => (
                  <div
                    key={c.id}
                    draggable
                    onDragStart={() => setDragId(c.id)}
                    className="card cursor-grab p-3 active:cursor-grabbing"
                  >
                    <Link to={`/candidates/${c.id}`} className="text-sm font-medium hover:text-brand-600">{c.full_name}</Link>
                    <div className="mt-0.5 text-xs text-slate-400">{c.position}</div>
                    <div className="mt-1 flex items-center justify-between">
                      <span className="text-xs text-slate-400">{c.city}</span>
                      {c.latest_analysis && <span className="badge bg-emerald-50 text-emerald-700">ИИ {c.latest_analysis.score}</span>}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
