"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { cn, formatDate } from "@/lib/utils";
import { ROLE_LABELS } from "@/lib/auth/constants";
import ConfirmDialog from "./ConfirmDialog";

const ROLE_OPTIONS = [
  { value: "", label: "All roles" },
  { value: "admin", label: "Administrator" },
  { value: "editor", label: "Editor" },
];

function emptyForm() {
  return { name: "", email: "", password: "", password_confirmation: "", role: "editor" };
}

export default function UsersManager({ users, meta, query, role, currentUserId, notice }) {
  const router = useRouter();
  const [searchInput, setSearchInput] = useState(query);
  const [rowError, setRowError] = useState("");
  const [successNotice, setSuccessNotice] = useState(notice ?? "");
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(() => emptyForm());
  const [fieldErrors, setFieldErrors] = useState({});
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const debounceRef = useRef(null);

  const navigate = useCallback(
    (params) => {
      const searchParams = new URLSearchParams();
      if (params.search) searchParams.set("q", params.search);
      if (params.role) searchParams.set("role", params.role);
      if (params.page && params.page > 1) searchParams.set("page", String(params.page));
      const suffix = searchParams.toString();
      router.push(suffix ? `/dashboard/users?${suffix}` : "/dashboard/users");
    },
    [router],
  );

  useEffect(() => {
    if (searchInput === query) {
      return;
    }
    clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      navigate({ search: searchInput.trim(), role, page: 1 });
    }, 400);
    return () => clearTimeout(debounceRef.current);
  }, [searchInput, query, role, navigate]);

  function handleRoleChange(event) {
    navigate({ search: query, role: event.target.value, page: 1 });
  }

  function clearFilters() {
    setSearchInput("");
    navigate({ search: "", role: "", page: 1 });
  }

  function openCreate() {
    setEditing(null);
    setForm(emptyForm());
    setFieldErrors({});
    setRowError("");
    setShowPassword(false);
    setFormOpen(true);
  }

  function openEdit(user) {
    setEditing(user);
    setForm({
      name: user.name ?? "",
      email: user.email ?? "",
      password: "",
      password_confirmation: "",
      role: user.role ?? "editor",
    });
    setFieldErrors({});
    setRowError("");
    setShowPassword(false);
    setFormOpen(true);
  }

  function closeForm() {
    setFormOpen(false);
    setEditing(null);
    setFieldErrors({});
    setRowError("");
  }

  function updateField(field, value) {
    setForm((current) => ({ ...current, [field]: value }));
    if (fieldErrors[field]) {
      setFieldErrors((current) => ({ ...current, [field]: undefined }));
    }
  }

  async function readEnvelope(response) {
    return response.json().catch(() => null);
  }

  function failFromResponse(status, payload, fallback) {
    if (status === 401) {
      router.push(`/login?next=${encodeURIComponent("/dashboard/users")}`);
      return;
    }
    if (status === 403) {
      setRowError("You do not have permission to manage users, or this action is not allowed for your own account.");
      return;
    }
    if (status === 404) {
      setRowError("That user could not be found. They may have been deleted already.");
      router.refresh();
      return;
    }
    if (status === 422 && payload?.errors) {
      setFieldErrors(payload.errors);
      return;
    }
    setRowError(payload?.message || fallback);
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (busy) return;

    setBusy(true);
    setRowError("");
    setSuccessNotice("");

    try {
      if (!editing) {
        const response = await fetch("/api/admin/users", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: form.name.trim(),
            email: form.email.trim(),
            password: form.password,
            password_confirmation: form.password_confirmation,
            role: form.role,
          }),
        });
        const payload = await readEnvelope(response);

        if (!response.ok || payload?.success === false) {
          failFromResponse(response.status, payload, "The user could not be created. Please try again.");
          return;
        }

        setSuccessNotice("User created successfully.");
        closeForm();
        router.refresh();
        return;
      }

      const updateBody = { name: form.name.trim(), email: form.email.trim() };
      if (form.password) {
        updateBody.password = form.password;
        updateBody.password_confirmation = form.password_confirmation;
      }

      const response = await fetch(`/api/admin/users/${editing.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updateBody),
      });
      const payload = await readEnvelope(response);

      if (!response.ok || payload?.success === false) {
        failFromResponse(response.status, payload, "The user could not be updated. Please try again.");
        return;
      }

      if (form.role !== editing.role) {
        const roleResponse = await fetch(`/api/admin/users/${editing.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ role: form.role }),
        });
        const rolePayload = await readEnvelope(roleResponse);

        if (!roleResponse.ok || rolePayload?.success === false) {
          failFromResponse(roleResponse.status, rolePayload, "Details saved, but the role could not be changed.");
          return;
        }
      }

      setSuccessNotice("User updated successfully.");
      closeForm();
      router.refresh();
    } catch {
      setRowError("The Pathway service is unavailable. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  async function runDelete(user) {
    if (busy) return;
    setBusy(true);
    setRowError("");

    try {
      const response = await fetch(`/api/admin/users/${user.id}`, { method: "DELETE" });
      const payload = await readEnvelope(response);

      if (response.ok && payload?.success !== false) {
        setSuccessNotice("User deleted successfully.");
        setDeleteTarget(null);
        router.refresh();
        return;
      }

      failFromResponse(response.status, payload, "The user could not be deleted. Please try again.");
      setDeleteTarget(null);
    } catch {
      setRowError("The Pathway service is unavailable. Please try again.");
      setDeleteTarget(null);
    } finally {
      setBusy(false);
    }
  }

  const hasFilters = Boolean(query || role);
  const total = meta?.total ?? users.length;
  const currentPage = meta?.current_page ?? 1;
  const lastPage = meta?.last_page ?? 1;

  const inputClass = (hasError) =>
    cn(
      "mt-2 w-full rounded-[2px] border bg-white px-4 py-3 text-base text-navy placeholder:text-muted/60 transition-colors focus:border-copper",
      hasError ? "border-error" : "border-stone hover:border-navy/40",
    );

  const selectClass =
    "mt-2 w-full rounded-[2px] border border-stone bg-white px-4 py-2.5 text-base text-navy focus:border-copper sm:w-48";

  return (
    <div>
      {successNotice ? (
        <div role="status" className="mb-6 rounded-[2px] border border-success/50 bg-success/5 px-5 py-4">
          <p className="font-medium text-navy">{successNotice}</p>
        </div>
      ) : null}

      {rowError ? (
        <div role="alert" className="mb-6 rounded-[2px] border border-error/50 bg-error/5 px-5 py-4">
          <p className="font-medium text-navy">Action failed</p>
          <p className="mt-1 leading-relaxed text-muted">{rowError}</p>
        </div>
      ) : null}

      <div className="flex flex-col gap-4 border border-stone bg-white/60 p-5 sm:flex-row sm:items-end">
        <div className="flex-1">
          <label htmlFor="users-search" className="block text-sm font-medium text-navy">
            Search name or email
          </label>
          <input
            id="users-search"
            type="search"
            value={searchInput}
            onChange={(event) => setSearchInput(event.target.value)}
            placeholder="Search users…"
            className="mt-2 w-full rounded-[2px] border border-stone bg-white px-4 py-2.5 text-base text-navy placeholder:text-muted/60 focus:border-copper"
          />
        </div>
        <div>
          <label htmlFor="users-role" className="block text-sm font-medium text-navy">
            Role
          </label>
          <select id="users-role" value={role} onChange={handleRoleChange} className={selectClass}>
            {ROLE_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>
        {hasFilters ? (
          <button
            type="button"
            onClick={clearFilters}
            className="rounded-[2px] border border-navy/30 px-4 py-2.5 font-medium text-navy transition-colors hover:border-copper hover:bg-copper/10"
          >
            Clear filters
          </button>
        ) : null}
        <button
          type="button"
          onClick={openCreate}
          className="rounded-[2px] bg-navy px-5 py-2.5 font-medium text-ivory transition-colors hover:bg-navy-light"
        >
          Create user
        </button>
      </div>

      <p className="mt-4 text-sm text-muted" role="status">
        {total === 0
          ? hasFilters
            ? "No users match your filters."
            : "No users yet."
          : `${total} ${total === 1 ? "user" : "users"}${hasFilters ? " matching your filters" : ""}`}
      </p>

      {users.length === 0 ? (
        <div className="mt-6 border border-dashed border-stone bg-white/40 px-6 py-16 text-center">
          <h2 className="font-serif text-2xl text-navy">
            {hasFilters ? "No results found" : "No users yet"}
          </h2>
          <p className="mx-auto mt-3 max-w-md leading-relaxed text-muted">
            {hasFilters
              ? "No users match your current search and filters. Try different terms or clear the filters."
              : "Create the first team account to get started."}
          </p>
          {hasFilters ? (
            <button
              type="button"
              onClick={clearFilters}
              className="mt-6 rounded-[2px] bg-navy px-6 py-3 font-medium text-ivory hover:bg-navy-light"
            >
              Clear filters
            </button>
          ) : null}
        </div>
      ) : (
        <>
          <div className="mt-6 hidden overflow-hidden border border-stone bg-white/60 md:block">
            <table className="w-full text-left">
              <thead>
                <tr className="border-b border-stone bg-white/80 text-xs font-semibold uppercase tracking-wide text-muted">
                  <th scope="col" className="px-5 py-3">Name</th>
                  <th scope="col" className="px-5 py-3">Email</th>
                  <th scope="col" className="px-5 py-3">Role</th>
                  <th scope="col" className="px-5 py-3">Created</th>
                  <th scope="col" className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone/60">
                {users.map((user) => {
                  const isSelf = user.id === currentUserId;
                  return (
                    <tr key={user.id} className="transition-colors hover:bg-copper/5">
                      <td className="px-5 py-4">
                        <span className="font-medium text-navy">{user.name}</span>
                        {isSelf ? (
                          <span className="ml-2 rounded-full border border-copper/50 bg-copper/10 px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-navy">
                            You
                          </span>
                        ) : null}
                      </td>
                      <td className="break-all px-5 py-4 text-sm text-muted">{user.email}</td>
                      <td className="px-5 py-4 text-sm font-medium text-navy">
                        {ROLE_LABELS[user.role] ?? user.role}
                      </td>
                      <td className="px-5 py-4 text-sm text-muted">{formatDate(user.created_at)}</td>
                      <td className="px-5 py-4">
                        {isSelf ? (
                          <span className="text-sm text-muted">Your account</span>
                        ) : (
                          <UserRowActions
                            user={user}
                            busy={busy}
                            onEdit={() => openEdit(user)}
                            onDelete={() => setDeleteTarget(user)}
                          />
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <ul className="mt-6 space-y-4 md:hidden">
            {users.map((user) => {
              const isSelf = user.id === currentUserId;
              return (
                <li key={user.id} className="border border-stone bg-white/60 p-5">
                  <p className="flex flex-wrap items-center gap-2">
                    <span className="font-serif text-lg text-navy">{user.name}</span>
                    {isSelf ? (
                      <span className="rounded-full border border-copper/50 bg-copper/10 px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-navy">
                        You
                      </span>
                    ) : null}
                  </p>
                  <p className="mt-1 break-all text-sm text-muted">{user.email}</p>
                  <p className="mt-2 text-sm text-muted">
                    {ROLE_LABELS[user.role] ?? user.role} · Joined {formatDate(user.created_at)}
                  </p>
                  <div className="mt-4">
                    {isSelf ? (
                      <span className="text-sm text-muted">Your account — managed outside this list.</span>
                    ) : (
                      <UserRowActions
                        user={user}
                        busy={busy}
                        onEdit={() => openEdit(user)}
                        onDelete={() => setDeleteTarget(user)}
                      />
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        </>
      )}

      {lastPage > 1 ? (
        <nav aria-label="Users pagination" className="mt-8 flex items-center justify-between gap-4">
          <button
            type="button"
            disabled={currentPage <= 1}
            onClick={() => navigate({ search: query, role, page: currentPage - 1 })}
            className="rounded-[2px] border border-navy/30 px-4 py-2.5 font-medium text-navy transition-colors hover:border-copper hover:bg-copper/10 disabled:cursor-not-allowed disabled:opacity-50"
          >
            Previous
          </button>
          <p className="text-sm text-muted" aria-current="page">
            Page {currentPage} of {lastPage}
          </p>
          <button
            type="button"
            disabled={currentPage >= lastPage}
            onClick={() => navigate({ search: query, role, page: currentPage + 1 })}
            className="rounded-[2px] border border-navy/30 px-4 py-2.5 font-medium text-navy transition-colors hover:border-copper hover:bg-copper/10 disabled:cursor-not-allowed disabled:opacity-50"
          >
            Next
          </button>
        </nav>
      ) : null}

      {formOpen ? (
        <section aria-labelledby="user-form-heading" className="mt-8 border border-copper/50 bg-white p-6 sm:p-8">
          <h2 id="user-form-heading" className="font-serif text-2xl text-navy">
            {editing ? "Edit user" : "Create user"}
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-muted">
            {editing
              ? "Update the account details. Leave the password fields empty to keep the current password."
              : "The new team member signs in with the email and password you set here."}
          </p>

          <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-6">
            <div className="grid gap-6 sm:grid-cols-2">
              <div>
                <label htmlFor="user-name" className="block text-sm font-medium text-navy">
                  Name
                </label>
                <input
                  id="user-name"
                  type="text"
                  required
                  maxLength={255}
                  value={form.name}
                  onChange={(event) => updateField("name", event.target.value)}
                  aria-invalid={fieldErrors.name ? "true" : undefined}
                  aria-describedby={fieldErrors.name ? "user-name-error" : undefined}
                  className={inputClass(Boolean(fieldErrors.name))}
                />
                {fieldErrors.name ? (
                  <p id="user-name-error" className="mt-2 text-sm text-error">
                    {fieldErrors.name[0]}
                  </p>
                ) : null}
              </div>
              <div>
                <label htmlFor="user-email" className="block text-sm font-medium text-navy">
                  Email
                </label>
                <input
                  id="user-email"
                  type="email"
                  required
                  maxLength={255}
                  autoComplete="off"
                  value={form.email}
                  onChange={(event) => updateField("email", event.target.value)}
                  aria-invalid={fieldErrors.email ? "true" : undefined}
                  aria-describedby={fieldErrors.email ? "user-email-error" : undefined}
                  className={inputClass(Boolean(fieldErrors.email))}
                />
                {fieldErrors.email ? (
                  <p id="user-email-error" className="mt-2 text-sm text-error">
                    {fieldErrors.email[0]}
                  </p>
                ) : null}
              </div>
            </div>

            <div>
              <label htmlFor="user-role" className="block text-sm font-medium text-navy">
                Role
              </label>
              <select
                id="user-role"
                value={form.role}
                onChange={(event) => updateField("role", event.target.value)}
                aria-invalid={fieldErrors.role ? "true" : undefined}
                aria-describedby={fieldErrors.role ? "user-role-error" : "user-role-help"}
                className="mt-2 w-full rounded-[2px] border border-stone bg-white px-4 py-3 text-base text-navy focus:border-copper sm:w-64"
              >
                <option value="editor">Editor</option>
                <option value="admin">Administrator</option>
              </select>
              <p id="user-role-help" className="mt-2 text-sm text-muted">
                Editors manage content; only administrators manage users, settings and navigation.
              </p>
              {fieldErrors.role ? (
                <p id="user-role-error" className="mt-2 text-sm text-error">
                  {fieldErrors.role[0]}
                </p>
              ) : null}
            </div>

            <div className="grid gap-6 sm:grid-cols-2">
              <div>
                <label htmlFor="user-password" className="block text-sm font-medium text-navy">
                  {editing ? "New password (optional)" : "Password"}
                </label>
                <div className="relative mt-2">
                  <input
                    id="user-password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="new-password"
                    required={!editing}
                    value={form.password}
                    onChange={(event) => updateField("password", event.target.value)}
                    aria-invalid={fieldErrors.password ? "true" : undefined}
                    aria-describedby={fieldErrors.password ? "user-password-error" : "user-password-help"}
                    className={cn(inputClass(Boolean(fieldErrors.password)), "mt-0 pr-20")}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((current) => !current)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    aria-pressed={showPassword}
                    className="absolute inset-y-0 right-0 inline-flex items-center px-4 text-sm font-medium text-navy/70 hover:text-navy"
                  >
                    {showPassword ? "Hide" : "Show"}
                  </button>
                </div>
                <p id="user-password-help" className="mt-2 text-sm text-muted">
                  At least 8 characters.
                </p>
                {fieldErrors.password ? (
                  <p id="user-password-error" className="mt-2 text-sm text-error">
                    {fieldErrors.password.join(" ")}
                  </p>
                ) : null}
              </div>
              <div>
                <label htmlFor="user-password-confirmation" className="block text-sm font-medium text-navy">
                  Confirm password
                </label>
                <input
                  id="user-password-confirmation"
                  type={showPassword ? "text" : "password"}
                  autoComplete="new-password"
                  required={!editing}
                  value={form.password_confirmation}
                  onChange={(event) => updateField("password_confirmation", event.target.value)}
                  aria-invalid={fieldErrors.password_confirmation ? "true" : undefined}
                  aria-describedby={
                    fieldErrors.password_confirmation ? "user-password-confirmation-error" : undefined
                  }
                  className={cn(inputClass(Boolean(fieldErrors.password_confirmation)), "mt-2")}
                />
                {fieldErrors.password_confirmation ? (
                  <p id="user-password-confirmation-error" className="mt-2 text-sm text-error">
                    {fieldErrors.password_confirmation[0]}
                  </p>
                ) : null}
              </div>
            </div>

            <div className="flex flex-wrap gap-3">
              <button
                type="submit"
                disabled={busy}
                className="rounded-[2px] bg-navy px-6 py-3 font-medium text-ivory transition-colors hover:bg-navy-light disabled:cursor-not-allowed disabled:opacity-60"
              >
                {busy ? "Saving…" : editing ? "Save changes" : "Create user"}
              </button>
              <button
                type="button"
                onClick={closeForm}
                disabled={busy}
                className="rounded-[2px] border border-stone px-6 py-3 font-medium text-navy transition-colors hover:border-copper hover:bg-copper/10 disabled:opacity-60"
              >
                Cancel
              </button>
            </div>
          </form>
        </section>
      ) : null}

      {deleteTarget ? (
        <ConfirmDialog
          open
          title={`Delete “${deleteTarget.name}”?`}
          description="This permanently deletes the team account. Content they created is kept and reassigned to no author. This cannot be undone."
          confirmLabel="Delete user"
          destructive
          busy={busy}
          onConfirm={() => runDelete(deleteTarget)}
          onCancel={() => setDeleteTarget(null)}
        />
      ) : null}
    </div>
  );
}

function UserRowActions({ user, busy, onEdit, onDelete }) {
  return (
    <div className="flex flex-wrap gap-2 md:justify-end">
      <button
        type="button"
        disabled={busy}
        onClick={onEdit}
        className="inline-flex rounded-[2px] border border-stone px-3 py-1.5 text-sm font-medium text-navy transition-colors hover:border-copper hover:bg-copper/10 disabled:opacity-60"
      >
        Edit
      </button>
      <button
        type="button"
        disabled={busy}
        onClick={onDelete}
        className="inline-flex rounded-[2px] border border-error/60 px-3 py-1.5 text-sm font-medium text-error transition-colors hover:bg-error hover:text-ivory disabled:opacity-60"
      >
        Delete
      </button>
    </div>
  );
}
