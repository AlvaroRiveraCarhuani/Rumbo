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

const FinDelMundoBrandIconMarkup = `<circle cx="12" cy="8.4" r="3.8"/> <path d="M12 2.4v1.2M4.9 8.4H3.7M20.3 8.4h-1.2M6.9 3.3 5.9 2.3M17.1 3.3l1-1"/> <path d="M3 20.6h18"/> <path d="M6.2 20.6v-6.2l2.2 1.4V20.6M10.4 20.6V11l2.4-2.4 2.4 2.4V20.6M17.4 20.6v-4.4l1.6 1V20.6"/> <path d="M12.8 11v3.2M12.8 16v.6"/>`;
export const FinDelMundoBrandIcon = createIcon(FinDelMundoBrandIconMarkup);
const FinDelMundoSaludFuerzaIconMarkup = `<path d="M3 12h18"/> <path d="M6.5 7.5v9M4 9v6M17.5 7.5v9M20 9v6"/> <path d="M10 10v4M14 10v4"/>`;
export const FinDelMundoSaludFuerzaIcon = createIcon(FinDelMundoSaludFuerzaIconMarkup);
const FinDelMundoSaludDescansoIconMarkup = `<path d="M3 19.5 12 5l9 14.5Z"/> <path d="M8.4 19.5 12 13.2l3.6 6.3"/> <path d="M12 5V19.5"/> <path d="M5.2 5.4a2.6 2.6 0 1 0 2.6-2.6 2.1 2.1 0 0 1-2.6 2.6Z"/>`;
export const FinDelMundoSaludDescansoIcon = createIcon(FinDelMundoSaludDescansoIconMarkup);
const FinDelMundoAlimentacionCocinaIconMarkup = `<path d="M5 9.5h14v6.2a3 3 0 0 1-3 3H8a3 3 0 0 1-3-3Z"/> <path d="M3.6 9.5h16.8"/> <path d="M5 12.2H3.4v2.2H5M19 12.2h1.6v2.2H19"/> <path d="M8.5 6.6c0 1-.9 1.1-.9 2M12 5.2c0 1-.9 1.1-.9 2M15.5 6.6c0 1-.9 1.1-.9 2"/>`;
export const FinDelMundoAlimentacionCocinaIcon = createIcon(FinDelMundoAlimentacionCocinaIconMarkup);
const FinDelMundoAlimentacionHidratacionIconMarkup = `<path d="M10 3h4v2l2 2.6V19a2 2 0 0 1-2 2h-4a2 2 0 0 1-2-2V7.6L10 5Z"/> <path d="M8 10.4h8"/> <path d="M12 13c-1.2 1.4-1.8 2.3-1.8 3.1a1.8 1.8 0 0 0 3.6 0c0-.8-.6-1.7-1.8-3.1Z"/>`;
export const FinDelMundoAlimentacionHidratacionIcon = createIcon(FinDelMundoAlimentacionHidratacionIconMarkup);
const FinDelMundoFinanzasPresupuestoIconMarkup = `<ellipse cx="12" cy="6.6" rx="6.5" ry="2.2"/> <path d="M5.5 6.6v11.6c0 1.2 2.9 2.2 6.5 2.2s6.5-1 6.5-2.2V6.6"/> <path d="M5.5 12c0 1.2 2.9 2.2 6.5 2.2s6.5-1 6.5-2.2"/> <path d="M9.8 6.2h4.4"/>`;
export const FinDelMundoFinanzasPresupuestoIcon = createIcon(FinDelMundoFinanzasPresupuestoIconMarkup);
const FinDelMundoFinanzasInversionIconMarkup = `<path d="M7 3.5c-1.7 2.6-1.7 14.4 0 17M17 3.5c1.7 2.6 1.7 14.4 0 17"/> <path d="M7.5 3.5h9M7.5 20.5h9"/> <path d="M6.1 8.6h11.8M5.8 15.4h12.4"/> <path d="M12 17.6v5.6M10.4 19.2 12 17.6l1.6 1.6"/>`;
export const FinDelMundoFinanzasInversionIcon = createIcon(FinDelMundoFinanzasInversionIconMarkup);
const FinDelMundoEstudioLibrosIconMarkup = `<path d="M5 5.5c2.4-.8 4.8-.8 7 0v13c-2.2-.8-4.6-.8-7 0Z"/> <path d="M19 5.5c-2.4-.8-4.8-.8-7 0v13c2.2-.8 4.6-.8 7 0Z"/> <path d="M7.4 9.4h2.3M7.4 12.2h2.3M14.3 9.4h2.3M16.6 12.2h-2.3"/> <path d="M5 19.6l1.4-1.8 1.3 1.5"/>`;
export const FinDelMundoEstudioLibrosIcon = createIcon(FinDelMundoEstudioLibrosIconMarkup);
const FinDelMundoEstudioIdiomasIconMarkup = `<rect x="7.5" y="7" width="9" height="13.5" rx="2"/> <path d="M10 7V2.8"/> <path d="M10 11h4M10 13.5h4"/> <path d="M15 9.5h2.2v3H15"/>`;
export const FinDelMundoEstudioIdiomasIcon = createIcon(FinDelMundoEstudioIdiomasIconMarkup);
const FinDelMundoTrabajoProyectoIconMarkup = `<path d="M13.8 3.4a4.4 4.4 0 0 0-4.6 5.9L3.6 14.9a2.2 2.2 0 0 0 3.1 3.1l5.6-5.6a4.4 4.4 0 0 0 5.9-4.6l-2.9 2.9-2.1-.6-.6-2.1Z"/>`;
export const FinDelMundoTrabajoProyectoIcon = createIcon(FinDelMundoTrabajoProyectoIconMarkup);
const FinDelMundoTrabajoLiderazgoIconMarkup = `<path d="M6 21V3.5"/> <path d="M6 4.5c2.2-1.4 4 0 6 .6 2 .6 3.6.4 5.2-.6v7.2c-1.6 1-3.2 1.2-5.2.6-2-.6-3.8-2-6-.6"/> <path d="M3.5 21h5"/>`;
export const FinDelMundoTrabajoLiderazgoIcon = createIcon(FinDelMundoTrabajoLiderazgoIconMarkup);
const FinDelMundoHabitosConstanciaIconMarkup = `<rect x="4" y="5.5" width="16" height="15" rx="2"/> <path d="M4 10h16M8.5 3.5v3.5M15.5 3.5v3.5"/> <path d="M8.4 14.8l2.4 2.4 4.8-4.8"/>`;
export const FinDelMundoHabitosConstanciaIcon = createIcon(FinDelMundoHabitosConstanciaIconMarkup);
const FinDelMundoHabitosEnfoqueIconMarkup = `<circle cx="12" cy="12" r="7"/> <circle cx="12" cy="12" r="1.6"/> <path d="M12 2.5v4M12 17.5v4M2.5 12h4M17.5 12h4"/>`;
export const FinDelMundoHabitosEnfoqueIcon = createIcon(FinDelMundoHabitosEnfoqueIconMarkup);
const FinDelMundoViajesExpedicionIconMarkup = `<path d="M8.5 8.5V7a3.5 3.5 0 0 1 7 0v1.5"/> <rect x="5" y="8.5" width="14" height="12" rx="2.5"/> <path d="M5 12.2h14"/> <path d="M12 12.2v2.2"/> <path d="M9 17.2h6"/>`;
export const FinDelMundoViajesExpedicionIcon = createIcon(FinDelMundoViajesExpedicionIconMarkup);
const FinDelMundoViajesMapaIconMarkup = `<path d="M3.5 6.2 9 4l6 2 5.5-2v13.8L15 20l-6-2-5.5 2Z"/> <path d="M9 4v14M15 6v14"/> <path d="M10.8 11l3.4 3.4M14.2 11l-3.4 3.4"/>`;
export const FinDelMundoViajesMapaIcon = createIcon(FinDelMundoViajesMapaIconMarkup);
const FinDelMundoCreatividadEscrituraIconMarkup = `<rect x="4" y="4.5" width="12" height="15.5" rx="1.8"/> <path d="M7 9h6M7 12h6M7 15h3.5"/> <path d="M14.5 16.8 19.8 11.5l1.6 1.6-5.3 5.3-2.3.7Z"/>`;
export const FinDelMundoCreatividadEscrituraIcon = createIcon(FinDelMundoCreatividadEscrituraIconMarkup);
const FinDelMundoCreatividadMusicaIconMarkup = `<ellipse cx="12" cy="7.5" rx="7" ry="3"/> <path d="M5 7.5v8c0 1.7 3.1 3 7 3s7-1.3 7-3v-8"/> <path d="M5 12l3.5 2.2L12 12l3.5 2.2L19 12"/>`;
export const FinDelMundoCreatividadMusicaIcon = createIcon(FinDelMundoCreatividadMusicaIconMarkup);
const FinDelMundoRelacionesVinculoIconMarkup = `<path d="M12 20s-7.5-4.4-7.5-9.8A4.2 4.2 0 0 1 12 7.4a4.2 4.2 0 0 1 7.5 2.8C19.5 15.6 12 20 12 20Z"/> <path d="M12 7.8 10.9 11l2.1 1.6-1.4 3.1"/>`;
export const FinDelMundoRelacionesVinculoIcon = createIcon(FinDelMundoRelacionesVinculoIconMarkup);
const FinDelMundoRelacionesComunidadIconMarkup = `<circle cx="12" cy="7.5" r="2.6"/> <path d="M7.4 19.5a4.6 4.6 0 0 1 9.2 0"/> <circle cx="5.6" cy="10.4" r="1.9"/> <path d="M2.8 19.5a3 3 0 0 1 2.8-3"/> <circle cx="18.4" cy="10.4" r="1.9"/> <path d="M21.2 19.5a3 3 0 0 0-2.8-3"/>`;
export const FinDelMundoRelacionesComunidadIcon = createIcon(FinDelMundoRelacionesComunidadIconMarkup);
const FinDelMundoHogarEspacioIconMarkup = `<path d="M3 19.5c0-6.5 3.5-11 9-11s9 4.5 9 11Z"/> <path d="M9 19.5v-4a3 3 0 0 1 6 0v4"/> <path d="M2.5 19.5h19"/>`;
export const FinDelMundoHogarEspacioIcon = createIcon(FinDelMundoHogarEspacioIconMarkup);
const FinDelMundoHogarGestionIconMarkup = `<rect x="3.5" y="7" width="17" height="12.5" rx="1.8"/> <path d="M3.5 11.5h17M12 7v12.5"/> <path d="M9.5 3.5h5V7h-5Z"/>`;
export const FinDelMundoHogarGestionIcon = createIcon(FinDelMundoHogarGestionIconMarkup);
const FinDelMundoMenteMeditacionIconMarkup = `<path d="M5 16.5a7 7 0 0 1 14 0"/> <path d="M3 16.5h18"/> <path d="M6.8 20h10.4"/> <path d="M12 5.5V3.5M6 8 4.6 6.6M18 8l1.4-1.4"/>`;
export const FinDelMundoMenteMeditacionIcon = createIcon(FinDelMundoMenteMeditacionIconMarkup);
const FinDelMundoMenteOcioIconMarkup = `<rect x="3" y="6" width="18" height="12" rx="2"/> <rect x="6.5" y="8.8" width="11" height="4.6" rx="1.2"/> <circle cx="9.2" cy="11.1" r="1.3"/> <circle cx="14.8" cy="11.1" r="1.3"/> <path d="M7 15.4h10"/>`;
export const FinDelMundoMenteOcioIcon = createIcon(FinDelMundoMenteOcioIconMarkup);
const FinDelMundoMetaFinitaIconMarkup = `<circle cx="12" cy="7.5" r="2.6"/> <path d="M12 2.2v1.4M5.9 7.5h1.4M16.7 7.5h1.4M7.6 3.1l1 1M16.4 3.1l-1 1"/> <path d="M12 21V9.9"/>`;
export const FinDelMundoMetaFinitaIcon = createIcon(FinDelMundoMetaFinitaIconMarkup);
const FinDelMundoMetaRecurrenteIconMarkup = `<path d="M19.5 12a7.5 7.5 0 1 1-2.2-5.3"/> <path d="M20.2 7.2 17.3 6.7 17.8 3.8"/> <circle cx="12" cy="12" r="2.3"/>`;
export const FinDelMundoMetaRecurrenteIcon = createIcon(FinDelMundoMetaRecurrenteIconMarkup);

function normalize(value: string): string {
  return value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
}

const KEYWORD_RULES: readonly { readonly keywords: readonly string[]; readonly Icon: IconComponent }[] = [
  { keywords: ['entrenar', 'fuerza', 'resistencia', 'deporte'], Icon: FinDelMundoSaludFuerzaIcon },
  { keywords: ['dormir', 'descanso', 'sueno', 'recuperacion'], Icon: FinDelMundoSaludDescansoIcon },
  { keywords: ['cocinar', 'comer', 'dieta', 'nutricion'], Icon: FinDelMundoAlimentacionCocinaIcon },
  { keywords: ['agua', 'beber', 'hidratacion', 'raciones'], Icon: FinDelMundoAlimentacionHidratacionIcon },
  { keywords: ['presupuesto', 'ahorro', 'gastos', 'reservas'], Icon: FinDelMundoFinanzasPresupuestoIcon },
  { keywords: ['invertir', 'patrimonio', 'suministros', 'jubilacion'], Icon: FinDelMundoFinanzasInversionIcon },
  { keywords: ['leer', 'curso', 'estudiar', 'teoria'], Icon: FinDelMundoEstudioLibrosIcon },
  { keywords: ['idioma', 'certificacion', 'practica', 'comunicacion'], Icon: FinDelMundoEstudioIdiomasIcon },
  { keywords: ['proyecto', 'portafolio', 'oficio', 'reparar'], Icon: FinDelMundoTrabajoProyectoIcon },
  { keywords: ['liderazgo', 'ascenso', 'rol', 'equipo'], Icon: FinDelMundoTrabajoLiderazgoIcon },
  { keywords: ['rutina', 'racha', 'diario', 'constancia'], Icon: FinDelMundoHabitosConstanciaIcon },
  { keywords: ['enfoque', 'orden', 'precision', 'concentracion'], Icon: FinDelMundoHabitosEnfoqueIcon },
  { keywords: ['viaje', 'expedicion', 'destino', 'mochila'], Icon: FinDelMundoViajesExpedicionIcon },
  { keywords: ['mapa', 'cultura', 'explorar', 'ruta'], Icon: FinDelMundoViajesMapaIcon },
  { keywords: ['escribir', 'dibujar', 'disenar', 'diario'], Icon: FinDelMundoCreatividadEscrituraIcon },
  { keywords: ['musica', 'instrumento', 'artesania', 'crear'], Icon: FinDelMundoCreatividadMusicaIcon },
  { keywords: ['familia', 'amigos', 'pareja', 'vinculo'], Icon: FinDelMundoRelacionesVinculoIcon },
  { keywords: ['mentoria', 'ayudar', 'comunidad', 'voluntariado'], Icon: FinDelMundoRelacionesComunidadIcon },
  { keywords: ['casa', 'hogar', 'refugio', 'orden'], Icon: FinDelMundoHogarEspacioIcon },
  { keywords: ['tramites', 'mantenimiento', 'papeleo', 'gestion'], Icon: FinDelMundoHogarGestionIcon },
  { keywords: ['meditar', 'reflexionar', 'calma', 'diario'], Icon: FinDelMundoMenteMeditacionIcon },
  { keywords: ['ocio', 'lectura', 'libre', 'desconectar', 'juego'], Icon: FinDelMundoMenteOcioIcon },
  { keywords: ['evento', 'entrega'], Icon: FinDelMundoMetaFinitaIcon },
  { keywords: ['recurrente', 'continuo'], Icon: FinDelMundoMetaRecurrenteIcon },
];

const TAG_RULES: readonly { readonly tagId: string; readonly Icon: IconComponent }[] = [
  { tagId: 'tag-health', Icon: FinDelMundoSaludFuerzaIcon },
  { tagId: 'tag-personal', Icon: FinDelMundoHogarEspacioIcon },
  { tagId: 'tag-finance', Icon: FinDelMundoFinanzasPresupuestoIcon },
  { tagId: 'tag-study', Icon: FinDelMundoEstudioLibrosIcon },
  { tagId: 'tag-work', Icon: FinDelMundoTrabajoProyectoIcon },
];

export function resolveFinDelMundoIcon(goal: Goal): IconComponent {
  const title = normalize(goal.title);
  for (const rule of KEYWORD_RULES) {
    if (rule.keywords.some((keyword) => title.includes(keyword))) return rule.Icon;
  }
  for (const rule of TAG_RULES) {
    if (goal.tagIds.includes(rule.tagId)) return rule.Icon;
  }
  return goal.kind === 'finite' ? FinDelMundoMetaFinitaIcon : FinDelMundoMetaRecurrenteIcon;
}

export const brandIcon = FinDelMundoBrandIcon;