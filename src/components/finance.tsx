"use client";

import { Pencil, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { deleteContribution, saveContribution, saveFinancialGoal } from "@/actions/finance";
import { formatDate } from "@/lib/dates";
import { centsToInput, formatBRL } from "@/lib/money";
import type { ContributionView } from "@/lib/queries";
import { contributionSchema, financialGoalSchema } from "@/lib/validation/finance";
import { Button, IconButton, type ButtonVariant } from "./ui/button";
import { Field, FormMessage } from "./ui/field";
import { ConfirmModal, Modal } from "./ui/modal";
import { useForm } from "./ui/use-form";

type FinancialGoalView = { title: string; description: string | null; targetCents: number };
export type ContributionOptions = { members: { id: string; name: string }[]; currentUserId: string; today: string };

function FinancialGoalForm({ goal, onDone }: { goal?: FinancialGoalView; onDone: () => void }) {
  const form = useForm(financialGoalSchema, saveFinancialGoal, onDone);
  return (
    <form onSubmit={form.onSubmit} noValidate className="space-y-4">
      <Field label="Título" errors={form.errors.title}>
        {(props) => (
          <input
            {...props}
            name="title"
            defaultValue={goal?.title}
            placeholder="Entrada do apartamento"
            maxLength={120}
            autoFocus
          />
        )}
      </Field>
      <Field label="Valor da meta (R$)" errors={form.errors.target}>
        {(props) => (
          <input
            {...props}
            name="target"
            inputMode="decimal"
            placeholder="20.000,00"
            defaultValue={goal && centsToInput(goal.targetCents)}
          />
        )}
      </Field>
      <Field label="Descrição (opcional)" errors={form.errors.description}>
        {(props) => (
          <textarea {...props} name="description" rows={3} defaultValue={goal?.description ?? ""} maxLength={500} />
        )}
      </Field>
      <FormMessage>{form.result?.message}</FormMessage>
      <div className="flex flex-wrap justify-end gap-2">
        <Button variant="outline" onClick={onDone}>
          Cancelar
        </Button>
        <Button type="submit" disabled={form.pending}>
          {form.pending ? "Salvando…" : "Salvar meta"}
        </Button>
      </div>
    </form>
  );
}

export function FinancialGoalButton({ goal }: { goal?: FinancialGoalView }) {
  const [open, setOpen] = useState(false);
  const title = goal ? "Editar meta financeira" : "Definir meta financeira";
  return (
    <>
      <Button variant={goal ? "outline" : "primary"} onClick={() => setOpen(true)}>
        {goal ? "Editar meta" : title}
      </Button>
      {open && (
        <Modal title={title} onClose={() => setOpen(false)}>
          <FinancialGoalForm goal={goal} onDone={() => setOpen(false)} />
        </Modal>
      )}
    </>
  );
}

function ContributionForm({
  contribution,
  options,
  onDone,
}: {
  contribution?: ContributionView;
  options: ContributionOptions;
  onDone: () => void;
}) {
  const form = useForm(contributionSchema, (input) => saveContribution(contribution?.id ?? null, input), onDone);
  return (
    <form onSubmit={form.onSubmit} noValidate className="space-y-4">
      <Field label="Valor (R$)" errors={form.errors.amount}>
        {(props) => (
          <input
            {...props}
            name="amount"
            inputMode="decimal"
            placeholder="500,00"
            defaultValue={contribution && centsToInput(contribution.amountCents)}
            autoFocus
          />
        )}
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Data do aporte" errors={form.errors.date}>
          {(props) => <input {...props} type="date" name="date" defaultValue={contribution?.date ?? options.today} />}
        </Field>
        <Field label="Quem fez" errors={form.errors.contributorId}>
          {(props) => (
            <select
              {...props}
              name="contributorId"
              defaultValue={contribution ? (contribution.contributorId ?? "") : options.currentUserId}
            >
              {options.members.map((member) => (
                <option key={member.id} value={member.id}>
                  {member.name}
                </option>
              ))}
              <option value="">Nós dois</option>
            </select>
          )}
        </Field>
      </div>
      <Field label="Observação (opcional)" errors={form.errors.note}>
        {(props) => <input {...props} name="note" defaultValue={contribution?.note ?? ""} maxLength={300} />}
      </Field>
      <FormMessage>{form.result?.message}</FormMessage>
      <div className="flex flex-wrap justify-end gap-2">
        <Button variant="outline" onClick={onDone}>
          Cancelar
        </Button>
        <Button type="submit" disabled={form.pending}>
          {form.pending ? "Salvando…" : contribution ? "Salvar alterações" : "Registrar aporte"}
        </Button>
      </div>
    </form>
  );
}

export function NewContributionButton({
  options,
  variant,
}: {
  options: ContributionOptions;
  variant?: ButtonVariant;
}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button variant={variant} onClick={() => setOpen(true)}>
        <Plus size={18} aria-hidden />
        Novo aporte
      </Button>
      {open && (
        <Modal title="Novo aporte" onClose={() => setOpen(false)}>
          <ContributionForm options={options} onDone={() => setOpen(false)} />
        </Modal>
      )}
    </>
  );
}

function ContributionItem({ contribution, options }: { contribution: ContributionView; options: ContributionOptions }) {
  const [dialog, setDialog] = useState<"edit" | "delete">();
  const amount = formatBRL(contribution.amountCents);
  const date = formatDate(contribution.date);
  return (
    <li className="flex items-center gap-2 py-3">
      <div className="min-w-0 flex-1">
        <p className="font-semibold tabular-nums">{amount}</p>
        <p className="text-muted text-sm break-words">
          <time dateTime={contribution.date}>{date}</time>, {contribution.contributorName}
        </p>
        {contribution.note && <p className="mt-0.5 text-sm break-words">{contribution.note}</p>}
      </div>
      <IconButton label={`Editar aporte de ${amount} em ${date}`} onClick={() => setDialog("edit")}>
        <Pencil size={18} aria-hidden />
      </IconButton>
      <IconButton label={`Excluir aporte de ${amount} em ${date}`} onClick={() => setDialog("delete")}>
        <Trash2 size={18} aria-hidden />
      </IconButton>

      {dialog === "edit" && (
        <Modal title="Editar aporte" onClose={() => setDialog(undefined)}>
          <ContributionForm contribution={contribution} options={options} onDone={() => setDialog(undefined)} />
        </Modal>
      )}
      {dialog === "delete" && (
        <ConfirmModal
          title="Excluir este aporte?"
          description={`O aporte de ${amount} em ${date} sairá do total acumulado. Não dá para desfazer.`}
          confirmLabel="Excluir aporte"
          action={() => deleteContribution(contribution.id)}
          onClose={() => setDialog(undefined)}
        />
      )}
    </li>
  );
}

export function ContributionList({
  contributions,
  options,
}: {
  contributions: ContributionView[];
  options: ContributionOptions;
}) {
  if (contributions.length === 0)
    return <p className="text-muted py-3">Nenhum aporte ainda. O primeiro já move a barra.</p>;
  return (
    <ul className="divide-line divide-y">
      {contributions.map((contribution) => (
        <ContributionItem key={contribution.id} contribution={contribution} options={options} />
      ))}
    </ul>
  );
}
