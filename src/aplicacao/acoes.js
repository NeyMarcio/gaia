// O que cada botão com data-acao faz.
import { comemorar } from './comemoracao.js';
import { salvarBackup, verCopias } from './arquivos.js';
import { aplicar, avisar, estado, pintar, tentar, ui } from './nucleo.js';
import * as C from '../dados/comandos.js';
import { areaDe, disciplinas } from '../dominio/areas.js';
import * as J from '../interface/janelas.js';
import { $ } from '../interface/util.js';

const manual = c =>
  J.formulario(
    {
      nome: '',
      codigo: '',
      semestre: ui.semestre || '',
      ch: null,
      nota: null,
      situacao: 'aprovada',
      natureza: null,
      professor: '',
      ...c,
    },
    {
      area: estado.areas[c.codigo] ?? '',
      estado,
      async salvar(d, janela, area) {
        try {
          if (
            await aplicar(e => C.definirArea(C.salvarCursada(e, d, c.id ?? null), d.codigo, area), {
              texto: c.id ? 'Disciplina atualizada.' : 'Disciplina registrada.',
            })
          )
            J.fechar();
        } catch (x) {
          if (x instanceof C.Invalida) J.mostrarErros(janela, x.erros);
          else avisar(x.message, { erro: true });
        }
      },
      async arquivar() {
        if (
          await aplicar(e => C.arquivar(e, c.id), {
            texto: 'Disciplina arquivada.',
            desfazer: () => aplicar(e => C.arquivar(e, c.id, true), { texto: 'Disciplina recuperada.' }),
          })
        )
          J.fechar();
      },
    },
  );
export const acoes = {
  pdf: () => $('arquivo-pdf').click(),
  restaurar: () => $('arquivo-backup').click(),
  backup: salvarBackup,
  copias: verCopias,
  nova: b => manual(b.dataset.situacao ? { situacao: b.dataset.situacao } : {}),
  editar: b => manual(estado.cursadas.find(c => c.id === b.dataset.id)),
  filtrar: b => {
    ui.semestre = b.dataset.semestre;
    pintar();
  },
  mediaDe: b => {
    ui.soAprovadas = !!b.dataset.aprovadas;
    pintar();
  },
  tema: b => aplicar(e => ({ ...e, tema: b.dataset.tema })),
  festa: () => comemorar(),
  limparSim: () => aplicar(C.limparSimulacao, { texto: 'Simulação limpa.' }),
  organizar: () => {
    ui.filtroArea = '';
    J.abrirJanela(
      '<h2 id="janela-titulo">Organizar áreas</h2><div data-area="organizar"></div><div class="acoes"><button class="botao" type="button" data-j="fechar">Pronto</button></div>',
    );
    pintar();
  },
  criarArea: async () => {
    const c = $('janela').querySelector('[data-nova-area]'),
      nome = c.value;
    await tentar(
      s => C.criarArea(s, nome),
      () => {
        const n = $('janela').querySelector('[data-nova-area]');
        n.value = '';
        n.focus();
        return `Área ${nome.trim()} criada.`;
      },
    );
  },
  excluirArea: b => {
    const a = b.dataset.areaNome,
      antes = estado;
    return tentar(
      s => C.excluirArea(s, a),
      () => `Área ${a} excluída. As disciplinas dela voltaram à classificação automática.`,
      () =>
        aplicar(s => ({ ...structuredClone(s), areasProprias: antes.areasProprias, areas: antes.areas }), {
          texto: 'Área recuperada.',
        }),
    );
  },
  curso: () =>
    J.dadosDoCurso(estado, async d => {
      if (await aplicar(e => C.salvarCurso(e, d), { texto: 'Dados do curso atualizados.' })) J.fechar();
    }),
  apagar: () =>
    J.confirmar(
      'Apagar todos os seus dados?',
      '<p>As disciplinas, o CR e as regras saem da GAIA. Uma cópia interna fica guardada neste navegador, em Cópias internas.</p>',
      'Apagar tudo',
      async () => {
        if (await aplicar(C.apagarTudo, { motivo: 'Antes de apagar tudo', texto: 'Dados apagados.' })) J.fechar();
      },
      true,
    ),
};
export async function mover(codigo, area) {
  const antes = new Map(disciplinas(estado).map(d => [d.codigo, areaDe(estado, d)])),
    velha = estado.areas[codigo] ?? '';
  await tentar(
    s => C.definirArea(s, codigo, area),
    () => {
      const junto = disciplinas(estado)
        .filter(d => d.codigo !== codigo && areaDe(estado, d) !== antes.get(d.codigo))
        .map(d => d.nome);
      return `Área atualizada.${junto.length ? ` Também ${junto.length === 1 ? 'mudou' : 'mudaram'}: ${junto.slice(0, 3).join(', ')}${junto.length > 3 ? '…' : ''}.` : ''}`;
    },
    () => aplicar(s => C.definirArea(s, codigo, velha), { texto: 'Mudança desfeita.' }),
  );
}
