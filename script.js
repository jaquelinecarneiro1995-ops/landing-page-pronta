/**
 * Template Base — Script Otimizado (Zero dependências)
 * Edite apenas o bloco CONFIG abaixo para cada novo cliente.
 */

const CONFIG = {
  whatsappNumber: "5511999999999", // 55 + DDD + número (apenas dígitos)
  googleSheetsWebhookUrl: "", // Cole a URL /exec do Apps Script aqui
  whatsappGreeting: "Olá! Vim pela Landing Page e gostaria de solicitar um orçamento.",
  thankYouPage: "obrigado.html",
};

document.addEventListener("DOMContentLoaded", () => {
  const nomeInput = document.getElementById("nome");
  const target = document.getElementById("orcamento");

  // 1. Regra do Botão Único: todo CTA rola até o formulário e foca o nome
  document.querySelectorAll(".cta-scroll").forEach((el) => {
    el.addEventListener("click", (e) => {
      if (!target) return;
      e.preventDefault();
      target.scrollIntoView({ behavior: "smooth", block: "center" });
      if (nomeInput) setTimeout(() => nomeInput.focus({ preventScroll: true }), 450);
    });
  });

  // 2. Acordeão do FAQ
  document.querySelectorAll(".faq-item").forEach((item) => {
    const btn = item.querySelector(".faq-question");
    if (!btn) return;
    btn.addEventListener("click", () => {
      const open = item.classList.contains("is-open");
      document.querySelectorAll(".faq-item").forEach((other) => {
        other.classList.remove("is-open");
        other.querySelector(".faq-question")?.setAttribute("aria-expanded", "false");
      });
      if (!open) {
        item.classList.add("is-open");
        btn.setAttribute("aria-expanded", "true");
      }
    });
  });

  // 3. Máscara de WhatsApp brasileiro
  document.getElementById("whatsapp")?.addEventListener("input", (e) => {
    const d = e.target.value.replace(/\D/g, "").slice(0, 11);
    if (d.length > 6) {
      const p = d.length === 11 ? 7 : 6;
      e.target.value = `(${d.slice(0, 2)}) ${d.slice(2, p)}-${d.slice(p)}`;
    } else if (d.length > 2) {
      e.target.value = `(${d.slice(0, 2)}) ${d.slice(2)}`;
    } else {
      e.target.value = d ? `(${d}` : "";
    }
  });

  // 4. Envio para Google Sheets + abertura do WhatsApp
  const form = document.getElementById("lead-form");
  const feedback = document.getElementById("form-feedback");
  form?.addEventListener("submit", (e) => {
    e.preventDefault();
    const nome = form.nome.value.trim();
    const whatsapp = form.whatsapp.value.trim();
    const site = form.site.value.trim();
    const setMsg = (txt, cls) => {
      if (!feedback) return;
      feedback.textContent = txt;
      feedback.className = `form-feedback ${cls}`;
    };

    if (nome.length < 2) {
      setMsg("Por favor, informe seu nome.", "error");
      return form.nome.focus();
    }
    if (whatsapp.replace(/\D/g, "").length < 10) {
      setMsg("Informe um WhatsApp válido com DDD.", "error");
      return form.whatsapp.focus();
    }
    if (site.length < 3) {
      setMsg("Informe o link do seu site ou @ do Instagram.", "error");
      return form.site.focus();
    }

    const url = (CONFIG.googleSheetsWebhookUrl || "").trim();
    if (url) {
      fetch(url, {
        method: "POST",
        mode: "no-cors",
        keepalive: true,
        body: new URLSearchParams({ nome, whatsapp, site, origem: location.href }),
      }).catch(() => {});
    }

    const msg = `${CONFIG.whatsappGreeting}\n\n*Nome:* ${nome}\n*WhatsApp:* ${whatsapp}\n*Site/Instagram:* ${site}`;
    const waUrl = `https://wa.me/${CONFIG.whatsappNumber}?text=${encodeURIComponent(msg)}`;
    try {
      sessionStorage.setItem("lpp_lead", JSON.stringify({ nome, whatsappUrl: waUrl }));
    } catch (_) {}

    setMsg("Tudo certo! Redirecionando e abrindo seu WhatsApp...", "success");
    form.reset();
    window.open(waUrl, "_blank", "noopener,noreferrer");
    if (CONFIG.thankYouPage) {
      setTimeout(() => { window.location.href = CONFIG.thankYouPage; }, 150);
    }
  });

  // 5. Personalização da página de agradecimento (obrigado.html)
  const titleEl = document.getElementById("thanks-title");
  const waBtn = document.getElementById("thanks-whatsapp-btn");
  if (titleEl || waBtn) {
    try {
      const raw = sessionStorage.getItem("lpp_lead");
      if (raw) {
        const data = JSON.parse(raw);
        const first = String(data.nome || "").trim().split(/\s+/)[0];
        if (titleEl && first) titleEl.textContent = `Obrigada pelo contato, ${first}!`;
        if (waBtn && data.whatsappUrl) waBtn.href = data.whatsappUrl;
      }
    } catch (_) {}
  }
});
