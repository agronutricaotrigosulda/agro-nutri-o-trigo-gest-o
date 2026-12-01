import { createFileRoute } from "@tanstack/react-router";
import { ProjectArea } from "@/components/project-area";
import { appHead } from "@/lib/metadata";
export const Route = createFileRoute("/_authenticated/projetos")({
  head: () => appHead("Projectos", "Investimento, faturamento, despesas e rendimento por projecto."),
  component: () => <ProjectArea view="projects" />,
});
