import { useEffect, useState } from 'react'
import { Plus, MapPin, Clock, Trash2 } from 'lucide-react'
import api from '../api'
import { Meeting } from '../types'
import { Modal, PageHeader, Empty } from '../components/ui'

function timeUntil(iso: string): string | null {
  const diff = new Date(iso).getTime() - Date.now()
  if (diff < -3600000) return null
  if (diff < 0) return 'идёт сейчас'
  const min = Math.round(diff / 60000)
  if (min < 60) return `через ${min} мин`
  const h = Math.floor(min / 60)
  if (h < 24) return `через ${h} ч ${min % 60} мин`
  return `через ${Math.round(h / 24)} дн`
}

export default function Meetings() {
  const [meetings, setMeetings] = useState<Meeting[]>([])
  const [show, setShow] = useState(false)
  const [form, setForm] = useState({ title: '', starts_at: '', duration_min: 30, location: '' })

  const load = () => api.get('/meetings').then((r) => setMeetings(r.data))
  useEffect(() => { load() }, [])

  const create = async () => {
    await api.post('/meetings', form)
    setShow(false)
    setForm({ title: '', starts_at: '', duration_min: 30, location: '' })
    load()
  }
  const remove = async (id: number) => {
    if (!confirm('Удалить встречу?')) return
    await api.delete(`/meetings/${id}`)
    load()
  }

  return (
    <div>
      <PageHeader
        title="Встречи"
        subtitle="Добавляйте интервью и встречи — система напомнит, сколько времени осталось"
        action={<button className="btn-primary" onClick={() => setShow(true)}><Plus size={16} /> Встреча</button>}
      />

      {meetings.length === 0 ? (
        <Empty text="Нет запланированных встреч" />
      ) : (
        <div className="space-y-3">
          {meetings.map((m) => {
            const left = timeUntil(m.starts_at)
            return (
              <div key={m.id} className="card flex items-center justify-between p-4">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-medium">{m.title}</span>
                    {left && <span className="badge bg-brand-50 text-brand-700"><Clock size={12} className="mr-1" /> {left}</span>}
                  </div>
                  <div className="mt-1 text-sm text-slate-500">
                    {new Date(m.starts_at).toLocaleString('ru-RU', { dateStyle: 'medium', timeStyle: 'short' })} · {m.duration_min} мин
                    {m.location && <span className="ml-1 inline-flex items-center gap-1"><MapPin size={13} /> {m.location}</span>}
                  </div>
                  {m.candidate && <div className="mt-0.5 text-xs text-slate-400">Кандидат: {m.candidate.full_name}</div>}
                </div>
                <button className="btn-ghost p-2 text-slate-400 hover:text-rose-600" onClick={() => remove(m.id)}><Trash2 size={16} /></button>
              </div>
            )
          })}
        </div>
      )}

      <Modal open={show} onClose={() => setShow(false)} title="Новая встреча">
        <div className="grid gap-3">
          <div><label className="label">Название *</label><input className="input" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="Техинтервью с кандидатом" /></div>
          <div className="grid grid-cols-2 gap-3">
            <div><label className="label">Дата и время *</label><input type="datetime-local" className="input" value={form.starts_at} onChange={(e) => setForm({ ...form, starts_at: e.target.value })} /></div>
            <div><label className="label">Длительность (мин)</label><input type="number" min={5} className="input" value={form.duration_min} onChange={(e) => setForm({ ...form, duration_min: +e.target.value })} /></div>
          </div>
          <div><label className="label">Место / ссылка</label><input className="input" value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} placeholder="Zoom / Офис, Казыбаева 20" /></div>
        </div>
        <div className="mt-4 flex justify-end gap-2">
          <button className="btn-outline" onClick={() => setShow(false)}>Отмена</button>
          <button className="btn-primary" disabled={!form.title || !form.starts_at} onClick={create}>Создать</button>
        </div>
      </Modal>
    </div>
  )
}
