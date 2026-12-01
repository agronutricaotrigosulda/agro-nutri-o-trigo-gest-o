// Regras de negócio puras da Agro-Nutrição Trigo (Manual Mestre + Estatuto).

export type BudgetAlert = "verde" | "amarelo" | "vermelho";

export function permissaoVendas(level: string | undefined, enabled: boolean, status: string | undefined): boolean {
  return status === "ativo" && (level === "socios" || level === "gerentes" || (level === "funcionario" && enabled));
}

/** Saldo restante do orçamento: > 20% verde, <= 20% amarelo, <= 10% vermelho. */
export function budgetAlert(planned: number, spent: number): BudgetAlert {
  if (planned <= 0) return spent > 0 ? "vermelho" : "verde";
  const remaining = (planned - spent) / planned;
  if (remaining <= 0.1) return "vermelho";
  if (remaining <= 0.2) return "amarelo";
  return "verde";
}

/** Distribuição estatutária dos resultados. */
export const RESERVAS = { legal: 0.25, reinvestimento: 0.2, socios: 0.5, social: 0.05 } as const;
export function distribuirLucro(lucro: number) {
  const base = Math.max(0, lucro);
  return {
    legal: base * RESERVAS.legal,
    reinvestimento: base * RESERVAS.reinvestimento,
    socios: base * RESERVAS.socios,
    social: base * RESERVAS.social,
  };
}

/** Quórum qualificado de 70% do capital; qualquer veto de sócio fundador bloqueia. */
export function deliberacao(
  votos: { capital_pct: number; founder: boolean; vote: "favor" | "contra" | "veto" }[],
): "aprovada" | "rejeitada" | "pendente" {
  if (votos.some((v) => v.founder && v.vote === "veto")) return "rejeitada";
  const favor = votos.filter((v) => v.vote === "favor").reduce((s, v) => s + v.capital_pct, 0);
  if (favor >= 70) return "aprovada";
  const contra = votos.filter((v) => v.vote !== "favor").reduce((s, v) => s + v.capital_pct, 0);
  if (contra > 30) return "rejeitada";
  return "pendente";
}

/** Acumulação mensal: contrato indeterminado 12/30; determinado um dia/mês. */
export function feriasAcumuladas(hireDate: Date, today: Date = new Date(), contract = "indeterminado"): number {
  const months = Math.max(0, (today.getUTCFullYear() - hireDate.getUTCFullYear()) * 12 + today.getUTCMonth() - hireDate.getUTCMonth() - (today.getUTCDate() < hireDate.getUTCDate() ? 1 : 0));
  return contract === "determinado" ? months : Math.min(months, 12) + Math.max(0, months - 12) * 2.5;
}

/** Folha salarial: INSS do trabalhador 3%, da empresa 4%; sindicato opcional. */
export function folhaSalarial(base: number, sindicato: boolean, sindicatoPct = 1) {
  const inss = base * 0.03;
  const sind = sindicato ? base * (sindicatoPct / 100) : 0;
  return { base, inss, sindicato: sind, liquido: base - inss - sind, inssEmpresa: base * 0.04 };
}

export function faixaDesempenho(score: number): string {
  if (score < 5) return "Insuficiente";
  if (score < 7) return "Satisfatório";
  if (score < 8.5) return "Bom";
  return "Excelente";
}

/** Comprovativo de falta tem de ser entregue até 48h depois da falta. */
export function faltaDentroDoPrazo(absenceDate: Date, submitted: Date = new Date()): boolean {
  const elapsed = submitted.getTime() - absenceDate.getTime();
  return elapsed >= 0 && elapsed <= 48 * 3600 * 1000;
}

export function mesDescontoFalta(date: string): string {
  const [year = 0, month = 1, day = 1] = date.split("-").map(Number);
  const d = new Date(Date.UTC(year, month - 1 + (day >= 10 ? 1 : 0), 1));
  return d.toISOString().slice(0, 7);
}
export function dataPagamento(period: string, holidays: string[] = []): string {
  const d = new Date(`${period}-20T12:00:00Z`);
  if (d.getUTCDay() === 6) d.setUTCDate(d.getUTCDate() - 1);
  while (d.getUTCDay() === 0 || d.getUTCDay() === 6 || holidays.includes(d.toISOString().slice(0, 10))) d.setUTCDate(d.getUTCDate() + 1);
  return d.toISOString().slice(0, 10);
}
export function bonusProjeto(net: number, companyResources: boolean, submitted: string, today: string): number {
  const start = new Date(submitted); const end = new Date(submitted); end.setUTCFullYear(end.getUTCFullYear() + 1);
  return new Date(today) >= start && new Date(today) < end ? Math.max(0, net) * (companyResources ? 0.08 : 0.1) : 0;
}

/** Venda: desconto até ao teto; preço diferente do calculado exige motivo. */
export function validarVenda(input: {
  basePrice: number;
  discountPct: number;
  maxDiscountPct: number;
  unitPrice: number;
  reason?: string;
}): string | null {
  if (input.discountPct < 0 || input.discountPct > input.maxDiscountPct)
    return `Desconto acima do teto permitido (${input.maxDiscountPct}%)`;
  const expected = Math.round(input.basePrice * (1 - input.discountPct / 100) * 100) / 100;
  if (Math.round(input.unitPrice * 100) / 100 !== expected && !input.reason?.trim())
    return "Preço de exceção exige motivo";
  return null;
}

/** Tarefa em alerta vermelho: não concluída e a vencer em 3 dias ou já vencida. */
export function tarefaUrgente(due: string | null, done: boolean, today: Date = new Date()): boolean {
  if (!due || done) return false;
  return new Date(due).getTime() - today.getTime() <= 3 * 24 * 3600 * 1000;
}

/** Nível de aprovação segundo o valor (MZN). */
export function nivelAprovacao(valor: number): "diretor" | "gerente" | "socios" {
  if (valor <= 50000) return "diretor";
  if (valor <= 500000) return "gerente";
  return "socios";
}

/** IRPS mensal (art. 65-A CIRPS, Lei 11/2025): imposto no limite inferior por dependentes (0..4+) + coeficiente sobre o excesso. */
export const IRPS_TABELA: { min: number; base: (number | null)[]; coef: number }[] = [
  { min: 20250, base: [0, null, null, null, null], coef: 0.1 },
  { min: 20750, base: [50, 0, null, null, null], coef: 0.1 },
  { min: 21000, base: [75, 25, 0, null, null], coef: 0.1 },
  { min: 21250, base: [100, 50, 25, 0, null], coef: 0.1 },
  { min: 21750, base: [150, 100, 75, 50, 0], coef: 0.1 },
  { min: 22250, base: [200, 150, 125, 100, 50], coef: 0.15 },
  { min: 32750, base: [1775, 1725, 1700, 1675, 1625], coef: 0.2 },
  { min: 60750, base: [7375, 7325, 7300, 7275, 7225], coef: 0.25 },
  { min: 144750, base: [28375, 28325, 28300, 28275, 28225], coef: 0.32 },
];
export function irpsMensal(bruto: number, dependentes: number): number {
  const d = Math.min(4, Math.max(0, Math.floor(dependentes)));
  const row = [...IRPS_TABELA].reverse().find((r) => bruto >= r.min);
  if (!row) return 0;
  const base = row.base[d];
  if (base === null || base === undefined) return 0;
  return Math.round((base + (bruto - row.min) * row.coef) * 100) / 100;
}

/** 13.º mês: proporcional aos meses trabalhados no ano × percentagem definida pela gestão; sem descontos. */
export function decimoTerceiro(base: number, hireDate: string, year: number, pct = 100): number {
  const h = new Date(hireDate);
  const meses = h.getUTCFullYear() < year ? 12 : h.getUTCFullYear() > year ? 0 : 12 - h.getUTCMonth();
  return Math.round(base * (meses / 12) * (pct / 100) * 100) / 100;
}

export type MotivoRescisao = "economico" | "justa_causa_trabalhador" | "justa_causa_empregador" | "acordo" | "fim_prazo";
/** Indemnização (Lei 13/2023): art. 141 económico 30/15/5 dias por ano completo conforme múltiplos do salário mínimo; art. 139 trabalhador com justa causa 45 dias/ano proporcional. */
export function indemnizacao(base: number, salarioMinimo: number, anos: number, motivo: MotivoRescisao): number {
  const dia = base / 30;
  if (motivo === "economico") {
    const m = base / salarioMinimo;
    const dias = m <= 7 ? 30 : m <= 18 ? 15 : 5;
    return Math.round(Math.floor(anos) * dias * dia * 100) / 100;
  }
  if (motivo === "justa_causa_trabalhador") return Math.round(anos * 45 * dia * 100) / 100;
  return 0;
}
export function liquidacaoRescisao(i: { base: number; salarioMinimo: number; anos: number; motivo: MotivoRescisao; diasFeriasPorGozar: number; decimoProporcional: number; dividas: number }) {
  const ind = indemnizacao(i.base, i.salarioMinimo, i.anos, i.motivo);
  const ferias = Math.round((i.base / 30) * i.diasFeriasPorGozar * 100) / 100;
  const bruto = ind + ferias + i.decimoProporcional;
  return { indemnizacao: ind, ferias, decimo: i.decimoProporcional, dividas: i.dividas, total: Math.round((bruto - i.dividas) * 100) / 100 };
}
