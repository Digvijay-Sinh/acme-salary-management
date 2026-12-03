"use client";

import * as React from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { Download, Plus, ShieldCheck, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  AccentTile,
  BentoCard,
  InnerPanel,
} from "@/components/shared/bento-card";
import { DataTable, type DataTableColumn } from "@/components/shared/data-table";
import {
  ActionChip,
  StatusChip,
  type CompensationBandStatus,
} from "@/components/shared/status-chip";
import { ThemeToggle } from "@/components/shared/theme-toggle";
import { Typography } from "@/components/shared/typography";
import {
  FormCheckbox,
  FormInput,
  FormSelect,
  FormTextarea,
  NumberInput,
  PasswordInput,
  SearchInput,
} from "@/components/shared/form";

const employeeFormSchema = z.object({
  fullName: z.string().min(2, "Enter at least 2 characters"),
  email: z.string().email("Enter a valid work email"),
  department: z.string().min(1, "Select a department"),
  baseSalary: z.string().min(1, "Enter base salary"),
  password: z.string().min(6, "Password must be at least 6 characters"),
  notes: z.string().optional(),
  confirmPolicy: z.boolean().refine((val) => val, {
    message: "Please confirm band review policy",
  }),
});

type EmployeeFormValues = z.infer<typeof employeeFormSchema>;

interface SampleEmployee {
  id: string;
  name: string;
  role: string;
  salary: string;
  status: CompensationBandStatus;
}

const SAMPLE_EMPLOYEES: SampleEmployee[] = [
  {
    id: "ACM-8841",
    name: "Aarav Mehta",
    role: "Staff Engineer",
    salary: "$168,000",
    status: "within-band",
  },
  {
    id: "ACM-8842",
    name: "Clara Lindqvist",
    role: "Senior Product Designer",
    salary: "$142,500",
    status: "below-band",
  },
  {
    id: "ACM-8843",
    name: "Maya Lin",
    role: "Principal PM",
    salary: "$195,000",
    status: "above-band",
  },
];

const TABLE_COLUMNS: DataTableColumn<SampleEmployee>[] = [
  { key: "id", header: "ID", cell: (row) => row.id },
  { key: "name", header: "Employee", cell: (row) => row.name },
  { key: "role", header: "Role", cell: (row) => row.role },
  {
    key: "salary",
    header: "Base pay",
    align: "right",
    cell: (row) => row.salary,
  },
  {
    key: "status",
    header: "Band status",
    cell: (row) => <StatusChip status={row.status} />,
  },
];

export function DesignSystemShowcase() {
  const [selectedIds, setSelectedIds] = React.useState<string[]>(["ACM-8842"]);
  const [activeFilter, setActiveFilter] = React.useState("all");
  const [submittedName, setSubmittedName] = React.useState<string | null>(null);

  const form = useForm<EmployeeFormValues>({
    resolver: zodResolver(employeeFormSchema),
    defaultValues: {
      fullName: "",
      email: "",
      department: "",
      baseSalary: "",
      password: "",
      notes: "",
      confirmPolicy: false,
    },
  });

  function onSubmit(values: EmployeeFormValues) {
    setSubmittedName(values.fullName);
  }

  return (
    <main className="mx-auto flex w-full max-w-7xl flex-col gap-unit-6 px-unit-4 py-unit-6 sm:px-unit-6">
      <header className="flex flex-wrap items-center justify-between gap-unit-4">
        <div className="flex flex-col gap-unit-1">
          <Typography as="h1" variant="lg">
            ACME Pay — Soft Bento
          </Typography>
          <Typography variant="xs">
            Reusable shadcn/ui primitives and form components synced with the design system.
          </Typography>
        </div>
        <div className="flex items-center gap-unit-2">
          <ThemeToggle />
          <Button variant="outline" size="sm">
            <Download />
            <span>Export to Excel</span>
          </Button>
          <Button variant="default" size="sm">
            <Plus />
            <span>Add employee</span>
          </Button>
        </div>
      </header>

      <section className="grid grid-cols-1 gap-unit-4 lg:grid-cols-12">
        <BentoCard
          variant="accent"
          title="Total annual payroll"
          description="Active US & IN compensation bands"
          action={
            <AccentTile tone="neutral">
              <Users />
            </AccentTile>
          }
          className="lg:col-span-4"
        >
          <Typography as="p" variant="stat" tone="accent">
            $4,820,500
          </Typography>
        </BentoCard>

        <BentoCard
          title="Buttons & status chips"
          description="Sentence-case actions and accessible status indicators"
          className="lg:col-span-8"
        >
          <div className="flex flex-col gap-unit-4">
            <div className="flex flex-wrap items-center gap-unit-2">
              <Button variant="default">Review band</Button>
              <Button variant="accent">Flag out of band</Button>
              <Button variant="outline">Cancel</Button>
              <Button variant="secondary">Save draft</Button>
              <Button variant="ghost">Reset</Button>
              <Button variant="destructive">Remove</Button>
            </div>
            <InnerPanel className="flex flex-wrap items-center gap-unit-2">
              <StatusChip status="within-band" />
              <StatusChip status="below-band" />
              <StatusChip status="above-band" />
              <StatusChip status="active" />
              <StatusChip status="selected" />
              <StatusChip status="neutral" />
            </InnerPanel>
            <div className="flex flex-wrap items-center gap-unit-2">
              {(["all", "within", "attention"] as const).map((key) => (
                <ActionChip
                  key={key}
                  selected={activeFilter === key}
                  onClick={() => setActiveFilter(key)}
                >
                  {key === "all"
                    ? "All employees"
                    : key === "within"
                      ? "Within band"
                      : "Needs review"}
                </ActionChip>
              ))}
            </div>
          </div>
        </BentoCard>
      </section>

      <section className="grid grid-cols-1 gap-unit-4 lg:grid-cols-12">
        <BentoCard
          title="Predefined form components"
          description="React Hook Form + Zod validated fields"
          action={
            <AccentTile tone="purple">
              <ShieldCheck />
            </AccentTile>
          }
          className="lg:col-span-5"
        >
          <form
            onSubmit={form.handleSubmit(onSubmit)}
            className="flex flex-col gap-unit-4"
            noValidate
          >
            <SearchInput placeholder="Quick find employee..." />
            <FormInput
              control={form.control}
              name="fullName"
              label="Full name"
              placeholder="e.g. Clara Lindqvist"
              required
            />
            <FormInput
              control={form.control}
              name="email"
              type="email"
              label="Work email"
              placeholder="name@acme.com"
              required
            />
            <div className="grid grid-cols-1 gap-unit-3 sm:grid-cols-2">
              <FormSelect
                control={form.control}
                name="department"
                label="Department"
                placeholder="Select department"
                required
                options={[
                  { label: "Engineering", value: "eng" },
                  { label: "Product Design", value: "design" },
                  { label: "People & HR", value: "hr" },
                ]}
              />
              <NumberInput
                control={form.control}
                name="baseSalary"
                label="Base salary"
                prefix="$"
                placeholder="145000"
                required
              />
            </div>
            <PasswordInput
              control={form.control}
              name="password"
              label="Manager PIN"
              placeholder="Enter password"
              required
            />
            <FormTextarea
              control={form.control}
              name="notes"
              label="Review notes"
              placeholder="Optional compensation band rationale"
            />
            <FormCheckbox
              control={form.control}
              name="confirmPolicy"
              label="Confirm compensation band alignment"
              description="Changes are logged in the audit trail."
            />
            <div className="flex items-center justify-between gap-unit-3">
              <Button type="submit">Add employee</Button>
              {submittedName && (
                <Typography variant="xs" tone="green">
                  Validated: {submittedName}
                </Typography>
              )}
            </div>
          </form>
        </BentoCard>

        <BentoCard
          title="Selectable data table"
          description="Tabular figures and yellow row selection"
          className="lg:col-span-7"
        >
          <DataTable
            data={SAMPLE_EMPLOYEES}
            columns={TABLE_COLUMNS}
            getRowId={(row) => row.id}
            selectable
            selectedIds={selectedIds}
            onSelectionChange={setSelectedIds}
          />
        </BentoCard>
      </section>
    </main>
  );
}
