import { createFileRoute } from "@tanstack/react-router";
import { ProjectArea } from "@/components/project-area";
import { appHead } from "@/lib/metadata";
export const Route = createFileRoute("/_authenticated/tarefas")({
  head: () => appHead("Tarefas", "Tarefas por área e colaborador, prazos e conclusão."),
  component: () => <ProjectArea view="tasks" />,
});
