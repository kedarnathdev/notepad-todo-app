import { HugeiconsIcon } from '@hugeicons/react'
import {
  Delete02Icon,
  NoteAddIcon,
  PlusSignIcon,
  PencilEdit02Icon,
  Search01Icon,
} from '@hugeicons/core-free-icons'
import { useEffect, useMemo, useState } from 'react'

import {
  GlassAccordion,
  GlassAccordionContent,
  GlassAccordionItem,
  GlassAccordionList,
  GlassAccordionTrigger,
} from '@/components/liquid-glass/glass-accordion'
import { GlassButton } from '@/components/liquid-glass/glass-button'
import {
  GlassButtonGroup,
  GlassButtonGroupItem,
  GlassButtonGroupSeparator,
} from '@/components/liquid-glass/glass-button-group'
import { GlassCard } from '@/components/liquid-glass/glass-card'
import {
  GlassDialog,
  GlassDialogClose,
  GlassDialogContent,
  GlassDialogDescription,
  GlassDialogFooter,
  GlassDialogTitle,
} from '@/components/liquid-glass/glass-dialog'
import { GlassInput } from '@/components/liquid-glass/glass-input'
import { GlassTabs } from '@/components/liquid-glass/glass-tabs'
import { GlassToaster, toast } from '@/components/liquid-glass/glass-toast'
import { Checkbox } from '@/components/liquid-glass/controls/Checkbox'
import { Switch } from '@/components/liquid-glass/controls/Switch'

import {
  DARK_KEY,
  NOTES_KEY,
  TODOS_KEY,
  makeId,
  readJson,
  relativeTime,
  writeJson,
  type Note,
  type Todo,
} from '@/lib/store'

type Filter = 'all' | 'active' | 'completed'

type PendingDelete = { kind: 'note' | 'todo'; id: string; label: string }

/** The empty-state card's glass: a light, near-clear pane with a lit rim, so it reads as glass on the panel rather than a white slab. */
const EMPTY_OPTICS = {
  light: 1,
  rim: 1.2,
  borderColor: '#ffffff',
  borderAlpha: 0.45,
  borderWidth: 1,
  outlineColor: '#0f172a',
  outlineAlpha: 0.07,
  refraction: 1.7,
  bendDepth: 1,
  bendCurve: 7,
  saturation: 1.9,
  fresnel: 1.35,
  reflection: 1.35,
}

/** The panels' layout classes. The kit card paints its own CSS drop shadow inside the card; on a panel this big that reads as a grey halo round the rim, so it is hidden and the glass's own rim does the work. */
const PANEL_CLASS =
  'flex min-h-0 flex-col gap-3 rounded-[24px] p-4 sm:rounded-[28px] [&>span[aria-hidden]]:hidden'

const PANEL_OPTICS = {
  light: 1,
  rim: 1.1,
  borderColor: '#ffffff',
  borderAlpha: 0.6,
  borderWidth: 1.1,
  outlineColor: '#0f172a',
  outlineAlpha: 0.05,
  refraction: 1.2,
  bendDepth: 0.6,
  bendCurve: 10,
  saturation: 1.6,
  bevel: 0.25,
  fresnel: 0.7,
  reflection: 0.8,
  shadow: 0,
  dark: { tint: 0.35, borderAlpha: 0.32, outlineAlpha: 0.12 },
}


const FILTERS = [
  { value: 'all', label: 'All' },
  { value: 'active', label: 'Active' },
  { value: 'completed', label: 'Done' },
] as const

export default function App() {
  const [notes, setNotes] = useState<Note[]>(() => {
    const stored = readJson<Note[]>(NOTES_KEY, [])
    return Array.isArray(stored) ? stored : []
  })
  const [todos, setTodos] = useState<Todo[]>(() => {
    const stored = readJson<Todo[]>(TODOS_KEY, [])
    return Array.isArray(stored) ? stored : []
  })
  const [dark, setDark] = useState<boolean>(() => readJson<boolean>(DARK_KEY, false))

  const [noteQuery, setNoteQuery] = useState('')
  const [openNotes, setOpenNotes] = useState<string[]>([])
  const [filter, setFilter] = useState<Filter>('all')
  const [draft, setDraft] = useState('')

  const [editingNote, setEditingNote] = useState<Note | null>(null)
  const [noteTitle, setNoteTitle] = useState('')
  const [noteBody, setNoteBody] = useState('')
  const [editingTodo, setEditingTodo] = useState<Todo | null>(null)
  const [todoText, setTodoText] = useState('')
  const [pendingDelete, setPendingDelete] = useState<PendingDelete | null>(null)

  useEffect(() => {
    writeJson(NOTES_KEY, notes)
  }, [notes])

  useEffect(() => {
    writeJson(TODOS_KEY, todos)
  }, [todos])

  useEffect(() => {
    writeJson(DARK_KEY, dark)
    const root = document.documentElement
    root.classList.toggle('dark', dark)
    root.style.colorScheme = dark ? 'dark' : 'light'
  }, [dark])

  const visibleNotes = useMemo(() => {
    const query = noteQuery.trim().toLowerCase()
    const sorted = [...notes].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
    if (!query) return sorted
    return sorted.filter(
      (note) =>
        note.title.toLowerCase().includes(query) || note.content.toLowerCase().includes(query),
    )
  }, [notes, noteQuery])

  const visibleTodos = useMemo(() => {
    if (filter === 'active') return todos.filter((todo) => !todo.completed)
    if (filter === 'completed') return todos.filter((todo) => todo.completed)
    return todos
  }, [todos, filter])

  const done = todos.filter((todo) => todo.completed).length

  function startNote() {
    const now = new Date().toISOString()
    const note: Note = { id: makeId('n'), title: '', content: '', createdAt: now, updatedAt: now }
    setEditingNote(note)
    setNoteTitle('')
    setNoteBody('')
  }

  function openNote(note: Note) {
    setEditingNote(note)
    setNoteTitle(note.title)
    setNoteBody(note.content)
  }

  function saveNote() {
    if (!editingNote) return
    const now = new Date().toISOString()
    const title = noteTitle.trim()
    const body = noteBody.trim()
    if (!title && !body) {
      setNotes((current) => current.filter((note) => note.id !== editingNote.id))
      setEditingNote(null)
      toast('Empty note discarded')
      return
    }
    setNotes((current) => {
      const exists = current.some((note) => note.id === editingNote.id)
      const next: Note = { ...editingNote, title, content: body, updatedAt: now }
      return exists
        ? current.map((note) => (note.id === next.id ? next : note))
        : [next, ...current]
    })
    setEditingNote(null)
    toast.success('Note saved', { description: title || 'Untitled note' })
  }

  function addTodo() {
    const text = draft.trim()
    if (!text) {
      toast('Type a task first')
      return Promise.resolve()
    }
    const todo: Todo = {
      id: makeId('t'),
      text,
      completed: false,
      createdAt: new Date().toISOString(),
    }
    setTodos((current) => [todo, ...current])
    setDraft('')
    toast.success('Task added', { description: text })
    return Promise.resolve()
  }

  function toggleTodo(id: string) {
    setTodos((current) =>
      current.map((todo) => (todo.id === id ? { ...todo, completed: !todo.completed } : todo)),
    )
  }

  function saveTodo() {
    if (!editingTodo) return
    const text = todoText.trim()
    if (!text) {
      toast('A task needs some words')
      return
    }
    setTodos((current) =>
      current.map((todo) => (todo.id === editingTodo.id ? { ...todo, text } : todo)),
    )
    setEditingTodo(null)
    toast.success('Task updated')
  }

  function confirmDelete() {
    if (!pendingDelete) return
    if (pendingDelete.kind === 'note') {
      setNotes((current) => current.filter((note) => note.id !== pendingDelete.id))
      setOpenNotes((current) => current.filter((id) => id !== pendingDelete.id))
      toast.success('Note deleted')
    } else {
      setTodos((current) => current.filter((todo) => todo.id !== pendingDelete.id))
      toast.success('Task deleted')
    }
    setPendingDelete(null)
  }

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      const mod = event.metaKey || event.ctrlKey
      if (!mod) return
      if (event.key.toLowerCase() === 'n' && !event.shiftKey) {
        event.preventDefault()
        startNote()
      }
      if (event.key.toLowerCase() === 'd' && event.shiftKey) {
        event.preventDefault()
        setDark((current) => !current)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  })

  return (
    <div className="min-h-dvh overflow-x-clip bg-[#e9eef8] bg-[radial-gradient(70%_55%_at_8%_2%,#a5b4fc_0%,transparent_70%),radial-gradient(55%_50%_at_92%_8%,#f0abfc_0%,transparent_65%),radial-gradient(55%_50%_at_50%_102%,#99f6e4_0%,transparent_70%)] dark:bg-[#0b0f1a] dark:bg-[radial-gradient(70%_55%_at_8%_2%,#4f46e5_0%,transparent_70%),radial-gradient(55%_50%_at_92%_8%,#a21caf_0%,transparent_65%),radial-gradient(55%_50%_at_50%_102%,#0d9488_0%,transparent_70%)] pt-[env(safe-area-inset-top)] text-neutral-900 dark:text-neutral-100">
      <header className="flex h-14 items-center gap-3 px-4">
        <span className="text-sm font-semibold tracking-tight">ProductivityHub</span>
        <div className="ml-auto flex items-center gap-2">
          <Switch
            label="Dark mode"
            checked={dark}
            onChange={setDark}
            size="sm"
            color="#6366f1"
          />
        </div>
      </header>

      <main className="grid grid-cols-1 gap-3 px-3 pb-[calc(env(safe-area-inset-bottom)+0.75rem)] lg:h-[calc(100dvh-3.5rem)] lg:min-h-0 lg:grid-cols-2 lg:pb-3">
        <GlassCard
          tint={0.22}
          blur={18}
          optics={PANEL_OPTICS}
          className={PANEL_CLASS}
        >
          <div className="flex h-10 shrink-0 items-center justify-between gap-2">
            <h2 className="text-base font-semibold">Notepad</h2>
            <GlassButton
              material="tinted"
              size="md"
              pull={false}
              className="overflow-hidden bg-indigo-600 text-white"
              icon={<HugeiconsIcon icon={NoteAddIcon} />}
              iconPosition="start"
              onClick={startNote}
            >
              New note
            </GlassButton>
          </div>

          <GlassInput
            optics={{ shadow: 0 }}
            size="md"
            className="w-full"
            placeholder="Search notes"
            aria-label="Search notes"
            value={noteQuery}
            onValueChange={setNoteQuery}
            clearLabel="Clear search"
            start={<HugeiconsIcon icon={Search01Icon} />}
          />

          <div className="flex flex-col p-1 lg:min-h-0 lg:flex-1 lg:overflow-x-clip lg:overflow-y-auto">
            {visibleNotes.length === 0 ? (
              <GlassCard
                tint={0.06}
                blur={26}
                className="flex min-h-[150px] flex-1 flex-col items-center justify-center gap-1.5 p-6 text-center"
                optics={EMPTY_OPTICS}
              >
                <p className="text-sm font-semibold">
                  {notes.length === 0 ? 'No notes yet' : 'No notes match'}
                </p>
                <p className="mt-1 text-xs opacity-70">
                  {notes.length === 0
                    ? 'Press New note to start one.'
                    : 'Try a different search.'}
                </p>
              </GlassCard>
            ) : (
              <GlassAccordion optics={{ shadow: 0 }} multiple value={openNotes} onValueChange={setOpenNotes}>
                <GlassAccordionList className="!items-stretch gap-2">
                  {visibleNotes.map((note) => (
                    <GlassAccordionItem key={note.id} value={note.id} className="!w-full">
                      <GlassAccordionTrigger>{note.title || 'Untitled note'}</GlassAccordionTrigger>
                      <GlassAccordionContent className="w-[min(26rem,100%)]">
                        <p className="text-sm break-words">
                          {note.content || 'No text in this note.'}
                        </p>
                        <p className="mt-2 text-xs opacity-60">
                          Updated {relativeTime(note.updatedAt)}
                        </p>
                        <GlassButtonGroup aria-label="Note actions" size="md" className="mt-4 overflow-hidden">
                          <GlassButtonGroupItem
                            aria-label="Edit note"
                            onClick={() => openNote(note)}
                          >
                            <HugeiconsIcon icon={PencilEdit02Icon} />
                          </GlassButtonGroupItem>
                          <GlassButtonGroupSeparator />
                          <GlassButtonGroupItem
                            aria-label="Delete note"
                            onClick={() =>
                              setPendingDelete({
                                kind: 'note',
                                id: note.id,
                                label: note.title || 'this note',
                              })
                            }
                          >
                            <HugeiconsIcon icon={Delete02Icon} />
                          </GlassButtonGroupItem>
                        </GlassButtonGroup>
                      </GlassAccordionContent>
                    </GlassAccordionItem>
                  ))}
                </GlassAccordionList>
              </GlassAccordion>
            )}
          </div>
        </GlassCard>

        <GlassCard
          tint={0.22}
          blur={18}
          optics={PANEL_OPTICS}
          className={PANEL_CLASS}
        >
          <div className="flex h-10 shrink-0 items-center justify-between gap-2">
            <h2 className="text-base font-semibold">Todo</h2>
            <span className="text-xs font-medium opacity-60">
              {done} of {todos.length} done
            </span>
          </div>

          <div className="flex shrink-0 flex-col gap-2 sm:flex-row sm:items-center">
            <GlassInput
              optics={{ shadow: 0 }}
              size="md"
              className="w-full sm:min-w-0 sm:flex-1"
              placeholder="Add a task"
              aria-label="New task"
              enterKeyHint="done"
              value={draft}
              onValueChange={setDraft}
              clearLabel="Clear task"
              onKeyDown={(event) => {
                if (event.key === 'Enter') {
                  event.preventDefault()
                  void addTodo()
                }
              }}
            />
            <GlassButton
              material="tinted"
              size="md"
              pull={false}
              className="w-full overflow-hidden bg-violet-600 text-white sm:w-auto"
              icon={<HugeiconsIcon icon={PlusSignIcon} />}
              iconPosition="start"
              onClick={() => void addTodo()}
            >
              Add task
            </GlassButton>
          </div>

          <GlassTabs<Filter>
            className="shrink-0"
            aria-label="Filter tasks"
            size="md"
            value={filter}
            onValueChange={setFilter}
            options={FILTERS.map((item) => ({ value: item.value, label: item.label }))}
          />

          <div className="flex flex-col p-1 lg:min-h-0 lg:flex-1 lg:overflow-x-clip lg:overflow-y-auto">
            {visibleTodos.length === 0 ? (
              <GlassCard
                tint={0.06}
                blur={26}
                className="flex min-h-[150px] flex-1 flex-col items-center justify-center gap-1.5 p-6 text-center"
                optics={EMPTY_OPTICS}
              >
                <p className="text-sm font-semibold">
                  {todos.length === 0 ? 'Nothing on the list' : 'Nothing here'}
                </p>
                <p className="mt-1 text-xs opacity-70">
                  {todos.length === 0
                    ? 'Type a task above, then tap Add task.'
                    : 'Switch the filter to see the rest.'}
                </p>
              </GlassCard>
            ) : (
              <div className="flex flex-col gap-2">
                {visibleTodos.map((todo) => (
                  <div key={todo.id} className="flex min-h-11 items-center gap-2">
                    <Checkbox
                      label={todo.text}
                      checked={todo.completed}
                      onChange={() => toggleTodo(todo.id)}
                      size="md"
                      color="#7c3aed"
                    />
                    <GlassButtonGroup
                      aria-label={`Actions for ${todo.text}`}
                      size="md"
                      className="ml-auto shrink-0 overflow-hidden"
                    >
                      <GlassButtonGroupItem
                        aria-label="Edit task"
                        onClick={() => {
                          setEditingTodo(todo)
                          setTodoText(todo.text)
                        }}
                      >
                        <HugeiconsIcon icon={PencilEdit02Icon} />
                      </GlassButtonGroupItem>
                      <GlassButtonGroupSeparator />
                      <GlassButtonGroupItem
                        aria-label="Delete task"
                        onClick={() =>
                          setPendingDelete({ kind: 'todo', id: todo.id, label: todo.text })
                        }
                      >
                        <HugeiconsIcon icon={Delete02Icon} />
                      </GlassButtonGroupItem>
                    </GlassButtonGroup>
                  </div>
                ))}
              </div>
            )}
          </div>
        </GlassCard>
      </main>

      <GlassDialog
        open={editingNote !== null}
        onOpenChange={(open) => {
          if (!open) setEditingNote(null)
        }}
      >
        <GlassDialogContent initialFocus="content" className="max-w-[calc(100%-6rem)]">
          <GlassDialogTitle>{editingNote?.title ? 'Edit note' : 'New note'}</GlassDialogTitle>
          <GlassDialogDescription>
            The title and the line of text are saved together.
          </GlassDialogDescription>
          <div className="flex flex-col gap-3">
            <GlassInput
              size="lg"
              className="w-full"
              placeholder="Note title"
              aria-label="Note title"
              enterKeyHint="next"
              value={noteTitle}
              onValueChange={setNoteTitle}
              clearLabel="Clear title"
            />
            <GlassInput
              size="lg"
              className="w-full"
              placeholder="Note text"
              aria-label="Note text"
              enterKeyHint="done"
              value={noteBody}
              onValueChange={setNoteBody}
              clearLabel="Clear text"
            />
          </div>
          <GlassDialogFooter>
            <GlassDialogClose>Cancel</GlassDialogClose>
            <GlassDialogClose variant="solid" onClick={saveNote}>
              Save note
            </GlassDialogClose>
          </GlassDialogFooter>
        </GlassDialogContent>
      </GlassDialog>

      <GlassDialog
        open={editingTodo !== null}
        onOpenChange={(open) => {
          if (!open) setEditingTodo(null)
        }}
      >
        <GlassDialogContent initialFocus="content" className="max-w-[calc(100%-6rem)]">
          <GlassDialogTitle>Edit task</GlassDialogTitle>
          <GlassDialogDescription>Change the words of this task.</GlassDialogDescription>
          <GlassInput
            size="lg"
            className="w-full"
            placeholder="Task"
            aria-label="Task text"
            value={todoText}
            onValueChange={setTodoText}
            clearLabel="Clear task"
          />
          <GlassDialogFooter>
            <GlassDialogClose>Cancel</GlassDialogClose>
            <GlassDialogClose variant="solid" onClick={saveTodo}>
              Save task
            </GlassDialogClose>
          </GlassDialogFooter>
        </GlassDialogContent>
      </GlassDialog>

      <GlassDialog
        open={pendingDelete !== null}
        onOpenChange={(open) => {
          if (!open) setPendingDelete(null)
        }}
      >
        <GlassDialogContent className="max-w-[calc(100%-6rem)]">
          <GlassDialogTitle>
            Delete {pendingDelete?.kind === 'note' ? 'note' : 'task'}?
          </GlassDialogTitle>
          <GlassDialogDescription>
            {pendingDelete ? `"${pendingDelete.label}" goes for good. This cannot be undone.` : ''}
          </GlassDialogDescription>
          <GlassDialogFooter>
            <GlassDialogClose>Cancel</GlassDialogClose>
            <GlassDialogClose variant="destructive" onClick={confirmDelete}>
              Delete
            </GlassDialogClose>
          </GlassDialogFooter>
        </GlassDialogContent>
      </GlassDialog>

      <GlassToaster side="bottom" align="end" />
    </div>
  )
}
