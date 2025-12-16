'use client'

import { useState, useEffect, useRef } from 'react'
import { useRouter } from 'next/navigation'

interface Task {
  id: number
  title: string
  description: string | null
  status: 'PENDING' | 'IN_PROGRESS' | 'COMPLETED'
  createdAt: string
  updatedAt: string
}

export default function DashboardPage() {
  const [tasks, setTasks] = useState<Task[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState('')
  const [filter, setFilter] = useState<'all' | 'PENDING' | 'IN_PROGRESS' | 'COMPLETED'>('all')
  const [isCreating, setIsCreating] = useState(false)
  const [editingTask, setEditingTask] = useState<Task | null>(null)
  const [isStatusMenuOpen, setIsStatusMenuOpen] = useState(false)
  const statusMenuRef = useRef<HTMLDivElement | null>(null)
  const [toast, setToast] = useState<{ message: string; kind: 'success' | 'error' | 'info' } | null>(null)
  const router = useRouter()

  const [newTask, setNewTask] = useState({
    title: '',
    description: '',
    status: 'PENDING' as const
  })

  useEffect(() => {
    fetchTasks()
  }, [filter])

  useEffect(() => {
    if (!isStatusMenuOpen) return

    const onMouseDown = (event: MouseEvent) => {
      const target = event.target as Node | null
      if (!target) return
      if (statusMenuRef.current && !statusMenuRef.current.contains(target)) {
        setIsStatusMenuOpen(false)
      }
    }

    document.addEventListener('mousedown', onMouseDown)
    return () => document.removeEventListener('mousedown', onMouseDown)
  }, [isStatusMenuOpen])

  const showToast = (message: string, kind: 'success' | 'error' | 'info' = 'info') => {
    setToast({ message, kind })
    window.setTimeout(() => {
      setToast((current) => (current?.message === message ? null : current))
    }, 2800)
  }

  const fetchTasks = async () => {
    try {
      const response = await fetch('/api/tasks', {
        credentials: 'include'
      })

      if (!response.ok) {
        if (response.status === 401) {
          router.push('/login')
          return
        }
        throw new Error('Failed to fetch tasks')
      }

      const data = await response.json()
      
      const filteredTasks = filter === 'all' 
        ? data 
        : data.filter((task: Task) => task.status === filter)
      
      setTasks(filteredTasks)
    } catch (err) {
      setError('Failed to load tasks')
    } finally {
      setIsLoading(false)
    }
  }

  const createTask = async () => {
    if (!newTask.title.trim()) return

    try {
      const response = await fetch('/api/tasks', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include',
        body: JSON.stringify(newTask)
      })

      if (!response.ok) throw new Error('Failed to create task')

      setNewTask({ title: '', description: '', status: 'PENDING' })
      setIsCreating(false)
      fetchTasks()
      showToast('Tarefa criada com sucesso.', 'success')
    } catch (err) {
      setError('Failed to create task')
      showToast('Não foi possível criar a tarefa.', 'error')
    }
  }

  const updateTask = async (task: Task) => {
    try {
      const response = await fetch(`/api/tasks/${task.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include',
        body: JSON.stringify({
          title: task.title,
          description: task.description,
          status: task.status
        })
      })

      if (!response.ok) throw new Error('Failed to update task')

      setEditingTask(null)
      fetchTasks()
      showToast('Alterações salvas.', 'success')
    } catch (err) {
      setError('Failed to update task')
      showToast('Não foi possível salvar as alterações.', 'error')
    }
  }

  const deleteTask = async (id: number) => {
    if (!confirm('Tem certeza que deseja excluir esta tarefa?')) return

    try {
      const response = await fetch(`/api/tasks/${id}`, {
        method: 'DELETE',
        credentials: 'include'
      })

      if (!response.ok) throw new Error('Failed to delete task')

      fetchTasks()
      showToast('Tarefa excluída.', 'success')
    } catch (err) {
      setError('Failed to delete task')
      showToast('Não foi possível excluir a tarefa.', 'error')
    }
  }

  const logout = () => {
    fetch('/api/auth/logout', {
      method: 'POST',
      credentials: 'include'
    }).finally(() => {
      router.push('/login')
    })
  }

  const getStatusChipClass = (status: Task['status']) => {
    switch (status) {
      case 'PENDING':
        return 'bg-amber-500/15 text-amber-100 ring-1 ring-amber-400/25'
      case 'IN_PROGRESS':
        return 'bg-sky-500/15 text-sky-100 ring-1 ring-sky-400/25'
      case 'COMPLETED':
        return 'bg-emerald-500/15 text-emerald-100 ring-1 ring-emerald-400/25'
      default:
        return 'bg-white/10 text-slate-100 ring-1 ring-white/15'
    }
  }

  const getStatusLabel = (status: Task['status']) => {
    switch (status) {
      case 'PENDING':
        return 'Pendente'
      case 'IN_PROGRESS':
        return 'Em progresso'
      case 'COMPLETED':
        return 'Concluída'
      default:
        return status
    }
  }

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-slate-950 via-slate-900 to-slate-950 text-slate-100 flex items-center justify-center">
        <div className="w-full max-w-sm">
          <div className="rounded-2xl border border-white/10 bg-white/5 p-6 shadow-2xl">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-xl bg-indigo-500/20 ring-1 ring-indigo-400/30 flex items-center justify-center">
                <svg viewBox="0 0 24 24" className="h-5 w-5 text-indigo-200" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z" />
                  <path d="M8 12h8" />
                </svg>
              </div>
              <div>
                <div className="text-sm text-slate-300">Carregando suas tarefas</div>
                <div className="text-lg font-semibold">Aguarde um instante…</div>
              </div>
            </div>
            <div className="mt-5 h-2 w-full overflow-hidden rounded-full bg-white/10">
              <div className="h-full w-1/2 animate-pulse rounded-full bg-indigo-500/70" />
            </div>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-950 via-slate-900 to-slate-950 text-slate-100">
      {toast && (
        <div className="fixed right-4 top-4 z-50">
          <div
            className={`rounded-2xl border px-4 py-3 shadow-2xl backdrop-blur max-w-sm ${
              toast.kind === 'success'
                ? 'border-emerald-500/20 bg-emerald-500/10 text-emerald-100'
                : toast.kind === 'error'
                  ? 'border-rose-500/20 bg-rose-500/10 text-rose-100'
                  : 'border-white/10 bg-white/10 text-slate-100'
            }`}
          >
            <div className="flex items-start gap-3">
              <div className="mt-0.5">
                {toast.kind === 'success' ? (
                  <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M9 12l2 2 4-4" />
                    <path d="M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z" />
                  </svg>
                ) : toast.kind === 'error' ? (
                  <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M12 9v4" />
                    <path d="M12 17h.01" />
                    <path d="M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z" />
                  </svg>
                ) : (
                  <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M12 16v-4" />
                    <path d="M12 8h.01" />
                    <path d="M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z" />
                  </svg>
                )}
              </div>
              <div className="text-sm font-medium leading-relaxed">{toast.message}</div>
              <button
                type="button"
                onClick={() => setToast(null)}
                className="ml-auto rounded-lg px-2 py-1 text-slate-200 hover:bg-white/10"
                aria-label="Fechar"
              >
                <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M18 6 6 18" />
                  <path d="m6 6 12 12" />
                </svg>
              </button>
            </div>
          </div>
        </div>
      )}
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="h-11 w-11 rounded-2xl bg-indigo-500/20 ring-1 ring-indigo-400/30 flex items-center justify-center">
              <svg viewBox="0 0 24 24" className="h-5 w-5 text-indigo-200" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M8 6h13" />
                <path d="M8 12h13" />
                <path d="M8 18h13" />
                <path d="M3 6h.01" />
                <path d="M3 12h.01" />
                <path d="M3 18h.01" />
              </svg>
            </div>
            <div>
              <h1 className="text-xl sm:text-2xl font-semibold tracking-tight">Minhas tarefas</h1>
              <p className="text-sm text-slate-300">Organize seu dia com clareza.</p>
            </div>
          </div>

          <button
            onClick={logout}
            className="inline-flex items-center gap-2 rounded-xl bg-white/10 px-3 py-2 text-sm font-medium text-slate-100 ring-1 ring-white/10 hover:bg-white/15 active:bg-white/20"
          >
            <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4" />
              <path d="M10 17l5-5-5-5" />
              <path d="M15 12H3" />
            </svg>
            Sair
          </button>
        </div>

        <div className="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
          <aside className="lg:col-span-4">
            <div className="rounded-2xl border border-white/10 bg-white/5 p-5 shadow-2xl">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-sm text-slate-300">Visão geral</div>
                  <div className="mt-1 text-2xl font-semibold">{tasks.length}</div>
                  <div className="text-sm text-slate-300">tarefas no filtro atual</div>
                </div>
                <div className="h-12 w-12 rounded-2xl bg-emerald-500/15 ring-1 ring-emerald-400/25 flex items-center justify-center">
                  <svg viewBox="0 0 24 24" className="h-6 w-6 text-emerald-200" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M9 12l2 2 4-4" />
                    <path d="M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z" />
                  </svg>
                </div>
              </div>

              <div className="mt-5">
                <div className="text-sm text-slate-300">Filtro</div>
                <div className="mt-2 grid grid-cols-2 gap-2">
                  {(['all', 'PENDING', 'IN_PROGRESS', 'COMPLETED'] as const).map(status => (
                    <button
                      key={status}
                      onClick={() => setFilter(status)}
                      className={`rounded-xl px-3 py-2 text-sm font-medium ring-1 transition ${
                        filter === status
                          ? 'bg-indigo-500/25 text-white ring-indigo-400/30'
                          : 'bg-white/5 text-slate-200 ring-white/10 hover:bg-white/10'
                      }`}
                    >
                      {status === 'all'
                        ? 'Todas'
                        : status === 'PENDING'
                          ? 'Pendentes'
                          : status === 'IN_PROGRESS'
                            ? 'Em progresso'
                            : 'Concluídas'}
                    </button>
                  ))}
                </div>
              </div>

              <div className="mt-5">
                <button
                  onClick={() => setIsCreating(true)}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-500 px-4 py-2.5 text-sm font-semibold text-white shadow-sm shadow-indigo-500/30 hover:bg-indigo-400 active:bg-indigo-500"
                >
                  <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M12 5v14" />
                    <path d="M5 12h14" />
                  </svg>
                  Nova tarefa
                </button>
              </div>
            </div>
          </aside>

          <main className="lg:col-span-8">
            {error && (
              <div className="mb-4 rounded-2xl border border-red-500/20 bg-red-500/10 px-4 py-3 text-sm text-red-100">
                {error}
              </div>
            )}

            {isCreating && (
              <div className="mb-6 rounded-2xl border border-white/10 bg-white/5 p-5 shadow-2xl">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="text-lg font-semibold">Nova tarefa</h3>
                    <p className="text-sm text-slate-300">Defina um título claro e (se quiser) uma descrição.</p>
                  </div>
                  <button
                    onClick={() => {
                      setIsCreating(false)
                      setNewTask({ title: '', description: '', status: 'PENDING' })
                    }}
                    className="rounded-xl bg-white/5 px-3 py-2 text-sm text-slate-200 ring-1 ring-white/10 hover:bg-white/10"
                  >
                    Fechar
                  </button>
                </div>
                <div className="mt-4 grid grid-cols-1 gap-3">
                  <input
                    type="text"
                    placeholder="Título"
                    value={newTask.title}
                    onChange={(e) => setNewTask({ ...newTask, title: e.target.value })}
                    className="w-full rounded-xl border border-white/10 bg-slate-950/30 px-3 py-2.5 text-sm text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                  <textarea
                    placeholder="Descrição (opcional)"
                    value={newTask.description}
                    onChange={(e) => setNewTask({ ...newTask, description: e.target.value })}
                    className="w-full rounded-xl border border-white/10 bg-slate-950/30 px-3 py-2.5 text-sm text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    rows={3}
                  />
                  <div className="flex flex-col sm:flex-row gap-2">
                    <button
                      onClick={createTask}
                      className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-500 px-4 py-2.5 text-sm font-semibold text-white shadow-sm shadow-emerald-500/25 hover:bg-emerald-400"
                    >
                      Criar
                    </button>
                    <button
                      onClick={() => {
                        setIsCreating(false)
                        setNewTask({ title: '', description: '', status: 'PENDING' })
                      }}
                      className="inline-flex items-center justify-center gap-2 rounded-xl bg-white/5 px-4 py-2.5 text-sm font-semibold text-slate-200 ring-1 ring-white/10 hover:bg-white/10"
                    >
                      Cancelar
                    </button>
                  </div>
                </div>
              </div>
            )}

            <div className="rounded-2xl border border-white/10 bg-white/5 p-5 shadow-2xl">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-lg font-semibold">Lista</h2>
                  <p className="text-sm text-slate-300">Clique em editar para ajustar detalhes.</p>
                </div>
              </div>

              <div className="mt-4 space-y-3">
                {tasks.length === 0 ? (
                  <div className="rounded-2xl border border-white/10 bg-slate-950/20 p-8 text-center">
                    <div className="mx-auto h-12 w-12 rounded-2xl bg-indigo-500/15 ring-1 ring-indigo-400/25 flex items-center justify-center">
                      <svg viewBox="0 0 24 24" className="h-6 w-6 text-indigo-200" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M12 8v4" />
                        <path d="M12 16h.01" />
                        <path d="M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z" />
                      </svg>
                    </div>
                    <div className="mt-3 text-lg font-semibold">Nada por aqui ainda</div>
                    <div className="mt-1 text-sm text-slate-300">Crie sua primeira tarefa e comece a organizar seu fluxo.</div>
                    <div className="mt-4">
                      <button
                        onClick={() => setIsCreating(true)}
                        className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-500 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-400"
                      >
                        Criar tarefa
                      </button>
                    </div>
                  </div>
                ) : (
                  tasks.map((task) => (
                    <div key={task.id} className="rounded-2xl border border-white/10 bg-slate-950/20 p-4">
                      {editingTask?.id === task.id ? (
                        <div className="space-y-3">
                          <input
                            type="text"
                            value={editingTask.title}
                            onChange={(e) => setEditingTask({ ...editingTask, title: e.target.value })}
                            className="w-full rounded-xl border border-white/10 bg-slate-950/30 px-3 py-2.5 text-sm text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                          />
                          <textarea
                            value={editingTask.description || ''}
                            onChange={(e) => setEditingTask({ ...editingTask, description: e.target.value })}
                            className="w-full rounded-xl border border-white/10 bg-slate-950/30 px-3 py-2.5 text-sm text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                            rows={3}
                          />
                          <div className="flex flex-col sm:flex-row gap-2">
                            <div className="relative" ref={statusMenuRef}>
                              <button
                                type="button"
                                onClick={() => setIsStatusMenuOpen((v) => !v)}
                                className={`inline-flex items-center gap-2 rounded-full px-3 py-2 text-xs font-semibold ${getStatusChipClass(editingTask.status)} hover:brightness-110`}
                                aria-haspopup="menu"
                                aria-expanded={isStatusMenuOpen}
                              >
                                <span>{getStatusLabel(editingTask.status)}</span>
                                <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2">
                                  <path d="M6 9l6 6 6-6" />
                                </svg>
                              </button>

                              {isStatusMenuOpen && (
                                <div
                                  role="menu"
                                  className="absolute left-0 z-20 mt-2 w-56 overflow-hidden rounded-2xl border border-white/10 bg-slate-950/90 shadow-2xl backdrop-blur"
                                >
                                  {([
                                    { value: 'PENDING' as const, label: 'Pendente', icon: (
                                      <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2">
                                        <path d="M12 8v4" />
                                        <path d="M12 16h.01" />
                                        <path d="M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z" />
                                      </svg>
                                    ) },
                                    { value: 'IN_PROGRESS' as const, label: 'Em progresso', icon: (
                                      <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2">
                                        <path d="M12 6v6l4 2" />
                                        <path d="M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z" />
                                      </svg>
                                    ) },
                                    { value: 'COMPLETED' as const, label: 'Concluída', icon: (
                                      <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2">
                                        <path d="M9 12l2 2 4-4" />
                                        <path d="M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z" />
                                      </svg>
                                    ) },
                                  ] as const).map((opt) => {
                                    const active = editingTask.status === opt.value
                                    return (
                                      <button
                                        key={opt.value}
                                        type="button"
                                        role="menuitem"
                                        onClick={() => {
                                          setEditingTask({ ...editingTask, status: opt.value })
                                          setIsStatusMenuOpen(false)
                                        }}
                                        className={`w-full px-3 py-2.5 text-left text-sm transition flex items-center gap-2 ${
                                          active
                                            ? 'bg-white/10 text-white'
                                            : 'text-slate-200 hover:bg-white/5'
                                        }`}
                                      >
                                        <span className="text-slate-200">{opt.icon}</span>
                                        <span className="font-medium">{opt.label}</span>
                                        <span
                                          className={`ml-auto inline-flex rounded-full px-2 py-0.5 text-xs ${getStatusChipClass(opt.value)}`}
                                        >
                                          {active ? 'Atual' : ''}
                                        </span>
                                      </button>
                                    )
                                  })}
                                </div>
                              )}
                            </div>
                            <div className="flex gap-2">
                              <button
                                onClick={() => updateTask(editingTask)}
                                className="inline-flex items-center justify-center rounded-xl bg-emerald-500 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-400"
                              >
                                Salvar
                              </button>
                              <button
                                onClick={() => setEditingTask(null)}
                                className="inline-flex items-center justify-center rounded-xl bg-white/5 px-4 py-2.5 text-sm font-semibold text-slate-200 ring-1 ring-white/10 hover:bg-white/10"
                              >
                                Cancelar
                              </button>
                            </div>
                          </div>
                        </div>
                      ) : (
                        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
                          <div className="min-w-0 flex-1">
                            <div className="flex items-start justify-between gap-3">
                              <h3 className="text-base sm:text-lg font-semibold text-slate-50 truncate">{task.title}</h3>
                              <span
                                className={`shrink-0 rounded-full px-3 py-1 text-xs font-semibold ${getStatusChipClass(task.status)}`}
                              >
                                {getStatusLabel(task.status)}
                              </span>
                            </div>
                            {task.description && (
                              <p className="mt-1 text-sm text-slate-300 break-words">{task.description}</p>
                            )}
                            <div className="mt-3 text-xs text-slate-400">
                              Criada em {new Date(task.createdAt).toLocaleDateString()}
                            </div>
                          </div>
                          <div className="flex gap-2">
                            <button
                              onClick={() => setEditingTask(task)}
                              className="inline-flex items-center justify-center rounded-xl bg-white/5 px-3 py-2 text-sm font-semibold text-slate-200 ring-1 ring-white/10 hover:bg-white/10"
                            >
                              Editar
                            </button>
                            <button
                              onClick={() => deleteTask(task.id)}
                              className="inline-flex items-center justify-center rounded-xl bg-rose-500/20 px-3 py-2 text-sm font-semibold text-rose-100 ring-1 ring-rose-400/25 hover:bg-rose-500/25"
                            >
                              Excluir
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  ))
                )}
              </div>
            </div>
          </main>
        </div>
      </div>
    </div>
  )
}
