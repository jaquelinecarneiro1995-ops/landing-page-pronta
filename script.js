/**
 * Landing Page Pronta — Interactive Landing Page Script
 * Zero dependencies, ultra-fast execution.
 */

const CONFIG = {
  // Número de WhatsApp (DDI 55 + DDD + número, apenas dígitos)
  whatsappNumber: "5518996923763",
  // Cole aqui a URL do Web App gerada no Google Apps Script (termina com /exec)
  googleSheetsWebhookUrl:
    "https://script.google.com/macros/s/AKfycbwncz3C3XYPgzg8Tk8plw2AW1qD_b4aFuUZwbIoPlHes1sBmXuhHG6oIugEQggmV3Z2Bg/exec",
  // Página de agradecimento exibida após o envio
  thankYouPage: "obrigado.html",
};

document.addEventListener("DOMContentLoaded", () => {
  initSmoothCtaFocus();
  initFaqAccordion();
  initWhatsAppMask();
  initLeadForm();
  initThankYouPage();
});

/**
 * Regra do Botão Único: todo CTA rola suavemente para o formulário e foca o primeiro campo.
 */
function initSmoothCtaFocus() {
  const ctaLinks = document.querySelectorAll(".cta-scroll");
  const nomeInput = document.getElementById("nome");
  const targetSection = document.getElementById("orcamento");

  if (!targetSection) return;

  ctaLinks.forEach((link) => {
    link.addEventListener("click", (event) => {
      event.preventDefault();
      targetSection.scrollIntoView({ behavior: "smooth", block: "center" });

      if (nomeInput) {
        setTimeout(() => {
          nomeInput.focus({ preventScroll: true });
        }, 450);
      }
    });
  });
}

/**
 * Acordeão acessível para as Dúvidas Frequentes.
 */
function initFaqAccordion() {
  const faqItems = document.querySelectorAll(".faq-item");

  faqItems.forEach((item) => {
    const trigger = item.querySelector(".faq-question");
    if (!trigger) return;

    trigger.addEventListener("click", () => {
      const isOpen = item.classList.contains("is-open");

      faqItems.forEach((other) => {
        other.classList.remove("is-open");
        const otherBtn = other.querySelector(".faq-question");
        if (otherBtn) otherBtn.setAttribute("aria-expanded", "false");
      });

      if (!isOpen) {
        item.classList.add("is-open");
        trigger.setAttribute("aria-expanded", "true");
      }
    });
  });
}

/**
 * Máscara automática para telefone/WhatsApp brasileiro.
 */
function initWhatsAppMask() {
  const phoneInput = document.getElementById("whatsapp");
  if (!phoneInput) return;

  phoneInput.addEventListener("input", (event) => {
    const digits = event.target.value.replace(/\D/g, "").slice(0, 11);
    let formatted = digits;

    if (digits.length > 6) {
      const splitPoint = digits.length === 11 ? 7 : 6;
      formatted = `(${digits.slice(0, 2)}) ${digits.slice(2, splitPoint)}-${digits.slice(splitPoint)}`;
    } else if (digits.length > 2) {
      formatted = `(${digits.slice(0, 2)}) ${digits.slice(2)}`;
    } else if (digits.length > 0) {
      formatted = `(${digits}`;
    }

    event.target.value = formatted;
  });
}

/**
 * Validação e redirecionamento para WhatsApp com mensagem pré-preenchida.
 */
function initLeadForm() {
  const form = document.getElementById("lead-form");
  const feedback = document.getElementById("form-feedback");
  if (!form || !feedback) return;

  form.addEventListener("submit", (event) => {
    event.preventDefault();

    const nome = form.nome.value.trim();
    const whatsapp = form.whatsapp.value.trim();
    const site = form.site.value.trim();
    const phoneDigits = whatsapp.replace(/\D/g, "");

    feedback.className = "form-feedback";
    feedback.textContent = "";

    if (nome.length < 2) {
      showFeedback(feedback, "Por favor, informe seu nome.", "error");
      form.nome.focus();
      return;
    }

    if (phoneDigits.length < 10) {
      showFeedback(feedback, "Informe um número de WhatsApp válido com DDD.", "error");
      form.whatsapp.focus();
      return;
    }

    if (site.length < 3) {
      showFeedback(feedback, "Informe o link do seu site ou @ do Instagram.", "error");
      form.site.focus();
      return;
    }

    const message = [
      `Olá! Vim pela Landing Page e gostaria de solicitar um orçamento.`,
      ``,
      `*Nome:* ${nome}`,
      `*WhatsApp:* ${whatsapp}`,
      `*Site/Instagram:* ${site}`,
    ].join("\n");

    const whatsappUrl = `https://wa.me/${CONFIG.whatsappNumber}?text=${encodeURIComponent(message)}`;

    sendLeadToGoogleSheets({ nome, whatsapp, site });

    try {
      sessionStorage.setItem("lpp_lead", JSON.stringify({ nome, whatsappUrl }));
    } catch (_) {}

    showFeedback(
      feedback,
      "Tudo certo! Redirecionando e abrindo seu WhatsApp...",
      "success"
    );

    form.reset();
    window.open(whatsappUrl, "_blank", "noopener,noreferrer");

    if (CONFIG.thankYouPage) {
      setTimeout(() => {
        window.location.href = CONFIG.thankYouPage;
      }, 150);
    }
  });
}

/**
 * Personaliza a página de agradecimento com o primeiro nome e link do WhatsApp salvo.
 */
function initThankYouPage() {
  const titleEl = document.getElementById("thanks-title");
  const waBtn = document.getElementById("thanks-whatsapp-btn");
  if (!titleEl && !waBtn) return;

  try {
    const raw = sessionStorage.getItem("lpp_lead");
    if (!raw) return;
    const data = JSON.parse(raw);

    if (titleEl && data.nome) {
      const firstName = String(data.nome).trim().split(/\s+/)[0];
      if (firstName) {
        titleEl.textContent = `Obrigada pelo contato, ${firstName}!`;
      }
    }

    if (waBtn && data.whatsappUrl) {
      waBtn.href = data.whatsappUrl;
    }
  } catch (_) {}
}

/**
 * Envia o cadastro para o Google Sheets via Google Apps Script Web App.
 * Usa mode: "no-cors" + keepalive para não bloquear o window.open do WhatsApp.
 */
function sendLeadToGoogleSheets({ nome, whatsapp, site }) {
  const url = (CONFIG.googleSheetsWebhookUrl || "").trim();
  if (!url) return;

  const payload = new URLSearchParams({
    nome,
    whatsapp,
    site,
    origem: window.location.href,
  });

  try {
    fetch(url, {
      method: "POST",
      mode: "no-cors",
      keepalive: true,
      body: payload,
    }).catch(() => {});
  } catch (_) {
    // Falha silenciosa para nunca impedir o redirecionamento ao WhatsApp
  }
}

function showFeedback(el, text, type) {
  el.textContent = text;
  el.classList.add(type);
}
