const TABLE_NAME = "produtos";
let supabaseReady = false;

function getSupabase() {
  if (!window.supabaseClient) {
    throw new Error("Supabase não está configurado. Confira js/supabase-config.js.");
  }
  return window.supabaseClient;
}

async function initDB() {
  if (supabaseReady) return true;

  const client = getSupabase();
  const { error } = await client.from(TABLE_NAME).select("id").limit(1);

  if (error) {
    console.error("Erro ao conectar ao Supabase:", error);
    throw new Error(
      "Não foi possível conectar ao banco. Confira a configuração do Supabase e as políticas RLS."
    );
  }

  supabaseReady = true;
  return true;
}

function normalizarProduto(row) {
  if (!row) return null;

  return {
    id: Number(row.id),
    nome: row.nome,
    imei: row.imei,
    custoFinal: Number(row.custo_final),
    valorVenda: row.valor_venda === null ? null : Number(row.valor_venda),
    lucro: row.lucro === null ? null : Number(row.lucro),
    status: row.status,
    dataCadastro: row.data_cadastro,
    dataVenda: row.data_venda,
  };
}

function normalizarErro(error) {
  if (!error) return null;

  // PostgreSQL unique_violation, usado principalmente para IMEI duplicado.
  if (error.code === "23505" || /unique|duplicate/i.test(error.message || "")) {
    return new Error("Já existe um produto cadastrado com esse IMEI.");
  }

  return new Error(error.message || "Erro ao acessar o banco de dados.");
}

async function imeiExists(imei, excludeId = null) {
  await initDB();

  let query = getSupabase()
    .from(TABLE_NAME)
    .select("id")
    .eq("imei", String(imei).trim())
    .limit(1);

  if (excludeId !== null) {
    query = query.neq("id", Number(excludeId));
  }

  const { data, error } = await query;
  if (error) throw normalizarErro(error);
  return Array.isArray(data) && data.length > 0;
}
async function addProduto({ nome, imei, custoFinal, valorVenda }) {
  await initDB();

  const imeiLimpo = String(imei).trim();
  if (await imeiExists(imeiLimpo)) {
    throw new Error("Já existe um produto cadastrado com esse IMEI.");
  }

  const temValorVenda =
    valorVenda !== "" && valorVenda !== null && valorVenda !== undefined;

  const payload = {
    nome: String(nome).trim(),
    imei: imeiLimpo,
    custo_final: Number(custoFinal),
    valor_venda: temValorVenda ? Number(valorVenda) : null,
    status: "Em estoque",
    data_cadastro: new Date().toISOString(),
    data_venda: null,
  };

  const { data, error } = await getSupabase()
    .from(TABLE_NAME)
    .insert(payload)
    .select("*")
    .single();

  if (error) throw normalizarErro(error);
  return normalizarProduto(data);
}

async function getAllProdutos() {
  await initDB();

  const { data, error } = await getSupabase()
    .from(TABLE_NAME)
    .select("*")
    .order("data_cadastro", { ascending: false });

  if (error) throw normalizarErro(error);
  return (data || []).map(normalizarProduto);
}

async function getProdutoById(id) {
  await initDB();

  const { data, error } = await getSupabase()
    .from(TABLE_NAME)
    .select("*")
    .eq("id", Number(id))
    .maybeSingle();

  if (error) throw normalizarErro(error);
  return normalizarProduto(data);
}

async function updateProduto(id, mudancas) {
  await initDB();

  const produtoAtual = await getProdutoById(id);
  if (!produtoAtual) throw new Error("Produto não encontrado.");

  const imei = mudancas.imei ? String(mudancas.imei).trim() : produtoAtual.imei;

  if (imei !== produtoAtual.imei && (await imeiExists(imei, id))) {
    throw new Error("Já existe um produto cadastrado com esse IMEI.");
  }

  const temValorVenda =
    mudancas.valorVenda !== "" &&
    mudancas.valorVenda !== null &&
    mudancas.valorVenda !== undefined;

  const payload = {};

  if (mudancas.nome !== undefined) payload.nome = String(mudancas.nome).trim();
  if (mudancas.imei !== undefined) payload.imei = imei;
  if (mudancas.custoFinal !== undefined) {
    payload.custo_final = Number(mudancas.custoFinal);
  }
  if (mudancas.valorVenda !== undefined) {
    payload.valor_venda = temValorVenda ? Number(mudancas.valorVenda) : null;
  }
  if (mudancas.status !== undefined) payload.status = mudancas.status;
  if (mudancas.dataVenda !== undefined) payload.data_venda = mudancas.dataVenda;

  const { data, error } = await getSupabase()
    .from(TABLE_NAME)
    .update(payload)
    .eq("id", Number(id))
    .select("*")
    .single();

  if (error) throw normalizarErro(error);
  return normalizarProduto(data);
}

async function marcarComoVendido(id, valorVenda, dataVenda = new Date().toISOString()) {
  return updateProduto(id, {
    status: "Vendido",
    valorVenda,
    dataVenda,
  });
}
async function marcarComoEmEstoque(id) {
  return updateProduto(id, {
    status: "Em estoque",
    dataVenda: null,
  });
}

async function deleteProduto(id) {
  await initDB();

  const { error } = await getSupabase()
    .from(TABLE_NAME)
    .delete()
    .eq("id", Number(id));

  if (error) throw normalizarErro(error);
  return true;
}

function computeStats(produtos) {
  const vendidos = produtos.filter((p) => p.status === "Vendido");
  const emEstoque = produtos.filter((p) => p.status === "Em estoque");

  const totalInvestido = produtos.reduce((soma, p) => soma + (p.custoFinal || 0), 0);
  const totalMovimentado = vendidos.reduce((soma, p) => soma + (p.valorVenda || 0), 0);
  const lucroTotal = vendidos.reduce((soma, p) => soma + (p.lucro || 0), 0);
  const lucroPotencialEstoque = emEstoque.reduce(
    (soma, p) => soma + (p.lucro || 0),
    0
  );

  return {
    totalProdutos: produtos.length,
    quantidadeEstoque: emEstoque.length,
    quantidadeVendidos: vendidos.length,
    totalInvestido,
    totalMovimentado,
    lucroTotal,
    lucroPotencialEstoque,
  };
}

async function exportBackup() {
  const produtos = await getAllProdutos();
  const blob = new Blob([JSON.stringify(produtos, null, 2)], {
    type: "application/json",
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  const dataHoje = new Date().toISOString().slice(0, 10);
  a.href = url;
  a.download = `sl-iphones-backup-${dataHoje}.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

async function importBackup(file) {
  const texto = await file.text();
  const produtos = JSON.parse(texto);
  if (!Array.isArray(produtos)) throw new Error("Arquivo de backup inválido.");

  let importados = 0;
  let ignorados = 0;

  for (const p of produtos) {
    if (await imeiExists(p.imei)) {
      ignorados++;
      continue;
    }

    await addProduto({
      nome: p.nome,
      imei: p.imei,
      custoFinal: p.custoFinal,
      valorVenda: p.valorVenda,
    });

    const produtoAtual = await getAllProdutos();
    const inserido = produtoAtual.find((item) => item.imei === p.imei);
    if (inserido && (p.status === "Vendido" || p.dataVenda)) {
      await updateProduto(inserido.id, {
        status: p.status || "Em estoque",
        dataVenda: p.dataVenda || null,
      });
    }

    importados++;
  }

  return { importados, ignorados };
}

window.DB = {
  initDB,
  addProduto,
  getAllProdutos,
  getProdutoById,
  updateProduto,
  marcarComoVendido,
  marcarComoEmEstoque,
  deleteProduto,
  computeStats,
  exportBackup,
  importBackup,
  imeiExists,
};
