import type { Goal } from '@rumbo/core';
import type { IconComponent } from '../types';

function createIcon(markup: string): IconComponent {
  return function ThemedIcon({ className }: { readonly className?: string }) {
    return (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth={1.7}
        strokeLinecap="round"
        strokeLinejoin="round"
        className={className}
        aria-hidden="true"
        dangerouslySetInnerHTML={{ __html: markup }}
      />
    );
  };
}

const TerminalBrandIconMarkup = `<rect x="2.5" y="4" width="19" height="13" rx="2"/> <rect x="5.5" y="7" width="13" height="7" rx="1"/> <path d="M8 9.5l2.2 2L8 13.5"/> <rect x="12.5" y="11.2" width="3" height="2" rx="0.3"/> <path d="M9 20.5h6M12 17v3.5"/> <circle cx="19" cy="14.5" r="0.9" fill="currentColor" stroke="none"/>`;
export const TerminalBrandIcon = createIcon(TerminalBrandIconMarkup);
const TerminalSaludFuerzaIconMarkup = `<rect x="2.2" y="9" width="4" height="6" rx="0.8"/> <rect x="6.2" y="7.4" width="2.4" height="9.2" rx="0.6"/> <rect x="15.4" y="7.4" width="2.4" height="9.2" rx="0.6"/> <rect x="17.8" y="9" width="4" height="6" rx="0.8"/> <path d="M8.6 12h6.8"/>`;
export const TerminalSaludFuerzaIcon = createIcon(TerminalSaludFuerzaIconMarkup);
const TerminalSaludDescansoIconMarkup = `<rect x="2.5" y="4" width="19" height="13" rx="2"/> <path d="M9.4 7.4a3.9 3.9 0 1 0 4.9 5" /> <path d="M15.8 9.4h2.4l-2.4 2.7h2.4"/> <path d="M6 15h12M9 20.5h6M12 17v3.5"/>`;
export const TerminalSaludDescansoIcon = createIcon(TerminalSaludDescansoIconMarkup);
const TerminalAlimentacionCocinaIconMarkup = `<rect x="2.5" y="5" width="19" height="14" rx="1.8"/> <rect x="5" y="7.5" width="9" height="6.5" rx="1"/> <path d="M6.8 11.4h5.4"/> <circle cx="17.4" cy="8.8" r="1.1"/> <circle cx="17.4" cy="12.4" r="1.1"/> <path d="M16.2 15.8h2.4"/> <path d="M5.5 16.6h8"/>`;
export const TerminalAlimentacionCocinaIcon = createIcon(TerminalAlimentacionCocinaIconMarkup);
const TerminalAlimentacionHidratacionIconMarkup = `<rect x="5.5" y="3.5" width="8" height="17" rx="2"/> <path d="M7.5 16.5h4M7.5 13.5h4M7.5 10.5h2.6"/> <path d="M18 8.2c1.6 2.2 2.4 3.5 2.4 4.8a2.4 2.4 0 0 1-4.8 0c0-1.3.8-2.6 2.4-4.8z"/>`;
export const TerminalAlimentacionHidratacionIcon = createIcon(TerminalAlimentacionHidratacionIconMarkup);
const TerminalFinanzasPresupuestoIconMarkup = `<path d="M5.5 3.5h13v17l-2.2-1.4-2.2 1.4-2.1-1.4-2.2 1.4-2.1-1.4-2.2 1.4z"/> <path d="M8.5 8h7M8.5 11.5h7M8.5 15h4.4"/>`;
export const TerminalFinanzasPresupuestoIcon = createIcon(TerminalFinanzasPresupuestoIconMarkup);
const TerminalFinanzasInversionIconMarkup = `<path d="M3.5 20h17"/> <path d="M7 16.5V7.5M7 9.5v-2M17 15V5.5M17 7.5v-2"/> <rect x="4.8" y="9.5" width="4.4" height="5.4" rx="0.6"/> <rect x="14.8" y="7" width="4.4" height="6" rx="0.6"/> <path d="M10.6 14.8l2.4-1.8 1.8-2.4"/>`;
export const TerminalFinanzasInversionIcon = createIcon(TerminalFinanzasInversionIconMarkup);
const TerminalEstudioLibrosIconMarkup = `<path d="M12 6.5c-2.2-1.6-4.6-2-7-2v13.2c2.4 0 4.8.4 7 2 2.2-1.6 4.6-2 7-2V4.5c-2.4 0-4.8.4-7 2z"/> <path d="M12 6.5v13.2"/> <path d="M7 8.4h2.8M7 11.2h2.8M14.2 8.4H17M14.2 11.2H17"/>`;
export const TerminalEstudioLibrosIcon = createIcon(TerminalEstudioLibrosIconMarkup);
const TerminalEstudioIdiomasIconMarkup = `<rect x="2.8" y="4.2" width="8" height="5.6" rx="1.6"/> <rect x="13.2" y="14.2" width="8" height="5.6" rx="1.6"/> <path d="M14.6 7h5.6M18.2 5.2l2 1.8-2 1.8"/> <path d="M9.4 17h-5.6M5.8 15.2l-2 1.8 2 1.8"/>`;
export const TerminalEstudioIdiomasIcon = createIcon(TerminalEstudioIdiomasIconMarkup);
const TerminalTrabajoProyectoIconMarkup = `<path d="M3 6.5A1.5 1.5 0 0 1 4.5 5h4l2 2h8A1.5 1.5 0 0 1 20 8.5v9a1.5 1.5 0 0 1-1.5 1.5h-14A1.5 1.5 0 0 1 3 17.5z"/> <path d="M7 11.4l2.2 2.1L7 15.6"/> <path d="M11.6 15.8h5"/>`;
export const TerminalTrabajoProyectoIcon = createIcon(TerminalTrabajoProyectoIconMarkup);
const TerminalTrabajoLiderazgoIconMarkup = `<rect x="9" y="3.5" width="6" height="4.2" rx="1"/> <rect x="3" y="16.3" width="6" height="4.2" rx="1"/> <rect x="15" y="16.3" width="6" height="4.2" rx="1"/> <path d="M12 7.7v3.8M6 16.3v-2.4h12v2.4M12 11.5v2.4"/>`;
export const TerminalTrabajoLiderazgoIcon = createIcon(TerminalTrabajoLiderazgoIconMarkup);
const TerminalHabitosConstanciaIconMarkup = `<rect x="3" y="8" width="18" height="8" rx="1.5"/> <rect x="5" y="10" width="3" height="4" rx="0.5" fill="currentColor" stroke="none"/> <rect x="9.5" y="10" width="3" height="4" rx="0.5" fill="currentColor" stroke="none"/> <rect x="14" y="10" width="3" height="4" rx="0.5" fill="currentColor" stroke="none"/> <path d="M19 10v4"/>`;
export const TerminalHabitosConstanciaIcon = createIcon(TerminalHabitosConstanciaIconMarkup);
const TerminalHabitosEnfoqueIconMarkup = `<path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5"/> <circle cx="12" cy="12" r="3"/> <path d="M12 7.4v1.8M12 14.8v1.8M7.4 12h1.8M14.8 12h1.8"/>`;
export const TerminalHabitosEnfoqueIcon = createIcon(TerminalHabitosEnfoqueIconMarkup);
const TerminalViajesExpedicionIconMarkup = `<rect x="2.8" y="6" width="18.4" height="12" rx="1.8"/> <path d="M9 6v12" stroke-dasharray="2 2.2"/> <path d="M5.2 9.8h1.8M5.2 13.8h1.8"/> <path d="M11.4 10.6h6.4"/> <path d="M15.6 9l2.4 1.6-2.4 1.6"/>`;
export const TerminalViajesExpedicionIcon = createIcon(TerminalViajesExpedicionIconMarkup);
const TerminalViajesMapaIconMarkup = `<rect x="3" y="4" width="18" height="16" rx="1.8"/> <path d="M5.8 16.4c1.8-3.2 3.2.6 4.9-1.9 1.4-2.1 2.7.4 4.2-1.9" stroke-dasharray="1.8 2.2"/> <circle cx="17.4" cy="8" r="2"/> <circle cx="17.4" cy="8" r="0.6" fill="currentColor" stroke="none"/> <path d="M6.4 17.2h2.4M6.4 16v2.4"/>`;
export const TerminalViajesMapaIcon = createIcon(TerminalViajesMapaIconMarkup);
const TerminalCreatividadEscrituraIconMarkup = `<rect x="3" y="4" width="18" height="16" rx="1.8"/> <path d="M3 8h18"/> <path d="M6.5 11.6h9M6.5 15h5.6"/> <rect x="14.8" y="13.8" width="2.4" height="3.6" fill="currentColor" stroke="none"/>`;
export const TerminalCreatividadEscrituraIcon = createIcon(TerminalCreatividadEscrituraIconMarkup);
const TerminalCreatividadMusicaIconMarkup = `<path d="M3.5 19h17"/> <path d="M6 19V15M10.5 19V9.6M15 19V13M19.5 19V8.4"/> <circle cx="10.5" cy="7.4" r="1.6"/> <circle cx="19.5" cy="6.2" r="1.6"/>`;
export const TerminalCreatividadMusicaIcon = createIcon(TerminalCreatividadMusicaIconMarkup);
const TerminalRelacionesVinculoIconMarkup = `<rect x="2.5" y="4" width="9" height="6.6" rx="1.6"/> <rect x="12.5" y="13.4" width="9" height="6.6" rx="1.6"/> <path d="M5.4 6.5l1.7 1.3-1.7 1.3" transform="translate(0 -0.2)"/> <path d="M15.4 15.9l1.7 1.3-1.7 1.3" transform="translate(0 -0.2)"/> <path d="M9.2 12.4c1.5.2 2.6 1 3.4 2.1" stroke-dasharray="1.6 2"/>`;
export const TerminalRelacionesVinculoIcon = createIcon(TerminalRelacionesVinculoIconMarkup);
const TerminalRelacionesComunidadIconMarkup = `<circle cx="12" cy="12" r="2.6"/> <circle cx="4.6" cy="5" r="1.8"/> <circle cx="19.4" cy="5" r="1.8"/> <circle cx="4.6" cy="19" r="1.8"/> <circle cx="19.4" cy="19" r="1.8"/> <path d="M5.9 6.3l4 3.8M18.1 6.3l-4 3.8M5.9 17.7l4-3.8M18.1 17.7l-4-3.8"/>`;
export const TerminalRelacionesComunidadIcon = createIcon(TerminalRelacionesComunidadIconMarkup);
const TerminalHogarEspacioIconMarkup = `<path d="M12 4l7.5 6.2h-2.2V19h-10.6v-8.8H4.5z"/> <path d="M4.5 19h15"/> <rect x="10.4" y="14.4" width="3.2" height="3.2"/> <path d="M13.6 16v.5"/>`;
export const TerminalHogarEspacioIcon = createIcon(TerminalHogarEspacioIconMarkup);
const TerminalHogarGestionIconMarkup = `<rect x="4" y="3.5" width="16" height="17" rx="1.8"/> <path d="M7.2 8.2l1.4 1.4 2.3-2.4M13.4 8.4h3.4"/> <rect x="7.2" y="12.2" width="2.2" height="2.2"/> <path d="M13.4 13.3h3.4"/> <rect x="7.2" y="16.4" width="2.2" height="2.2"/> <path d="M13.4 17.5h3.4"/>`;
export const TerminalHogarGestionIcon = createIcon(TerminalHogarGestionIconMarkup);
const TerminalMenteMeditacionIconMarkup = `<rect x="3" y="5" width="18" height="14" rx="2"/> <path d="M5.4 12c1.3-3 2.6-3 3.9 0s2.6 3 3.9 0 2.6-3 3.9 0 1.5 1.6 1.5 1.6"/> <path d="M3 10.2v3.6M21 10.2v3.6"/>`;
export const TerminalMenteMeditacionIcon = createIcon(TerminalMenteMeditacionIconMarkup);
const TerminalMenteOcioIconMarkup = `<rect x="3" y="16.4" width="18" height="4.2" rx="1.4"/> <path d="M9.4 16.4l1.8-6.4"/> <circle cx="11.9" cy="7.6" r="2.5"/> <circle cx="15" cy="18.5" r="0.8" fill="currentColor" stroke="none"/> <circle cx="17.6" cy="18.5" r="0.8" fill="currentColor" stroke="none"/> <path d="M5.4 18.5h3"/>`;
export const TerminalMenteOcioIcon = createIcon(TerminalMenteOcioIconMarkup);
const TerminalMetaFinitaIconMarkup = `<rect x="2.5" y="6" width="19" height="12" rx="2.2"/> <path d="M15.6 9.6v4.8H7.6"/> <path d="M10.1 12l-2.5 2.4 2.5 2.4"/>`;
export const TerminalMetaFinitaIcon = createIcon(TerminalMetaFinitaIconMarkup);
const TerminalMetaRecurrenteIconMarkup = `<path d="M4.6 12a7.4 7.4 0 0 1 12.7-5.1"/> <path d="M19.4 12a7.4 7.4 0 0 1-12.7 5.1"/> <path d="M17.4 3.6v3.5h-3.5"/> <path d="M6.6 20.4v-3.5h3.5"/> <path d="M12 9.4v2.8l2 1.2"/>`;
export const TerminalMetaRecurrenteIcon = createIcon(TerminalMetaRecurrenteIconMarkup);

function normalize(value: string): string {
  return value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
}

const KEYWORD_RULES: readonly { readonly keywords: readonly string[]; readonly Icon: IconComponent }[] = [
  { keywords: ['entrenar', 'deporte', 'fuerza', 'correr', 'gimnasio'], Icon: TerminalSaludFuerzaIcon },
  { keywords: ['dormir', 'descanso', 'sueno', 'recuperacion'], Icon: TerminalSaludDescansoIcon },
  { keywords: ['cocinar', 'comer', 'dieta', 'nutricion', 'receta'], Icon: TerminalAlimentacionCocinaIcon },
  { keywords: ['agua', 'beber', 'hidratacion', 'piel', 'cuidado'], Icon: TerminalAlimentacionHidratacionIcon },
  { keywords: ['presupuesto', 'ahorro', 'gastos', 'monedero'], Icon: TerminalFinanzasPresupuestoIcon },
  { keywords: ['invertir', 'patrimonio', 'fondos', 'jubilacion'], Icon: TerminalFinanzasInversionIcon },
  { keywords: ['leer', 'libro', 'curso', 'estudiar', 'teoria'], Icon: TerminalEstudioLibrosIcon },
  { keywords: ['idioma', 'examen', 'certificacion', 'practica'], Icon: TerminalEstudioIdiomasIcon },
  { keywords: ['proyecto', 'portafolio', 'oficio', 'entregar'], Icon: TerminalTrabajoProyectoIcon },
  { keywords: ['liderazgo', 'ascenso', 'rol', 'equipo'], Icon: TerminalTrabajoLiderazgoIcon },
  { keywords: ['rutina', 'racha', 'diario', 'constancia'], Icon: TerminalHabitosConstanciaIcon },
  { keywords: ['enfoque', 'orden', 'precision', 'concentracion'], Icon: TerminalHabitosEnfoqueIcon },
  { keywords: ['viaje', 'expedicion', 'destino', 'mochila'], Icon: TerminalViajesExpedicionIcon },
  { keywords: ['mapa', 'cultura', 'explorar', 'ruta', 'planificar'], Icon: TerminalViajesMapaIcon },
  { keywords: ['escribir', 'dibujar', 'disenar', 'novela'], Icon: TerminalCreatividadEscrituraIcon },
  { keywords: ['musica', 'instrumento', 'artesania', 'crear'], Icon: TerminalCreatividadMusicaIcon },
  { keywords: ['familia', 'amigos', 'pareja', 'vinculo'], Icon: TerminalRelacionesVinculoIcon },
  { keywords: ['mentoria', 'ayudar', 'comunidad', 'voluntariado'], Icon: TerminalRelacionesComunidadIcon },
  { keywords: ['casa', 'hogar', 'orden', 'limpieza'], Icon: TerminalHogarEspacioIcon },
  { keywords: ['tramites', 'mantenimiento', 'papeleo', 'gestion'], Icon: TerminalHogarGestionIcon },
  { keywords: ['meditar', 'reflexionar', 'calma', 'diario'], Icon: TerminalMenteMeditacionIcon },
  { keywords: ['ocio', 'lectura', 'libre', 'desconectar', 'juego'], Icon: TerminalMenteOcioIcon },
  { keywords: ['evento', 'entrega'], Icon: TerminalMetaFinitaIcon },
  { keywords: ['recurrente', 'continuo'], Icon: TerminalMetaRecurrenteIcon },
];

const TAG_RULES: readonly { readonly tagId: string; readonly Icon: IconComponent }[] = [
  { tagId: 'tag-health', Icon: TerminalSaludFuerzaIcon },
  { tagId: 'tag-personal', Icon: TerminalHogarEspacioIcon },
  { tagId: 'tag-finance', Icon: TerminalFinanzasPresupuestoIcon },
  { tagId: 'tag-study', Icon: TerminalEstudioLibrosIcon },
  { tagId: 'tag-work', Icon: TerminalTrabajoProyectoIcon },
];

export function resolveTerminalIcon(goal: Goal): IconComponent {
  const title = normalize(goal.title);
  for (const rule of KEYWORD_RULES) {
    if (rule.keywords.some((keyword) => title.includes(keyword))) return rule.Icon;
  }
  for (const rule of TAG_RULES) {
    if (goal.tagIds.includes(rule.tagId)) return rule.Icon;
  }
  return goal.kind === 'finite' ? TerminalMetaFinitaIcon : TerminalMetaRecurrenteIcon;
}

export const brandIcon = TerminalBrandIcon;
