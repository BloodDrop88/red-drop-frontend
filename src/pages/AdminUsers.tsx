import { useEffect, useState, type FormEvent } from 'react'
import { Navigate } from 'react-router-dom'
import { adminListUsers, adminUpdateUser, type ApiAdminUser } from '../api/account'
import { ApiError } from '../api/client'
import { IconSearch } from '../components/icons'
import { Note } from '../components/ui/Note'
import { TextField } from '../components/ui/TextField'
import { useAuthStore } from '../stores/authStore'

const SEARCH_DELAY_MS = 300
const LIST_LIMIT = 100

export default function AdminUsers() {
  const user = useAuthStore((s) => s.user)
  const [users, setUsers] = useState<ApiAdminUser[] | null>(null)
  const [search, setSearch] = useState('')
  const [editingId, setEditingId] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const isAdmin = user?.role === 'admin'

  useEffect(() => {
    if (!isAdmin) return
    let current = true
    const timer = setTimeout(() => {
      adminListUsers(search.trim())
        .then((list) => {
          if (!current) return
          setUsers(list)
          setError(null)
        })
        .catch((err) => {
          if (current) setError(err instanceof Error ? err.message : 'Could not load users.')
        })
    }, SEARCH_DELAY_MS)
    return () => {
      current = false
      clearTimeout(timer)
    }
  }, [isAdmin, search])

  if (!isAdmin) return <Navigate to="/" replace />

  function applySaved(saved: { id: string; name: string; contact: string }) {
    setUsers((list) => list?.map((u) => (u.id === saved.id ? { ...u, name: saved.name, contact: saved.contact } : u)) ?? null)
  }

  return (
    <main className="rd-stagger mx-auto flex w-full max-w-[480px] flex-1 flex-col gap-5 px-5 pt-7 pb-10 nav:max-w-none nav:px-8 nav:pt-8 nav:pb-12">
      <div>
        <h1 className="text-[22px] font-extrabold nav:text-2xl">Users</h1>
        <p className="mt-1 text-[13px] text-soft">Correct someone's details, or set a new password when they lose theirs.</p>
      </div>

      <label className="relative block">
        <span className="absolute top-1/2 left-3.5 -translate-y-1/2 text-muted">
          <IconSearch size={18} />
        </span>
        <span className="sr-only">Search users</span>
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search by name, email or phone"
          className="h-[46px] w-full rounded-full border border-transparent bg-background transition focus:border-brand focus:bg-surface focus:ring-4 focus:ring-brand/12 focus:outline-none pr-4 pl-11 text-sm"
        />
      </label>

      {error && <Note tone="bad">{error}</Note>}

      {users?.length === 0 && <p className="py-4 text-center text-sm text-soft">No user matches that search.</p>}

      <div className="grid grid-cols-1 items-start gap-2.5 nav:grid-cols-2">
        {users?.map((u) => (
          <UserCard
            key={u.id}
            user={u}
            editing={editingId === u.id}
            onEdit={() => setEditingId(u.id)}
            onClose={() => setEditingId(null)}
            onSaved={applySaved}
          />
        ))}
      </div>

      {users?.length === LIST_LIMIT && (
        <p className="text-center text-xs text-soft">Showing the newest {LIST_LIMIT}. Search to find someone else.</p>
      )}
    </main>
  )
}

type Field = 'name' | 'contact' | 'newPassword'

function UserCard({
  user,
  editing,
  onEdit,
  onClose,
  onSaved,
}: {
  user: ApiAdminUser
  editing: boolean
  onEdit: () => void
  onClose: () => void
  onSaved: (saved: { id: string; name: string; contact: string }) => void
}) {
  const [name, setName] = useState(user.name)
  const [contact, setContact] = useState(user.contact)
  const [newPassword, setNewPassword] = useState('')
  const [fieldErrors, setFieldErrors] = useState<Partial<Record<Field, string[]>>>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [saved, setSaved] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const isAdminAccount = user.platformRole === 'admin'
  const details = [user.bloodType && `${user.bloodType} donor`, user.organizationName].filter(Boolean).join(', ')

  function startEditing() {
    setName(user.name)
    setContact(user.contact)
    setNewPassword('')
    setFieldErrors({})
    setFormError(null)
    setSaved(null)
    onEdit()
  }

  function edit(field: Field, setValue: (value: string) => void, value: string) {
    setValue(value)
    setFieldErrors((errors) => ({ ...errors, [field]: undefined }))
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setBusy(true)
    setFieldErrors({})
    setFormError(null)
    try {
      const result = await adminUpdateUser(user.id, { name, contact, ...(newPassword && { newPassword }) })
      onSaved(result)
      onClose()
      setSaved(newPassword ? 'Saved. Tell them their new password.' : 'Saved.')
    } catch (err) {
      if (err instanceof ApiError && err.fields) setFieldErrors(err.fields)
      else if (err instanceof ApiError && err.code === 'CONTACT_TAKEN') setFieldErrors({ contact: [err.message] })
      else setFormError(err instanceof Error ? err.message : 'Something went wrong.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <article className="flex flex-col gap-3 rounded-3xl glass p-3.5">
      <div className="flex items-center gap-3">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-brand-tint text-sm font-extrabold text-brand">
          {user.name.charAt(0).toUpperCase()}
        </span>
        <div className="min-w-0 flex-1">
          <div className="truncate text-sm font-semibold">{user.name}</div>
          <div className="mt-0.5 truncate text-xs text-soft">{user.contact}</div>
          {details && <div className="mt-0.5 truncate text-xs text-soft">{details}</div>}
        </div>
        {isAdminAccount ? (
          <span className="rounded-lg bg-neutral-tint px-2 py-1 text-[11px] font-semibold text-ink">Admin</span>
        ) : (
          !editing && (
            <button type="button" onClick={startEditing} className="shrink-0 text-[13px] font-semibold text-brand">
              Edit
            </button>
          )
        )}
      </div>

      {saved && !editing && <Note tone="ok">{saved}</Note>}

      {editing && (
        <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-3">
          {formError && <Note tone="bad">{formError}</Note>}
          <TextField
            id={`name-${user.id}`}
            label="Full name"
            autoComplete="off"
            value={name}
            onChange={(e) => edit('name', setName, e.target.value)}
            errors={fieldErrors.name}
          />
          <TextField
            id={`contact-${user.id}`}
            label="Email or phone"
            autoComplete="off"
            value={contact}
            onChange={(e) => edit('contact', setContact, e.target.value)}
            errors={fieldErrors.contact}
          />
          <TextField
            id={`password-${user.id}`}
            label="New password (optional)"
            placeholder="Leave empty to keep their password"
            autoComplete="off"
            value={newPassword}
            onChange={(e) => edit('newPassword', setNewPassword, e.target.value)}
            errors={fieldErrors.newPassword}
          />
          <div className="flex gap-2.5">
            <button type="button" onClick={onClose} className="flex-1 rounded-full bg-neutral-tint py-3 text-sm font-semibold">
              Cancel
            </button>
            <button
              type="submit"
              disabled={busy}
              className="flex-1 rounded-full bg-brand py-3 text-sm font-semibold text-white disabled:opacity-60"
            >
              {busy ? 'Saving…' : 'Save'}
            </button>
          </div>
        </form>
      )}
    </article>
  )
}
