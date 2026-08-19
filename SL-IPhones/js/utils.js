function formatCurrency(value) {
  const numero = Number(value) || 0;
  return numero.toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });
}

function formatDateTime(isoString) {
  if (!isoString) return "—";
  const data = new Date(isoString);
  const dataFormatada = data.toLocaleDateString("pt-BR");
  const horaFormatada = data.toLocaleTimeString("pt-BR", {
    hour: "2-digit",
    minute: "2-digit",
  });
  return `${dataFormatada} — ${horaFormatada}`;
}

function formatDateShort(isoString) {
  if (!isoString) return "—";
  return new Date(isoString).toLocaleDateString("pt-BR");
}

function escapeHTML(texto) {
  const div = document.createElement("div");
  div.textContent = String(texto ?? "");
  return div.innerHTML;
}

function isValidIMEI(imei) {
  const limpo = String(imei).trim();
  return /^\d{14,17}$/.test(limpo);
}

function debounce(fn, delay = 300) {
  let timer;
  return (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), delay);
  };
}

function showToast(mensagem, tipo = "sucesso") {
  let container = document.getElementById("toast-container");
  if (!container) {
    container = document.createElement("div");
    container.id = "toast-container";
    container.className = "toast-container";
    document.body.appendChild(container);
  }

  const toast = document.createElement("div");
  toast.className = `toast toast--${tipo}`;
  toast.setAttribute("role", "status");

  const icone = tipo === "sucesso" ? "✓" : tipo === "erro" ? "✕" : "!";
  toast.innerHTML = `<span class="toast__icon">${icone}</span><span>${escapeHTML(
    mensagem
  )}</span>`;

  container.appendChild(toast);

  requestAnimationFrame(() => toast.classList.add("toast--visivel"));

  setTimeout(() => {
    toast.classList.remove("toast--visivel");
    setTimeout(() => toast.remove(), 300);
  }, 3200);
}

function animateNumber(el, valorFinal, { isCurrency = false, duration = 900 } = {}) {
  const inicio = 0;
  const inicioTempo = performance.now();

  function passo(agora) {
    const progresso = Math.min((agora - inicioTempo) / duration, 1);
    const facilitado = 1 - Math.pow(1 - progresso, 3); // ease-out cubic
    const valorAtual = inicio + (valorFinal - inicio) * facilitado;
    el.textContent = isCurrency
      ? formatCurrency(valorAtual)
      : Math.round(valorAtual).toLocaleString("pt-BR");
    if (progresso < 1) requestAnimationFrame(passo);
  }

  requestAnimationFrame(passo);
}

window.Utils = {
  formatCurrency,
  formatDateTime,
  formatDateShort,
  escapeHTML,
  isValidIMEI,
  debounce,
  showToast,
  animateNumber,
};
