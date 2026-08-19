
let TODOS_PRODUTOS = [];
let ID_PARA_EXCLUIR = null;

const el = {
  corpoTabela: () => document.getElementById("corpo-tabela-produtos"),
  tabela: () => document.getElementById("tabela-produtos"),
  vazio: () => document.getElementById("estado-vazio"),
  contador: () => document.getElementById("contador-produtos"),
  busca: () => document.getElementById("campo-busca"),
  modalProduto: () => document.getElementById("modal-produto"),
  modalConfirmar: () => document.getElementById("modal-confirmar"),
  form: () => document.getElementById("form-produto"),
  tituloModal: () => document.getElementById("titulo-modal"),
};

function aplicarFiltrosEBusca(produtos) {
  const termo = el.busca().value.trim().toLowerCase();
  const status = document.getElementById("filtro-status").value;
  const dataInicio = document.getElementById("filtro-data-inicio").value;
  const dataFim = document.getElementById("filtro-data-fim").value;
  const precoMin = document.getElementById("filtro-preco-min").value;
  const precoMax = document.getElementById("filtro-preco-max").value;

  return produtos.filter((p) => {
    if (termo && !p.nome.toLowerCase().includes(termo) && !p.imei.includes(termo)) {
      return false;
    }
    if (status && p.status !== status) return false;

    if (dataInicio) {
      const inicio = new Date(dataInicio + "T00:00:00");
      if (new Date(p.dataCadastro) < inicio) return false;
    }
    if (dataFim) {
      const fim = new Date(dataFim + "T23:59:59");
      if (new Date(p.dataCadastro) > fim) return false;
    }
    if (precoMin && p.valorVenda < Number(precoMin)) return false;
    if (precoMax && p.valorVenda > Number(precoMax)) return false;

    return true;
  });
}

function renderTabela() {
  const produtosFiltrados = aplicarFiltrosEBusca(TODOS_PRODUTOS);
  const corpo = el.corpoTabela();
  const tabela = el.tabela();
  const vazio = el.vazio();

  el.contador().textContent = `${TODOS_PRODUTOS.length} produto${TODOS_PRODUTOS.length === 1 ? "" : "s"} cadastrado${TODOS_PRODUTOS.length === 1 ? "" : "s"}`;

  if (produtosFiltrados.length === 0) {
    tabela.style.display = "none";
    vazio.style.display = "block";
    document.getElementById("titulo-vazio").textContent =
      TODOS_PRODUTOS.length === 0
        ? "Nenhum produto cadastrado ainda"
        : "Nenhum produto encontrado";
    document.getElementById("texto-vazio").textContent =
      TODOS_PRODUTOS.length === 0
        ? 'Clique em "Novo produto" para cadastrar o primeiro iPhone da loja.'
        : "Tente ajustar a busca ou os filtros aplicados.";
    return;
  }

  tabela.style.display = "table";
  vazio.style.display = "none";

  corpo.innerHTML = produtosFiltrados
    .map((p, i) => {
      const temVenda = p.valorVenda !== null && p.valorVenda !== undefined;
      const lucroClasse = !temVenda ? "" : p.lucro >= 0 ? "lucro-positivo" : "lucro-negativo";
      const vendaTexto = temVenda ? Utils.formatCurrency(p.valorVenda) : "—";
      const lucroTexto = temVenda ? Utils.formatCurrency(p.lucro) : "—";
      const badgeClasse = p.status === "Vendido" ? "badge--vendido" : "badge--estoque";
      const acaoStatus =
        p.status === "Vendido"
          ? `<button class="btn btn--ghost btn--icon" data-acao="estoque" data-id="${p.id}" title="Marcar como em estoque">
               <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" width="15" height="15"><path d="M3 12a9 9 0 109-9 9.75 9.75 0 00-6.74 2.74L3 8"/><path d="M3 3v5h5"/></svg>
             </button>`
          : `<button class="btn btn--ghost btn--icon" data-acao="vender" data-id="${p.id}" title="Marcar como vendido">
               <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" width="15" height="15"><path d="M20 6L9 17l-5-5"/></svg>
             </button>`;

      return `
        <tr style="animation-delay:${Math.min(i, 10) * 40}ms">
          <td class="nome-cell" data-label="Produto">${Utils.escapeHTML(p.nome)}</td>
          <td data-label="IMEI">${Utils.escapeHTML(p.imei)}</td>
          <td data-label="Custo final">${Utils.formatCurrency(p.custoFinal)}</td>
          <td data-label="Venda">${vendaTexto}</td>
          <td data-label="Lucro" class="${lucroClasse}">${lucroTexto}</td>
          <td data-label="Cadastro">${Utils.formatDateShort(p.dataCadastro)}</td>
          <td data-label="Status"><span class="badge ${badgeClasse}">${p.status}</span></td>
          <td data-label="Ações">
            <div class="row-actions">
              ${acaoStatus}
              <button class="btn btn--ghost btn--icon" data-acao="editar" data-id="${p.id}" title="Editar">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" width="15" height="15"><path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7"/><path d="M18.5 2.5a2.12 2.12 0 013 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
              </button>
              <button class="btn btn--danger btn--icon" data-acao="excluir" data-id="${p.id}" title="Excluir">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" width="15" height="15"><path d="M3 6h18M8 6V4a2 2 0 012-2h4a2 2 0 012 2v2m3 0l-1 14a2 2 0 01-2 2H7a2 2 0 01-2-2L4 6h16z"/></svg>
              </button>
            </div>
          </td>
        </tr>`;
    })
    .join("");
}

async function recarregarProdutos() {
  TODOS_PRODUTOS = await DB.getAllProdutos();
  renderTabela();
}

function abrirModalNovo() {
  el.form().reset();
  document.getElementById("produto-id").value = "";
  el.tituloModal().textContent = "Novo produto";
  document.getElementById("btn-salvar-produto").textContent = "Salvar produto";
  limparErrosForm();
  atualizarPreviewLucro();
  el.modalProduto().classList.add("aberto");
  setTimeout(() => document.getElementById("produto-nome").focus(), 80);
}

function abrirModalEdicao(produto) {
  el.form().reset();
  document.getElementById("produto-id").value = produto.id;
  document.getElementById("produto-nome").value = produto.nome;
  document.getElementById("produto-imei").value = produto.imei;
  document.getElementById("produto-custo").value = produto.custoFinal;
  document.getElementById("produto-venda").value = produto.valorVenda;
  el.tituloModal().textContent = "Editar produto";
  document.getElementById("btn-salvar-produto").textContent = "Salvar alterações";
  limparErrosForm();
  atualizarPreviewLucro();
  el.modalProduto().classList.add("aberto");
}

function fecharModalProduto() {
  el.modalProduto().classList.remove("aberto");
}

function limparErrosForm() {
  document.querySelectorAll(".field__error").forEach((e) => e.classList.remove("visivel"));
  document.querySelectorAll(".field input").forEach((i) => i.classList.remove("invalid"));
}

function atualizarPreviewLucro() {
  const custo = Number(document.getElementById("produto-custo").value) || 0;
  const vendaStr = document.getElementById("produto-venda").value;
  const previewEl = document.getElementById("preview-lucro");

  if (vendaStr === "") {
    previewEl.textContent = "— (defina ao vender)";
    previewEl.classList.remove("positivo", "negativo");
    return;
  }

  const lucro = Number(vendaStr) - custo;
  previewEl.textContent = Utils.formatCurrency(lucro);
  previewEl.classList.toggle("positivo", lucro >= 0);
  previewEl.classList.toggle("negativo", lucro < 0);
}

async function salvarProduto(evento) {
  evento.preventDefault();
  limparErrosForm();

  const id = document.getElementById("produto-id").value;
  const nome = document.getElementById("produto-nome").value.trim();
  const imei = document.getElementById("produto-imei").value.trim();
  const custo = document.getElementById("produto-custo").value;
  const venda = document.getElementById("produto-venda").value;

  let valido = true;

  if (!nome) {
    mostrarErroCampo("produto-nome", "erro-nome", "Informe o nome do produto.");
    valido = false;
  }
  if (!imei) {
    mostrarErroCampo("produto-imei", "erro-imei", "Informe o IMEI do produto.");
    valido = false;
  }
  if (custo === "" || Number(custo) < 0) valido = false;
  if (venda !== "" && Number(venda) < 0) valido = false;

  if (!valido) return;

  const botaoSalvar = document.getElementById("btn-salvar-produto");
  botaoSalvar.disabled = true;

  try {
    if (id) {
      await DB.updateProduto(Number(id), {
        nome,
        imei,
        custoFinal: custo,
        valorVenda: venda,
      });
      Utils.showToast("Produto atualizado com sucesso!", "sucesso");
    } else {
      await DB.addProduto({ nome, imei, custoFinal: custo, valorVenda: venda });
      Utils.showToast("Produto cadastrado com sucesso!", "sucesso");
    }
    fecharModalProduto();
    await recarregarProdutos();
  } catch (erro) {
    if (String(erro.message).toLowerCase().includes("imei")) {
      mostrarErroCampo("produto-imei", "erro-imei", erro.message);
    } else {
      Utils.showToast(erro.message || "Erro ao salvar produto.", "erro");
    }
  } finally {
    botaoSalvar.disabled = false;
  }
}

function mostrarErroCampo(idCampo, idErro, mensagem) {
  const campo = document.getElementById(idCampo);
  const erro = document.getElementById(idErro);
  campo.classList.add("invalid");
  erro.textContent = mensagem;
  erro.classList.add("visivel");
}

function abrirConfirmacaoExclusao(id, nome) {
  ID_PARA_EXCLUIR = id;
  document.getElementById("nome-produto-excluir").textContent = nome;
  el.modalConfirmar().classList.add("aberto");
}

function fecharConfirmacaoExclusao() {
  ID_PARA_EXCLUIR = null;
  el.modalConfirmar().classList.remove("aberto");
}

async function confirmarExclusao() {
  if (ID_PARA_EXCLUIR == null) return;
  try {
    await DB.deleteProduto(ID_PARA_EXCLUIR);
    Utils.showToast("Produto excluído.", "info");
    fecharConfirmacaoExclusao();
    await recarregarProdutos();
  } catch (erro) {
    Utils.showToast("Erro ao excluir produto.", "erro");
  }
}

function abrirModalVenda(produto) {
  document.getElementById("form-venda").reset();
  document.getElementById("venda-produto-id").value = produto.id;
  document.getElementById("venda-produto-nome").textContent = produto.nome;
  if (produto.valorVenda !== null && produto.valorVenda !== undefined) {
    document.getElementById("venda-valor").value = produto.valorVenda;
  }
  document.getElementById("erro-venda-valor").classList.remove("visivel");
  document.getElementById("venda-valor").classList.remove("invalid");
  atualizarPreviewLucroVenda(produto.custoFinal);
  document.getElementById("modal-venda").classList.add("aberto");
  setTimeout(() => document.getElementById("venda-valor").focus(), 80);
}

function fecharModalVenda() {
  document.getElementById("modal-venda").classList.remove("aberto");
}

function atualizarPreviewLucroVenda(custoFinal) {
  const venda = Number(document.getElementById("venda-valor").value) || 0;
  const lucro = venda - custoFinal;
  const previewEl = document.getElementById("preview-lucro-venda");
  previewEl.textContent = Utils.formatCurrency(lucro);
  previewEl.classList.toggle("positivo", lucro >= 0);
  previewEl.classList.toggle("negativo", lucro < 0);
}

async function salvarVenda(evento) {
  evento.preventDefault();
  const id = Number(document.getElementById("venda-produto-id").value);
  const valorInput = document.getElementById("venda-valor");
  const valor = valorInput.value;

  if (valor === "" || Number(valor) < 0) {
    valorInput.classList.add("invalid");
    document.getElementById("erro-venda-valor").classList.add("visivel");
    return;
  }

  const produto = TODOS_PRODUTOS.find((p) => p.id === id);
  const botao = document.getElementById("btn-confirmar-venda");
  botao.disabled = true;

  try {
    await DB.marcarComoVendido(id, valor);
    Utils.showToast(`"${produto?.nome}" marcado como vendido.`, "sucesso");
    fecharModalVenda();
    await recarregarProdutos();
  } catch (erro) {
    Utils.showToast(erro.message || "Erro ao registrar a venda.", "erro");
  } finally {
    botao.disabled = false;
  }
}
async function tratarCliqueTabela(evento) {
  const botao = evento.target.closest("button[data-acao]");
  if (!botao) return;

  const id = Number(botao.dataset.id);
  const acao = botao.dataset.acao;
  const produto = TODOS_PRODUTOS.find((p) => p.id === id);
  if (!produto) return;

  if (acao === "editar") {
    abrirModalEdicao(produto);
  } else if (acao === "excluir") {
    abrirConfirmacaoExclusao(id, produto.nome);
  } else if (acao === "vender") {
    abrirModalVenda(produto);
  } else if (acao === "estoque") {
    await DB.marcarComoEmEstoque(id);
    Utils.showToast(`"${produto.nome}" voltou para o estoque.`, "info");
    await recarregarProdutos();
  }
}


async function tratarExportar() {
  try {
    await DB.exportBackup();
    Utils.showToast("Backup exportado com sucesso!", "sucesso");
  } catch {
    Utils.showToast("Erro ao gerar backup.", "erro");
  }
}


function configurarEventos() {
  el.busca().addEventListener("input", Utils.debounce(renderTabela, 200));

  document.getElementById("btn-novo-produto").addEventListener("click", abrirModalNovo);
  document.getElementById("fab-novo-produto").addEventListener("click", abrirModalNovo);
  document.getElementById("fechar-modal").addEventListener("click", fecharModalProduto);
  document.getElementById("cancelar-modal").addEventListener("click", fecharModalProduto);
  el.modalProduto().addEventListener("click", (e) => {
    if (e.target === el.modalProduto()) fecharModalProduto();
  });

  el.form().addEventListener("submit", salvarProduto);
  document.getElementById("produto-custo").addEventListener("input", atualizarPreviewLucro);
  document.getElementById("produto-venda").addEventListener("input", atualizarPreviewLucro);

  document.getElementById("cancelar-exclusao").addEventListener("click", fecharConfirmacaoExclusao);
  document.getElementById("confirmar-exclusao").addEventListener("click", confirmarExclusao);
  el.modalConfirmar().addEventListener("click", (e) => {
    if (e.target === el.modalConfirmar()) fecharConfirmacaoExclusao();
  });

  document.getElementById("form-venda").addEventListener("submit", salvarVenda);
  document.getElementById("fechar-modal-venda").addEventListener("click", fecharModalVenda);
  document.getElementById("cancelar-venda").addEventListener("click", fecharModalVenda);
  document.getElementById("venda-valor").addEventListener("input", () => {
    const id = Number(document.getElementById("venda-produto-id").value);
    const produto = TODOS_PRODUTOS.find((p) => p.id === id);
    if (produto) atualizarPreviewLucroVenda(produto.custoFinal);
  });
  document.getElementById("modal-venda").addEventListener("click", (e) => {
    if (e.target === document.getElementById("modal-venda")) fecharModalVenda();
  });

  el.corpoTabela().addEventListener("click", tratarCliqueTabela);

  document.getElementById("btn-toggle-filtros").addEventListener("click", () => {
    document.getElementById("painel-filtros").classList.toggle("aberto");
  });
  document.getElementById("btn-limpar-filtros").addEventListener("click", () => {
    document.getElementById("filtro-status").value = "";
    document.getElementById("filtro-data-inicio").value = "";
    document.getElementById("filtro-data-fim").value = "";
    document.getElementById("filtro-preco-min").value = "";
    document.getElementById("filtro-preco-max").value = "";
    renderTabela();
  });
  ["filtro-status", "filtro-data-inicio", "filtro-data-fim", "filtro-preco-min", "filtro-preco-max"].forEach(
    (id) => document.getElementById(id).addEventListener("input", renderTabela)
  );

  document.getElementById("btn-exportar").addEventListener("click", tratarExportar);

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      fecharModalProduto();
      fecharModalVenda();
      fecharConfirmacaoExclusao();
    }
  });
}

async function iniciarEstoque() {
  configurarEventos();
  await recarregarProdutos();

  const params = new URLSearchParams(window.location.search);
  if (params.get("novo") === "1") {
    abrirModalNovo();
  }
}

document.addEventListener("DOMContentLoaded", iniciarEstoque);
