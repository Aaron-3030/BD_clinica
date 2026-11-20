// =====================================================================
// BD-CLINICA · Capa de Interfaz y Utilidades de UI
// Archivo: public/js/ui.js
// =====================================================================

const UI = (() => {
  // ── 1. Toasts / Notificaciones Flotantes ──
  function showToast(title, message, type = 'info', duration = 4000) {
    const container = document.getElementById('toast-container');
    if (!container) return;

    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    toast.innerHTML = `
      <div class="toast-content">
        <h4>${title}</h4>
        <p>${message}</p>
      </div>
    `;

    container.appendChild(toast);

    setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transform = 'translateY(10px)';
      setTimeout(() => toast.remove(), 300);
    }, duration);
  }

  // ── 2. Control de Modales ──
  function openModal(modalId) {
    const modal = document.getElementById(modalId);
    if (modal) {
      modal.classList.add('active');
      document.body.style.overflow = 'hidden';
    }
  }

  function closeModal(modalId) {
    const modal = document.getElementById(modalId);
    if (modal) {
      modal.classList.remove('active');
      document.body.style.overflow = '';
    }
  }

  // Modal de confirmación genérico
  function confirmModal(title, message, onConfirm) {
    const modal = document.getElementById('modal-confirm');
    const titleEl = document.getElementById('modal-confirm-title');
    const msgEl = document.getElementById('modal-confirm-msg');
    const btnAccept = document.getElementById('btn-confirm-accept');

    if (!modal || !btnAccept) return;

    titleEl.textContent = title;
    msgEl.textContent = message;

    // Remover eventos previos clonando el botón
    const nuevoBtn = btnAccept.cloneNode(true);
    btnAccept.parentNode.replaceChild(nuevoBtn, btnAccept);

    nuevoBtn.addEventListener('click', async () => {
      closeModal('modal-confirm');
      if (typeof onConfirm === 'function') {
        await onConfirm();
      }
    });

    openModal('modal-confirm');
  }

  // ── 3. Formateadores y Renderizadores de Insignias ──
  function getSedeBadge(idSede, nombreSede) {
    const id = Number(idSede);
    let clase = 'ica';
    let nombre = nombreSede || 'Ica';

    if (id === 2) {
      clase = 'lima';
      nombre = nombreSede || 'Lima';
    } else if (id === 3) {
      clase = 'arequipa';
      nombre = nombreSede || 'Arequipa';
    }

    return `<span class="badge-sede ${clase}">● ${nombre}</span>`;
  }

  function getEstadoBadge(estado) {
    const est = (estado || 'PROGRAMADA').toUpperCase();
    let clase = 'programada';

    if (est === 'ATENDIDA') clase = 'atendida';
    else if (est === 'CANCELADA') clase = 'cancelada';

    return `<span class="badge-status ${clase}">${est}</span>`;
  }

  function formatDate(fechaStr) {
    if (!fechaStr) return '-';
    // Si viene como YYYY-MM-DD
    const partes = String(fechaStr).substring(0, 10).split('-');
    if (partes.length === 3) {
      return `${partes[2]}/${partes[1]}/${partes[0]}`;
    }
    return fechaStr;
  }

  function formatDateTime(fechaHoraStr) {
    if (!fechaHoraStr) return '-';
    const date = new Date(fechaHoraStr);
    if (isNaN(date.getTime())) return fechaHoraStr;

    const pad = (n) => String(n).padStart(2, '0');
    const dia = pad(date.getDate());
    const mes = pad(date.getMonth() + 1);
    const anio = date.getFullYear();
    const horas = pad(date.getHours());
    const min = pad(date.getMinutes());

    return `${dia}/${mes}/${anio} ${horas}:${min}`;
  }

  return {
    showToast,
    openModal,
    closeModal,
    confirmModal,
    getSedeBadge,
    getEstadoBadge,
    formatDate,
    formatDateTime
  };
})();
