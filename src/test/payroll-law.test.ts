import { describe, it, expect } from "vitest";
import { irpsMensal, decimoTerceiro, indemnizacao, liquidacaoRescisao } from "@/lib/rules";
describe("IRPS", () => {
  it("isento até 20.249,99", () => expect(irpsMensal(20249.99, 0)).toBe(0));
  it("30.000 sem dependentes = 1.362,50", () => expect(irpsMensal(30000, 0)).toBe(1362.5));
  it("30.000 com 2 dependentes = 1.287,50", () => expect(irpsMensal(30000, 2)).toBe(1287.5));
  it("50.000 sem dependentes = 5.225", () => expect(irpsMensal(50000, 0)).toBe(5225));
  it("200.000 com 5 dependentes usa coluna 4+", () => expect(irpsMensal(200000, 5)).toBe(45905));
  it("20.500 com 1 dependente = 0", () => expect(irpsMensal(20500, 1)).toBe(0));
});
describe("13.º mês", () => {
  it("ano completo 100%", () => expect(decimoTerceiro(30000, "2020-01-01", 2026)).toBe(30000));
  it("admitido em julho = 6/12", () => expect(decimoTerceiro(30000, "2026-07-15", 2026)).toBe(15000));
  it("percentagem 50%", () => expect(decimoTerceiro(30000, "2020-01-01", 2026, 50)).toBe(15000));
});
describe("Rescisão", () => {
  it("económico até 7 salários mínimos: 30 dias/ano", () => expect(indemnizacao(20000, 8400, 6.5, "economico")).toBe(120000));
  it("económico 7-18 SM: 15 dias/ano", () => expect(indemnizacao(90000, 8400, 2, "economico")).toBe(90000));
  it("justa causa do trabalhador: 45 dias/ano", () => expect(indemnizacao(30000, 8400, 2, "justa_causa_trabalhador")).toBe(90000));
  it("justa causa do empregador: zero", () => expect(indemnizacao(30000, 8400, 5, "justa_causa_empregador")).toBe(0));
  it("desconta dívidas", () => expect(liquidacaoRescisao({ base: 30000, salarioMinimo: 8400, anos: 1, motivo: "economico", diasFeriasPorGozar: 10, decimoProporcional: 5000, dividas: 2000 }).total).toBe(43000));
});
