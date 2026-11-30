---
name: paleta-neutra-semantica
description: Sistema de diseño visual clínico basado en fondos blancos y neutros suaves, amplio espacio en blanco (padding), bordes redondeados y colores intensos reservados exclusivamente para insignias semánticas de estado.
---

# Skill: Paleta Neutra con Etiquetas Semánticas

Esta skill establece la dirección estética para la aplicación clínica `bd-clinica`: una apariencia luminosa, confiable, serena y profesional inspirada en los mejores estándares modernos de software de salud.

---

## 1. Filosofía de Color
- **Fondos limpios y neutros:** Predominio de blancos puros (`#ffffff`) y grises muy suaves (`#f8fafc`, `#f1f5f9`).
- **Un solo color primario calmado:** Azul clínico (`#0284c7`) o verde azulado (`#0d9488`), reservado para botones de acción principal, pestañas activas e indicadores de foco.
- **Colores intensos estrictamente semánticos:** Los tonos llamativos (verde esmeralda, ámbar, rojo carmín) no se usan como decoración general, sino exclusivamente en **etiquetas rápidas (*badges*)** para comunicar estados inmediatos de salud o gestión.

---

## 2. Tokens de Color y Variables

### A. Superficies y Fondos
- **Fondo de la Aplicación (`--bg-app`):** `#f8fafc` (Slate 50 muy claro).
- **Barra Lateral (`--bg-sidebar`):** `#ffffff` o `#f1f5f9` con borde sutil `#e2e8f0`.
- **Tarjetas y Superficies (`--bg-card`):** `#ffffff` (Blanco puro con sombra sutil y borde suave).
- **Tarjetas Hover (`--bg-card-hover`):** `#f8fafc`.
- **Campos de Entrada (`--bg-input`):** `#ffffff` con borde `#cbd5e1` y foco en color primario.

### B. Tipografía y Contraste (Cumplimiento WCAG AA 4.5:1)
- **Texto Principal (`--text-main`):** `#0f172a` (Slate 900 de máxima legibilidad).
- **Texto Secundario (`--text-muted`):** `#475569` (Slate 600).
- **Texto Tenue / Metadatos (`--text-faint`):** `#64748b` (Slate 500, ratio >= 4.5:1 sobre fondos claros).

### C. Acento Principal Clínico
- **Color Primario (`--primary`):** `#0284c7` (Azul clínico sereno y accesible).
- **Color Primario Hover (`--primary-hover`):** `#0369a1`.
- **Fondo Primario Tenue (`--primary-dim`):** `rgba(2, 132, 199, 0.08)`.

### D. Etiquetas Semánticas de Estado (*Badges*)
| Estado de Cita / Proceso | Color de Insignia | Fondo Tenue | Borde Semántico |
|---|---|---|---|
| **Atendida / Confirmada / OK** | Verde `#10b981` (o `#047857`) | `#ecfdf5` | `rgba(16, 185, 129, 0.25)` |
| **Programada / Pendiente** | Ámbar `#d97706` | `#fffbeb` | `rgba(217, 119, 6, 0.25)` |
| **Cancelada / Alerta** | Rojo Suave `#e11d48` | `#fff1f2` | `rgba(225, 29, 72, 0.25)` |

---

## 3. Espaciado y Anatomía Visual
1. **Espacio en blanco generoso (*padding*):**
   - Vistas principales: padding de `2rem` (32px).
   - Tarjetas de contenido: padding de `1.5rem` (24px).
   - Filas de tablas: padding vertical de `0.85rem` a `1rem` para evitar sensación de hacinamiento.
2. **Bordes redondeados amigables:**
   - Botones e inputs: `border-radius: 8px` o `10px`.
   - Tarjetas y paneles: `border-radius: 14px` o `16px`.
   - Insignias (*badges*): `border-radius: 9999px` (tipo píldora).
3. **Sombras sutiles:**
   - Evitar sombras pesadas o bordes oscuros agresivos.
   - Sombra estándar: `0 1px 3px 0 rgba(0, 0, 0, 0.06), 0 1px 2px -1px rgba(0, 0, 0, 0.04)`.
