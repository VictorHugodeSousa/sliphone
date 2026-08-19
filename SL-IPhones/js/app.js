const ICONES = {
  estoque:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 8l-9-5-9 5 9 5 9-5z"/><path d="M3 8v8l9 5 9-5V8"/></svg>',
  investido:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="6" width="20" height="13" rx="2"/><path d="M2 10h20M7 15h3"/></svg>',
  movimentado:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 7h13l-3-3M17 17H4l3 3"/></svg>',
  lucro:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 17l6-6 4 4 7-7M14 8h6v6"/></svg>',
  vendidos:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6L9 17l-5-5"/></svg>',
  disponiveis:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="7" width="18" height="13" rx="2"/><path d="M3 11h18M8 7V5a2 2 0 012-2h4a2 2 0 012 2v2"/></svg>',
};

function renderDataAtual() {
  const el = document.getElementById("data-atual");
  const agora = new Date();
  const texto = agora.toLocaleDateString("pt-BR", {
    weekday: "long",
    day: "2-digit",
    month: "long",
    year: "numeric",
  });
  el.textContent = texto.charAt(0).toUpperCase() + texto.slice(1);
}

function renderStatCards(stats) {
  const grid = document.getElementById("stats-grid");

  const cartoes = [
    { icone: "estoque", valor: stats.quantidadeEstoque, label: "Produtos em estoque", moeda: false },
    { icone: "investido", valor: stats.totalInvestido, label: "Total investido", moeda: true },
    { icone: "movimentado", valor: stats.totalMovimentado, label: "Total movimentado", moeda: true },
    { icone: "lucro", valor: stats.lucroTotal, label: "Lucro total (vendidos)", moeda: true },
    { icone: "vendidos", valor: stats.quantidadeVendidos, label: "Produtos vendidos", moeda: false },
    { icone: "disponiveis", valor: stats.quantidadeEstoque, label: "Produtos disponíveis", moeda: false },
  ];

  grid.innerHTML = cartoes
    .map(
      (c, i) => `
      <div class="stat-card" style="animation-delay:${i * 60}ms">
        <div class="stat-card__icon">${ICONES[c.icone]}</div>
        <div class="stat-card__value" data-valor="${c.valor}" data-moeda="${c.moeda}">0</div>
        <div class="stat-card__label">${c.label}</div>
      </div>`
    )
    .join("");

  grid.querySelectorAll(".stat-card__value").forEach((el) => {
    const valor = Number(el.dataset.valor);
    const moeda = el.dataset.moeda === "true";
    Utils.animateNumber(el, valor, { isCurrency: moeda });
  });
}

function renderRecentes(produtos) {
  const corpo = document.getElementById("corpo-tabela-recentes");
  const tabela = document.getElementById("tabela-recentes");
  const vazio = document.getElementById("estado-vazio");

  if (produtos.length === 0) {
    tabela.style.display = "none";
    vazio.style.display = "block";
    return;
  }

  tabela.style.display = "table";
  vazio.style.display = "none";

  const recentes = produtos.slice(0, 5);

  corpo.innerHTML = recentes
    .map((p, i) => {
      const temVenda = p.valorVenda !== null && p.valorVenda !== undefined;
      const lucroClasse = !temVenda ? "" : p.lucro >= 0 ? "lucro-positivo" : "lucro-negativo";
      const vendaTexto = temVenda ? Utils.formatCurrency(p.valorVenda) : "—";
      const lucroTexto = temVenda ? Utils.formatCurrency(p.lucro) : "—";
      const badgeClasse = p.status === "Vendido" ? "badge--vendido" : "badge--estoque";
      return `
        <tr style="animation-delay:${i * 50}ms">
          <td class="nome-cell" data-label="Produto">${Utils.escapeHTML(p.nome)}</td>
          <td data-label="IMEI">${Utils.escapeHTML(p.imei)}</td>
          <td data-label="Custo final">${Utils.formatCurrency(p.custoFinal)}</td>
          <td data-label="Venda">${vendaTexto}</td>
          <td data-label="Lucro" class="${lucroClasse}">${lucroTexto}</td>
          <td data-label="Cadastro">${Utils.formatDateTime(p.dataCadastro)}</td>
          <td data-label="Status"><span class="badge ${badgeClasse}">${p.status}</span></td>
        </tr>`;
    })
    .join("");
}

async function iniciarDashboard() {
  renderDataAtual();
  try {
    const produtos = await DB.getAllProdutos();
    const stats = DB.computeStats(produtos);
    renderStatCards(stats);
    renderRecentes(produtos);
  } catch (erro) {
    console.error(erro);
    Utils.showToast("Não foi possível carregar os dados do banco.", "erro");
  }
}

document.addEventListener("DOMContentLoaded", iniciarDashboard);
