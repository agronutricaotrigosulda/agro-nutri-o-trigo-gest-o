import { cn } from "@/lib/utils";

/** Valor em Meticais com a moeda "MZN" reduzida a 50% do número. */
export function Money({ value, className, wrap = false }: { value: number | null | undefined; className?: string; wrap?: boolean }) {
  const n = Number(value ?? 0);
  const numberParts = new Intl.NumberFormat("pt-MZ", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).formatToParts(n);
  return (
    <span className={cn("tabular-nums whitespace-nowrap", className)}>
      {wrap ? numberParts.map((part, index) => {
        if (part.type === "decimal") {
          const fraction = numberParts[index + 1];
          return <span key={index} className="whitespace-nowrap">{part.value}{fraction?.type === "fraction" ? fraction.value : ""}</span>;
        }
        if (part.type === "fraction") return null;
        return <span key={index} className="contents">{part.value}{part.type === "group" && <wbr/>}</span>;
      }) : n.toLocaleString("pt-MZ", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
      <span className="ml-0.5 align-baseline text-[0.5em] font-semibold">MZN</span>
    </span>
  );
}

export const ROLE_LABEL: Record<string, string> = {
  socio_fundador: "Sócio Fundador",
  socio: "Sócio",
  gerente: "Gerente/CEO",
  diretor: "Diretor",
  funcionario: "Funcionário",
  vendedor: "Funcionário de Vendas",
};

export const ACCESS_LABEL = {
  socios: "Sócios", gerentes: "Gerentes", rh: "RH",
  financas: "Administrativo / Finanças", marketing: "Gestor de Marketing Digital", funcionario: "Funcionário Simples",
} as const;
export type AccessLevel = keyof typeof ACCESS_LABEL;
export const POSITIONS = ["Gerente e CEO", "Director de RH", "Director Administrativo e Financeiro", "Director Comercial e de Marketing Geral", "Director Geral", "Secretário Executivo", "Gestor de Projetos", "Director de Empreendedorismo", "Director de Agropecuária", "Director Técnico", "Outros"];
