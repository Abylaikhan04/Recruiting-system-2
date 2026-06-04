import { useEffect, useState } from 'react'
import { Plus, Paperclip, MapPin, Users } from 'lucide-react'
import api from '../api'
import { Vacancy, Department, SOURCES } from '../types'
import { Modal, PageHeader, Empty } from '../components/ui'

const statusBadge: Record<string, string> = {
  open: 'bg-emerald-100 text-emerald-700',
  paused: 'bg-amber-100 text-amber-700',
  closed: 'bg-slate-100 text-slate-500',
}
const statusLabel: Record<string, string> = { open: 'Открыта', paused: 'Приостановлена', closed: 'Закрыта' }

export default function Vacancies() {
  const [vacancies, setVacancies] = useState<Vacancy[]>([])
  const [departments, setDepartments] = useState<Department[]>([])
  const [showAdd, setShowAdd] = useState(false)
  const [attachFor, setAttachFor] = useState<Vacancy | null>(null)
  const [form, setForm] = useState({ title: '', city: 'Алматы', position: '', salary_range: '', department_id: '', requirements: '', priority: 'medium' })

  const load = () => api.get('/vacancies').then((r) => setVacancies(r.data))
  useEffect(() => { load(); api.get('/departments').then((r) => setDepartments(r.data)) }, [])

  const create = async () => {
    await api.post('/vacancies', { ...form, department_id: form.department_id || null })
    setShowAdd(false)
    setForm({ title: '', city: 'Алматы', position: '', salary_range: '', department_id: '', requirements: '', priority: 'medium' })
    load()
  }

  const setStatus = async (v: Vacancy, status: string) => {
    await api.put(`/vacancies/${v.id}`, { status })
    load()
  }

  return (
    <div>
      <PageHeader
        title="Вакансии"
        subtitle={`Открытых: ${vacancies.filter((v) => v.status === 'open').length}`}
        action={<button className="btn-primary" onClick={() => setShowAdd(true)}><Plus size={16} /> Вакансия</button>}
      />

      {vacancies.length === 0 ? (
        <Empty text="Нет вакансий" />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {vacancies.map((v) => (
            <div key={v.id} className="card p-5">
              <div className="flex items-start justify-between">
                <h3 className="font-semibold leading-snug">{v.title}</h3>
                <div className="flex flex-col items-end gap-1">
                  <span className={`badge ${statusBadge[v.status]}`}>{statusLabel[v.status]}</span>
                  {v.priority && v.priority !== 'medium' && (
                    <span className={`badge text-[10px] ${{ low: 'bg-slate-100 text-slate-500', high: 'bg-orange-100 text-orange-700', urgent: 'bg-rose-100 text-rose-700' }[v.priority] ?? ''}`}>
                      {{ low: 'Низкий', high: 'Высокий', urgent: 'Срочно' }[v.priority]}
                    </span>
                  )}
                </div>
              </div>
              <div className="mt-2 space-y-1 text-sm text-slate-500">
                {v.department && <div>{v.department.name}</div>}
                <div className="flex items-center gap-1"><MapPin size={14} /> {v.city}</div>
                {v.salary_range && <div className="text-slate-700 font-medium">{v.salary_range}</div>}
              </div>
              <div className="mt-3 flex items-center gap-1 text-sm text-slate-400">
                <Users size={14} /> {v.candidates_count ?? 0} кандидатов
              </div>
              <div className="mt-4 flex flex-wrap gap-2">
                <button className="btn-outline flex-1" onClick={() => setAttachFor(v)}>
                  <Paperclip size={15} /> Прикрепить
                </button>
                <select className="input w-auto" value={v.status} onChange={(e) => setStatus(v, e.target.value)}>
                  <option value="open">Открыта</option>
                  <option value="paused">Приостановить</option>
                  <option value="closed">Закрыть</option>
                </select>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal open={showAdd} onClose={() => setShowAdd(false)} title="Новая вакансия">
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="sm:col-span-2"><label className="label">Название *</label><input className="input" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></div>
          <div><label className="label">Должность</label><input className="input" value={form.position} onChange={(e) => setForm({ ...form, position: e.target.value })} /></div>
          <div><label className="label">Город</label><input className="input" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} /></div>
          <div><label className="label">Подразделение</label><select className="input" value={form.department_id} onChange={(e) => setForm({ ...form, department_id: e.target.value })}><option value="">—</option>{departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}</select></div>
          <div><label className="label">Зарплата</label><input className="input" value={form.salary_range} onChange={(e) => setForm({ ...form, salary_range: e.target.value })} placeholder="500 000 – 700 000 KZT" /></div>
          <div><label className="label">Приоритет</label>
            <select className="input" value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value })}>
              <option value="low">Низкий</option>
              <option value="medium">Средний</option>
              <option value="high">Высокий</option>
              <option value="urgent">Срочно</option>
            </select>
          </div>
          <div className="sm:col-span-2"><label className="label">Требования</label><textarea className="input h-20" value={form.requirements} onChange={(e) => setForm({ ...form, requirements: e.target.value })} /></div>
        </div>
        <div className="mt-4 flex justify-end gap-2">
          <button className="btn-outline" onClick={() => setShowAdd(false)}>Отмена</button>
          <button className="btn-primary" disabled={!form.title} onClick={create}>Создать</button>
        </div>
      </Modal>

      {attachFor && <AttachModal vacancy={attachFor} onClose={() => setAttachFor(null)} onDone={load} />}
    </div>
  )
}

function AttachModal({ vacancy, onClose, onDone }: { vacancy: Vacancy; onClose: () => void; onDone: () => void }) {
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [resume, setResume] = useState('')
  const [loading, setLoading] = useState(false)
  const [fileLoading, setFileLoading] = useState(false)

  const onFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    if (!name) setName(file.name.replace(/\.[^.]+$/, ''))
    if (file.name.toLowerCase().endsWith('.pdf')) {
      setFileLoading(true)
      try {
        const reader = new FileReader()
        reader.onload = async () => {
          try {
            const base64 = (reader.result as string).split(',')[1]
            const res = await api.post<{ text: string }>('/parse-pdf', { pdf_base64: base64 })
            setResume(res.data.text.slice(0, 5000))
          } catch {
            alert('Не удалось извлечь текст из PDF')
          } finally {
            setFileLoading(false)
          }
        }
        reader.readAsDataURL(file)
      } catch {
        setFileLoading(false)
      }
    } else {
      const txt = await file.text().catch(() => '')
      setResume(txt.slice(0, 5000))
    }
  }

  const submit = async () => {
    setLoading(true)
    try {
      await api.post('/candidates', {
        full_name: name,
        phone,
        position: vacancy.position || vacancy.title,
        city: vacancy.city,
        source: 'PDF резюме',
        resume_text: resume,
        vacancy_id: vacancy.id,
      })
      alert('Кандидат прикреплён к вакансии «' + vacancy.title + '» и направлен заказчику.')
      onClose()
      onDone()
    } finally {
      setLoading(false)
    }
  }

  return (
    <Modal open onClose={onClose} title={`Прикрепить кандидата · ${vacancy.title}`}>
      <p className="mb-3 text-sm text-slate-500">
        Загрузите PDF/текст резюме. Кандидат автоматически свяжется с вакансией и будет направлен заказчику (руководителю, подавшему заявку).
      </p>
      <div className="grid gap-3 sm:grid-cols-2">
        <div><label className="label">ФИО *</label><input className="input" value={name} onChange={(e) => setName(e.target.value)} /></div>
        <div><label className="label">Контактный номер</label><input className="input" value={phone} onChange={(e) => setPhone(e.target.value)} /></div>
      </div>
      <div className="mt-3">
        <label className="label">Файл резюме (PDF / TXT) {fileLoading && <span className="text-brand-500 ml-1">Извлечение текста…</span>}</label>
        <input type="file" accept=".pdf,.txt,.doc,.docx" onChange={onFile} disabled={fileLoading} className="block w-full text-sm text-slate-500 file:mr-3 file:rounded-lg file:border-0 file:bg-brand-50 file:px-3 file:py-2 file:text-brand-700 disabled:opacity-50" />
      </div>
      <div className="mt-3">
        <label className="label">Текст резюме</label>
        <textarea className="input h-24" value={resume} onChange={(e) => setResume(e.target.value)} />
      </div>
      <div className="mt-4 flex justify-end gap-2">
        <button className="btn-outline" onClick={onClose}>Отмена</button>
        <button className="btn-primary" disabled={loading || !name} onClick={submit}>Прикрепить и отправить</button>
      </div>
    </Modal>
  )
}
