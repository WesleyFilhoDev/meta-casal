"use client";

import { CircleCheck, Pencil, Plus, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useOptimistic, useState, useTransition } from "react";
import { deleteGoal, saveGoal, setGoalStatus } from "@/actions/goals";
import { GOAL_YEAR } from "@/lib/constants";
import { formatDate } from "@/lib/dates";
import type { GoalView } from "@/lib/queries";
import {
  CATEGORY_LABEL,
  GOAL_CATEGORIES,
  GOAL_STATUSES,
  goalSchema,
  STATUS_LABEL,
  type GoalStatus,
} from "@/lib/validation/goals";
import { Button, IconButton } from "./ui/button";
import { Field, FormMessage } from "./ui/field";
import { ConfirmModal, Modal } from "./ui/modal";
import { runAction, useForm } from "./ui/use-form";

function GoalForm({ goal, onDone }: { goal?: GoalView; onDone: () => void }) {
  const form = useForm(goalSchema, (input) => saveGoal(goal?.id ?? null, input), onDone);
  return (
    <form onSubmit={form.onSubmit} noValidate className="space-y-4">
      <Field label="Título" errors={form.errors.title}>
        {(props) => <input {...props} name="title" defaultValue={goal?.title} maxLength={120} autoFocus />}
      </Field>
      <Field label="Descrição (opcional)" errors={form.errors.description}>
        {(props) => (
          <textarea {...props} name="description" defaultValue={goal?.description ?? ""} rows={3} maxLength={1000} />
        )}
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Categoria" errors={form.errors.category}>
          {(props) => (
            <select {...props} name="category" defaultValue={goal?.category ?? "VIAGEM"}>
              {GOAL_CATEGORIES.map((value) => (
                <option key={value} value={value}>
                  {CATEGORY_LABEL[value]}
                </option>
              ))}
            </select>
          )}
        </Field>
        <Field label="Status" errors={form.errors.status}>
          {(props) => (
            <select {...props} name="status" defaultValue={goal?.status ?? "PENDENTE"}>
              {GOAL_STATUSES.map((value) => (
                <option key={value} value={value}>
                  {STATUS_LABEL[value]}
                </option>
              ))}
            </select>
          )}
        </Field>
      </div>
      <Field label="Data-alvo" errors={form.errors.targetDate}>
        {(props) => (
          <input
            {...props}
            type="date"
            name="targetDate"
            min={`${GOAL_YEAR}-01-01`}
            max={`${GOAL_YEAR}-12-31`}
            defaultValue={goal?.targetDate ?? `${GOAL_YEAR}-12-31`}
          />
        )}
      </Field>
      <FormMessage>{form.result?.message}</FormMessage>
      <div className="flex flex-wrap justify-end gap-2">
        <Button variant="outline" onClick={onDone}>
          Cancelar
        </Button>
        <Button type="submit" disabled={form.pending}>
          {form.pending ? "Salvando…" : goal ? "Salvar alterações" : "Criar meta"}
        </Button>
      </div>
    </form>
  );
}

export function NewGoalButton() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button onClick={() => setOpen(true)}>
        <Plus size={18} aria-hidden />
        Nova meta
      </Button>
      {open && (
        <Modal title="Nova meta" onClose={() => setOpen(false)}>
          <GoalForm onDone={() => setOpen(false)} />
        </Modal>
      )}
    </>
  );
}

export function GoalItem({ goal }: { goal: GoalView }) {
  const [dialog, setDialog] = useState<"edit" | "delete">();
  const [status, setStatus] = useOptimistic(goal.status);
  const [pending, startTransition] = useTransition();
  const [message, setMessage] = useState<string>();
  const done = status === "CONCLUIDA";

  function changeStatus(next: GoalStatus) {
    startTransition(async () => {
      setStatus(next);
      const result = await runAction(() => setGoalStatus(goal.id, next));
      setMessage(result?.message);
    });
  }

  return (
    <li className="p-5 sm:px-6">
      <div className="flex items-start gap-3">
        <div className="min-w-0 flex-1">
          <h3 className="flex items-start gap-2 text-xl leading-snug break-words">
            {done && <CircleCheck size={20} aria-hidden className="text-primary-text mt-1 shrink-0" />}
            <span className="min-w-0">{goal.title}</span>
          </h3>
          {goal.description && (
            <p className="text-muted mt-1 break-words whitespace-pre-line">{goal.description}</p>
          )}
          <p className="text-muted mt-2 text-sm">
            {CATEGORY_LABEL[goal.category]}, até <time dateTime={goal.targetDate}>{formatDate(goal.targetDate)}</time>
          </p>
        </div>
        <div className="-mt-1 -mr-2 flex">
          <IconButton label={`Editar meta ${goal.title}`} onClick={() => setDialog("edit")}>
            <Pencil size={18} aria-hidden />
          </IconButton>
          <IconButton label={`Excluir meta ${goal.title}`} onClick={() => setDialog("delete")}>
            <Trash2 size={18} aria-hidden />
          </IconButton>
        </div>
      </div>
      <select
        aria-label={`Status da meta ${goal.title}`}
        value={status}
        disabled={pending}
        onChange={(event) => changeStatus(event.target.value as GoalStatus)}
        className={`mt-3 min-h-11 rounded-lg px-3 font-medium ${
          done ? "bg-primary text-on-primary" : "bg-soft text-ink"
        }`}
      >
        {GOAL_STATUSES.map((value) => (
          <option key={value} value={value} className="text-ink bg-white">
            {STATUS_LABEL[value]}
          </option>
        ))}
      </select>
      <FormMessage>{message}</FormMessage>

      {dialog === "edit" && (
        <Modal title="Editar meta" onClose={() => setDialog(undefined)}>
          <GoalForm goal={goal} onDone={() => setDialog(undefined)} />
        </Modal>
      )}
      {dialog === "delete" && (
        <ConfirmModal
          title="Excluir esta meta?"
          description={`“${goal.title}” será excluída para vocês dois. Não dá para desfazer.`}
          confirmLabel="Excluir meta"
          action={() => deleteGoal(goal.id)}
          onClose={() => setDialog(undefined)}
        />
      )}
    </li>
  );
}

export function GoalFilters({ status, category }: { status?: string; category?: string }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  function apply(name: string, value: string) {
    const params = new URLSearchParams();
    for (const [key, current] of Object.entries({ status, categoria: category, [name]: value }))
      if (current) params.set(key, current);
    startTransition(() => router.replace(`/metas${params.size ? `?${params}` : ""}`, { scroll: false }));
  }

  return (
    <div className="grid grid-cols-2 gap-3 sm:max-w-md" aria-busy={pending}>
      <Field label="Status">
        {(props) => (
          <select {...props} value={status ?? ""} onChange={(event) => apply("status", event.target.value)}>
            <option value="">Todos</option>
            {GOAL_STATUSES.map((value) => (
              <option key={value} value={value}>
                {STATUS_LABEL[value]}
              </option>
            ))}
          </select>
        )}
      </Field>
      <Field label="Categoria">
        {(props) => (
          <select {...props} value={category ?? ""} onChange={(event) => apply("categoria", event.target.value)}>
            <option value="">Todas</option>
            {GOAL_CATEGORIES.map((value) => (
              <option key={value} value={value}>
                {CATEGORY_LABEL[value]}
              </option>
            ))}
          </select>
        )}
      </Field>
    </div>
  );
}
