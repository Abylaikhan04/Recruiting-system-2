import { useEffect, useState } from 'react'
import { Plus, MapPin, Clock, Trash2, List, Calendar } from 'lucide-react'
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

function CalendarView({ meetings, onDelete }: { meetings: Meeting[]; onDelete: (id: number) => void }) {
  const today = new Date()
  const [year, setYear] = useState(today.getFullYear())
  const [month, setMonth] = useState(today.getMonth())

  const firstDay = new Date(year, month, 1)
  const lastDay = new Date(year, month + 1, 0)
  const startDow = (firstDay.getDay() + 6) % 7 // Mon=0
  const totalCells = startDow + lastDay.getDate()
  const weeks = Math.ceil(totalCells / 7)

  const byDay: Record<number, Meeting[]> = {}
  meetings.forEach((m) => {
    const d = new Date(m.starts_at)
    if (d.getFullYear() === year && d.getMonth() === month) {
      const day = d.getDate()
      if (!byDay[day]) byDay[day] = []
      byDay[day].push(m)
    }
  })

  const monthNames = ['Январь','Февраль','Март','Апрель','Май','Июнь','Июль','Август','Сентябрь','Октябрь','Ноябрь','Декабрь']
  const dayNames = ['Пн','Вт','Ср','Чт','Пт','Сб','Вс']

  const prev = () => { if (month === 0) { setYear(y => y - 1); setMonth(11) } else setMonth(m => m - 1) }
  const next = () => { if (month === 11) { setYear(y => y + 1); setMonth(0) } else setMonth(m => m + 1) }

  return (
    <div className="card overflow-hidden">
      <div className="flex items-center justify-between px-4 py-3 border-b border-slate-200">
        <button className="btn-ghost px-3 py-1" onClick={prev}>‹</button>
        <span className="font-semibold">{monthNames[month]} {year}</span>
        <button className="btn-ghost px-3 py-1" onClick={next}>›</button>
      </div>
      <div className="grid grid-cols-7 text-center text-xs font-medium text-slate-400 border-b border-slate-100">
        {dayNames.map((d) => <div key={d} className="py-2">{d}</div>)}
      </div>
      <div className="grid grid-cols-7">
        {Array.from({ length: weeks * 7 }).map((_, i) => {
          const dayNum = i - startDow + 1
          if (dayNum < 1 || dayNum > lastDay.getDate()) {
            return <div key={i} className="min-h-[80px] border-r border-b border-slate-100 bg-slate-50/50" />
          }
          const isToday = today.getDate() === dayNum && today.getMonth() === month && today.getFullYear() === year
          const dayMeetings = byDay[dayNum] ?? []
          return (
            <div key={i} className={`min-h-[80px] border-r border-b border-slate-100 p-1 ${isToday ? 'bg-brand-50' : ''}`}>
              <div className={`mb-1 text-xs font-medium text-right pr-1 ${isToday ? 'text-brand-600' : 'text-slate-500'}`}>{dayNum}</div>
              {dayMeetings.map((m) => (
                <div key={m.id} className="mb-1 rounded bg-brand-100 px-1.5 py-0.5 text-[11px] text-brand-800 leading-tight flex items-center justify-between gap-1 group">
                  <span className="truncate">{new Date(m.starts_at).toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' })} {m.title}</span>
                  <button className="hidden group-hover:block text-rose-500 shrink-0" onClick={() => onDelete(m.id)}>×</button>
                </div>
              ))}
            </div>
          )
        })}
      </div>
    </div>
  )
}

export default function Meetings() {
  const [meetings, setMeetings] = useState<Meeting[]>([])
  const [show, setShow] = useState(false)
  const [view, setView] = useState<'list' | 'calendar'>('list')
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
        action={
          <div className="flex gap-2">
            <div className="flex rounded-lg border border-slate-200 overflow-hidden">
              <button className={`px-3 py-1.5 text-sm flex items-center gap-1.5 ${view === 'list' ? 'bg-brand-600 text-white' : 'bg-white text-slate-600 hover:bg-slate-50'}`} onClick={() => setView('list')}><List size={15} /> Список</button>
              <button className={`px-3 py-1.5 text-sm flex items-center gap-1.5 ${view === 'calendar' ? 'bg-brand-600 text-white' : 'bg-white text-slate-600 hover:bg-slate-50'}`} onClick={() => setView('calendar')}><Calendar size={15} /> Календарь</button>
            </div>
            <button className="btn-primary" onClick={() => setShow(true)}><Plus size={16} /> Встреча</button>
          </div>
        }
      />

      {(() => {
        const now = Date.now()
        const next = meetings
          .filter((m) => new Date(m.starts_at).getTime() > now - 3600000)
          .sort((a, b) => new Date(a.starts_at).getTime() - new Date(b.starts_at).getTime())[0]
        if (!next) return null
        const diff = new Date(next.starts_at).getTime() - now
        const isUrgent = diff > 0 && diff < 2 * 3600000
        const isToday = new Date(next.starts_at).toDateString() === new Date().toDateString()
        if (!isUrgent && !isToday) return null
        return (
          <div className={`mb-4 flex items-center gap-3 rounded-xl border px-4 py-3 ${isUrgent ? 'border-rose-200 bg-rose-50' : 'border-amber-200 bg-amber-50'}`}>
            <Clock size={18} className={isUrgent ? 'text-rose-500' : 'text-amber-500'} />
            <div>
              <div className={`font-medium ${isUrgent ? 'text-rose-800' : 'text-amber-800'}`}>{next.title}</div>
              <div className={`text-sm ${isUrgent ? 'text-rose-600' : 'text-amber-600'}`}>
                {new Date(next.starts_at).toLocaleString('ru-RU', { timeStyle: 'short', dateStyle: 'medium' })}
                {diff > 0 ? ` — ${timeUntil(next.starts_at)}` : ' — идёт сейчас'}
              </div>
            </div>
          </div>
        )
      })()}

      {meetings.length === 0 ? (
        <Empty text="Нет запланированных встреч" />
      ) : view === 'calendar' ? (
        <CalendarView meetings={meetings} onDelete={remove} />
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
