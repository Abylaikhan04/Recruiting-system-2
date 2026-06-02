import { useEffect, useState } from 'react'
import { Plus } from 'lucide-react'
import api from '../api'
import { HiringRequest, Department } from '../types'
import { Modal, PageHeader, Empty } from '../components/ui'
import { useAuth } from '../auth'

const statusBadge: Record<string, string> = {
  pending: 'bg-amber-100 text-amber-700',
  approved: 'bg-emerald-100 text-emerald-700',
  rejected: 'bg-rose-100 text-rose-700',
  in_progress: 'bg-brand-100 text-brand-700',
  closed: 'bg-slate-100 text-slate-500',
}
const statusLabel: Record<string, string> = {
  pending: 'На рассмотрении', approved: 'Одобрена', rejected: 'Отклонена',
  in_progress: 'В работе', closed: 'Закрыта',
}
const priorityBadge: Record<string, string> = {
  low: 'bg-slate-100 text-slate-500', normal: 'bg-sky-100 text-sky-700',
  high: 'bg-amber-100 text-amber-700', urgent: 'bg-rose-100 text-rose-700',
}
const priorityLabel: Record<string, string> = { low: 'Низкий', normal: 'Обычный', high: 'Высокий', urgent: 'Срочно' }

export default function HiringRequests() {
  const { user } = useAuth()
  const [requests, setRequests] = useState<HiringRequest[]>([])
  const [departments, setDepartments] = useState<Department[]>([])
  const [recruiters, setRecruiters] = useState<{ id: number; name: string }[]>([])
  const [showAdd, setShowAdd] = useState(false)
  const [form, setForm] = useState({ title: '', position: '', city: 'Алматы', headcount: 1, department_id: '', salary_range: '', priority: 'normal', requirements: '', description: '' })

  const canManage = user?.role === 'admin' || user?.role === 'recruiter'

  const load = () => api.get('/hiring-requests').then((r) => setRequests(r.data))
  useEffect(() => {
    load()
    api.get('/departments').then((r) => setDepartments(r.data))
    if (canManage) api.get('/recruiters').then((r) => setRecruiters(r.data))
  }, [])

  const create = async () => {
    await api.post('/hiring-requests', { ...form, department_id: form.department_id || null })
    setShowAdd(false)
    setForm({ title: '', position: '', city: 'Алматы', headcount: 1, department_id: '', salary_range: '', priority: 'normal', requirements: '', description: '' })
    load()
  }

  const update = async (r: HiringRequest, data: any) => {
    await api.put(`/hiring-requests/${r.id}`, data)
    load()
  }

  return (
    <div>
      <PageHeader
        title="Заявки на подбор"
        subtitle="Руководители подают заявку на нового работника — рекрутеры берут в работу"
        action={<button className="btn-primary" onClick={() => setShowAdd(true)}><Plus size={16} /> Подать заявку</button>}
      />

      {requests.length === 0 ? (
        <Empty text="Нет заявок" />
      ) : (
        <div className="space-y-3">
          {requests.map((r) => (
            <div key={r.id} className="card p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="font-semibold">{r.title}</h3>
                    <span className={`badge ${priorityBadge[r.priority]}`}>{priorityLabel[r.priority]}</span>
                  </div>
                  <div className="mt-1 text-sm text-slate-500">
                    {r.position} · {r.city} · {r.headcount} чел.{r.department ? ` · ${r.department.name}` : ''}
                  </div>
                  <div className="mt-1 text-xs text-slate-400">
                    Заказчик: {r.requester?.name ?? '—'}{r.recruiter ? ` · Рекрутер: ${r.recruiter.name}` : ''}
                    {r.salary_range ? ` · ${r.salary_range}` : ''}
                  </div>
                  {r.requirements && <p className="mt-2 text-sm text-slate-600">{r.requirements}</p>}
                </div>
                <span className={`badge ${statusBadge[r.status]}`}>{statusLabel[r.status]}</span>
              </div>

              {canManage && (
                <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3">
                  <select className="input w-auto" value={r.status} onChange={(e) => update(r, { status: e.target.value })}>
                    {Object.entries(statusLabel).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                  </select>
                  <select className="input w-auto" value={r.recruiter?.id ?? ''} onChange={(e) => update(r, { assigned_recruiter_id: e.target.value || null })}>
                    <option value="">Назначить рекрутера…</option>
                    {recruiters.map((rec) => <option key={rec.id} value={rec.id}>{rec.name}</option>)}
                  </select>
                  <span className="text-xs text-slate-400">При одобрении автоматически создаётся вакансия</span>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      <Modal open={showAdd} onClose={() => setShowAdd(false)} title="Заявка на нового работника">
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="sm:col-span-2"><label className="label">Название заявки *</label><input className="input" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="Нужен Web-разработчик" /></div>
          <div><label className="label">Должность *</label><input className="input" value={form.position} onChange={(e) => setForm({ ...form, position: e.target.value })} /></div>
          <div><label className="label">Кол-во</label><input type="number" min={1} className="input" value={form.headcount} onChange={(e) => setForm({ ...form, headcount: +e.target.value })} /></div>
          <div><label className="label">Город</label><input className="input" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} /></div>
          <div><label className="label">Подразделение</label><select className="input" value={form.department_id} onChange={(e) => setForm({ ...form, department_id: e.target.value })}><option value="">—</option>{departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}</select></div>
          <div><label className="label">Зарплата</label><input className="input" value={form.salary_range} onChange={(e) => setForm({ ...form, salary_range: e.target.value })} /></div>
          <div><label className="label">Приоритет</label><select className="input" value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value })}>{Object.entries(priorityLabel).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></div>
          <div className="sm:col-span-2"><label className="label">Требования</label><textarea className="input h-20" value={form.requirements} onChange={(e) => setForm({ ...form, requirements: e.target.value })} /></div>
        </div>
        <div className="mt-4 flex justify-end gap-2">
          <button className="btn-outline" onClick={() => setShowAdd(false)}>Отмена</button>
          <button className="btn-primary" disabled={!form.title || !form.position} onClick={create}>Отправить заявку</button>
        </div>
      </Modal>
    </div>
  )
}
