// Histórico fictício, no mesmo desenho do SIGAA. Nenhum dado real.
export const linhas = `UFBA - Universidade Federal da Bahia
Histórico Escolar - Emitido em: 10/01/2030 às 09:05
Nome: ESTUDANTE DE TESTE
Nº do CPF: 000.000.000-00
IAP: 0.5000 CR: 6.7500
Currículo: X99999 - 2028.1
Ingresso: 2028.1 - 01/03/2028 Perfil Inicial: 0
Período Letivo Atual: 3 Prazo para Conclusão (Padrão / Máximo): 2031.2 / 2033.2
Componentes Curriculares Cursados/Cursando
Semestre Componente Curricular CH Nota Situação
MATEMATICA I
2028.1 OB TST001 60 8.0 APR
Dra. FULANA DE TAL (60h)
UM NOME BEM COMPRIDO QUE OCUPA
2028.1 DUAS LINHAS OB TSTB02 60 4.0 REP
FULANO DA SILVA (60h)
UFBA - Universidade Federal da Bahia
Histórico Escolar - Emitido em: 10/01/2030 às 09:05
Componentes Curriculares Cursados/Cursando
Semestre Componente Curricular CH Nota Situação
UM NOME BEM COMPRIDO
2028.2 OB TSTB02 60 7.0 APR
FULANO DA SILVA (30h), BELTRANA
DE SOUZA (30h)
ESTATISTICA I A
2028.2 TST003 60 0.0 REP
MSc. SICRANO (60h)
SEMINÁRIO
2029.1 OP TSTC0004 60 -- MATR
SICRANO (60h)
OFICINA
2029.1 TST005 30 -- TRANC
SICRANO (30h)
GESTÃO À PARTE
2029.1 OB TST006 120 8.0 APR
SICRANO (120h)
Carga Horária e Créditos Integralizados/Pendentes
Obrigatórias Optativos Complementares Total
Exigido 400 h 60 h 40 h 500 h
Integralizado 240 h 0 h 0 h 240 h
Pendente 160 h 60 h 40 h 260 h
Componentes Curriculares Obrigatórios Pendentes:3
Código Componente Curricular CH
TST003 ESTATISTICA I A 60 h
TST007 PROJETO Matriculado 100 h
ENADE ENADE CONCLUINTE PENDENTE 0 h
Equivalências:
Cumpriu TST010 - OUTRA (60h) através de TST001 - MATEMATICA I (60h)
Observações:
- Semestre 2028.2 definido como atípico (exemplo)`.split('\n');
// (8*60 + 4*60 + 7*60 + 8*120) / 300 = 7,0 com a regra; CR do arquivo é 6,75 de propósito
// O mesmo estudante fictício com o curso concluído: 240 h exigidas e nada pendente.
export const linhasConcluido = linhas
  .join('\n')
  .replace('Exigido 400 h 60 h 40 h 500 h', 'Exigido 240 h 0 h 0 h 240 h')
  .replace('Pendente 160 h 60 h 40 h 260 h', 'Pendente 0 h 0 h 0 h 0 h')
  .replace(/Pendentes:3\n[\s\S]*?\nEquivalências/, 'Pendentes:0\nEquivalências')
  .split('\n');
