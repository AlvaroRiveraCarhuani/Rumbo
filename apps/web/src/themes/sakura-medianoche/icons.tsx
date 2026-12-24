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

const SakuraMedianocheBrandIconMarkup = `<circle cx="12" cy="7.4" r="3.6"/> <path d="M4.4 13.4c2.3-1 4.8-1.4 7.6-1.4s5.3.4 7.6 1.4"/> <path d="M5.8 16.1h12.4"/> <path d="M8.2 14.4V20M15.8 14.4V20"/> <path d="M18.9 4.1c.9.3 1.3 1 1.1 2-1-.1-1.5-.8-1.1-2z"/>`;
export const SakuraMedianocheBrandIcon = createIcon(SakuraMedianocheBrandIconMarkup);
const SakuraMedianocheSaludFuerzaIconMarkup = `<path d="M5 9.2v5.6M8 7.4v9.2M16 7.4v9.2M19 9.2v5.6M8 12h8"/>`;
export const SakuraMedianocheSaludFuerzaIcon = createIcon(SakuraMedianocheSaludFuerzaIconMarkup);
const SakuraMedianocheSaludDescansoIconMarkup = `<path d="M14.6 4.2a6.9 6.9 0 1 0 5.2 10 5.5 5.5 0 0 1-5.2-10z"/> <path d="M17.6 4.2v2M16.6 5.2h2"/> <path d="M20.2 9v1.6M19.4 9.8h1.6"/>`;
export const SakuraMedianocheSaludDescansoIcon = createIcon(SakuraMedianocheSaludDescansoIconMarkup);
const SakuraMedianocheAlimentacionCocinaIconMarkup = `<path d="M4 11.2h16c0 4-2.7 7.2-6 7.2h-4c-3.3 0-6-3.2-6-7.2z"/> <path d="M8.6 19.6h6.8"/> <path d="M14.6 3.2l3.6 6.6M17.8 2.8l3 6.2"/> <path d="M9.4 8.6c.7-.7-.7-1.3 0-2M11.8 8.2c.7-.7-.7-1.3 0-2"/>`;
export const SakuraMedianocheAlimentacionCocinaIcon = createIcon(SakuraMedianocheAlimentacionCocinaIconMarkup);
const SakuraMedianocheAlimentacionHidratacionIconMarkup = `<path d="M7.2 8.2h9.6l-1.2 10.8H8.4L7.2 8.2z"/> <path d="M6.2 8.2h11.6"/> <path d="M13 3.2l1.8 5"/> <circle cx="9.8" cy="16.6" r="1"/> <circle cx="12.4" cy="17.2" r="1"/> <circle cx="14.2" cy="16" r="1"/>`;
export const SakuraMedianocheAlimentacionHidratacionIcon = createIcon(SakuraMedianocheAlimentacionHidratacionIconMarkup);
const SakuraMedianocheFinanzasPresupuestoIconMarkup = `<circle cx="12" cy="12" r="7.8"/> <rect x="10" y="10" width="4" height="4" rx="0.6"/> <path d="M9.4 8.2l1 1M14.6 8.2l-1 1M9.4 15.8l1-1M14.6 15.8l-1-1"/>`;
export const SakuraMedianocheFinanzasPresupuestoIcon = createIcon(SakuraMedianocheFinanzasPresupuestoIconMarkup);
const SakuraMedianocheFinanzasInversionIconMarkup = `<path d="M4 19.2h16"/> <path d="M5 16.2l4.4-4.6 3.4 2.8 6.2-7"/> <path d="M15.8 7.4H19v3.2"/>`;
export const SakuraMedianocheFinanzasInversionIcon = createIcon(SakuraMedianocheFinanzasInversionIconMarkup);
const SakuraMedianocheEstudioLibrosIconMarkup = `<path d="M12 6.6C9.8 5 7.2 4.4 4.5 4.4v13.2c2.7 0 5.3.6 7.5 2.2 2.2-1.6 4.8-2.2 7.5-2.2V4.4c-2.7 0-5.3.6-7.5 2.2z"/> <path d="M12 6.6v13.2"/> <path d="M7.2 8.8h2M7.2 11.6h2M14.8 8.8h2M14.8 11.6h2"/>`;
export const SakuraMedianocheEstudioLibrosIcon = createIcon(SakuraMedianocheEstudioLibrosIconMarkup);
const SakuraMedianocheEstudioIdiomasIconMarkup = `<path d="M4.2 5.2h15.6v10.2h-9.4l-3.8 3v-3H4.2z"/> <path d="M8.2 12.4l1.6-4.4 1.6 4.4M8.8 11h2"/> <path d="M13.8 8.6h2.6M15.1 8.6v3.8"/>`;
export const SakuraMedianocheEstudioIdiomasIcon = createIcon(SakuraMedianocheEstudioIdiomasIconMarkup);
const SakuraMedianocheTrabajoProyectoIconMarkup = `<rect x="4" y="5.2" width="16" height="10.2" rx="1.6"/> <path d="M2.2 18.6h19.6"/> <path d="M13.4 9.4h4M13.4 12h3"/> <circle cx="8.6" cy="10.8" r="1.4"/>`;
export const SakuraMedianocheTrabajoProyectoIcon = createIcon(SakuraMedianocheTrabajoProyectoIconMarkup);
const SakuraMedianocheTrabajoLiderazgoIconMarkup = `<path d="M6 3.2v17.6"/> <path d="M6 5c3-1.2 6.2-1.2 9.4 0v7.2c-3.2-1.2-6.4-1.2-9.4 0z"/> <path d="M3.6 20.8h4.8"/>`;
export const SakuraMedianocheTrabajoLiderazgoIcon = createIcon(SakuraMedianocheTrabajoLiderazgoIconMarkup);
const SakuraMedianocheHabitosConstanciaIconMarkup = `<rect x="4" y="5" width="16" height="15" rx="2"/> <path d="M4 9.6h16M8 3.2v3.2M16 3.2v3.2"/> <path d="M8.6 14.8l2.2 2.2 4.6-4.6"/>`;
export const SakuraMedianocheHabitosConstanciaIcon = createIcon(SakuraMedianocheHabitosConstanciaIconMarkup);
const SakuraMedianocheHabitosEnfoqueIconMarkup = `<path d="M12 2.6l2.6 6.8L21.4 12l-6.8 2.6L12 21.4l-2.6-6.8L2.6 12l6.8-2.6z"/> <circle cx="12" cy="12" r="1.6"/>`;
export const SakuraMedianocheHabitosEnfoqueIcon = createIcon(SakuraMedianocheHabitosEnfoqueIconMarkup);
const SakuraMedianocheViajesExpedicionIconMarkup = `<path d="M3.2 14.8V9.4c0-1.3 1-2.3 2.3-2.3h7.1c2.9 0 5.5 1.6 7 4l1.6 2.5c.4.6.6 1.2.6 1.9z"/> <path d="M6.4 10.2h8"/> <circle cx="7.4" cy="17.2" r="1.5"/> <circle cx="16.4" cy="17.2" r="1.5"/> <path d="M2.4 19.8h19.2"/>`;
export const SakuraMedianocheViajesExpedicionIcon = createIcon(SakuraMedianocheViajesExpedicionIconMarkup);
const SakuraMedianocheViajesMapaIconMarkup = `<path d="M3.4 6.4l5.4-2 6.4 2.2 5.4-2v13.2l-5.4 2-6.4-2.2-5.4 2z"/> <path d="M8.8 4.4v13.2M15.2 6.6v13.2"/> <path d="M12 9.2a1.6 1.6 0 0 1 1.6 1.6c0 1.2-1.6 2.8-1.6 2.8s-1.6-1.6-1.6-2.8A1.6 1.6 0 0 1 12 9.2z"/>`;
export const SakuraMedianocheViajesMapaIcon = createIcon(SakuraMedianocheViajesMapaIconMarkup);
const SakuraMedianocheCreatividadEscrituraIconMarkup = `<path d="M14.4 5.4l4.2 4.2-9.4 9.4-4.8 1.2 1.2-4.8z"/> <path d="M12.8 7l4.2 4.2"/> <path d="M5.6 3.4c.9 1.2 1.3 2 1.3 2.6a1.3 1.3 0 0 1-2.6 0c0-.6.4-1.4 1.3-2.6z"/>`;
export const SakuraMedianocheCreatividadEscrituraIcon = createIcon(SakuraMedianocheCreatividadEscrituraIconMarkup);
const SakuraMedianocheCreatividadMusicaIconMarkup = `<path d="M5 13a7 7 0 0 1 14 0"/> <rect x="3.4" y="12.6" width="3.8" height="6.4" rx="1.7"/> <rect x="16.8" y="12.6" width="3.8" height="6.4" rx="1.7"/> <path d="M7.6 8L6.6 4.2l3.2 2.1M16.4 8l1-3.8-3.2 2.1"/>`;
export const SakuraMedianocheCreatividadMusicaIcon = createIcon(SakuraMedianocheCreatividadMusicaIconMarkup);
const SakuraMedianocheRelacionesVinculoIconMarkup = `<path d="M12 20.2s-7.2-4.4-7.2-9.6A4.2 4.2 0 0 1 12 8a4.2 4.2 0 0 1 7.2 2.6c0 5.2-7.2 9.6-7.2 9.6z"/> <path d="M18.8 4.2v2M17.8 5.2h2"/>`;
export const SakuraMedianocheRelacionesVinculoIcon = createIcon(SakuraMedianocheRelacionesVinculoIconMarkup);
const SakuraMedianocheRelacionesComunidadIconMarkup = `<circle cx="12" cy="6.4" r="2.4"/> <path d="M7.4 14.4c0-2.4 2.1-4 4.6-4s4.6 1.6 4.6 4"/> <circle cx="5.4" cy="9" r="1.8"/> <path d="M2.4 15c0-1.8 1.4-3 3-3.2"/> <circle cx="18.6" cy="9" r="1.8"/> <path d="M21.6 15c0-1.8-1.4-3-3-3.2"/> <path d="M5 19.6h14"/>`;
export const SakuraMedianocheRelacionesComunidadIcon = createIcon(SakuraMedianocheRelacionesComunidadIconMarkup);
const SakuraMedianocheHogarEspacioIconMarkup = `<path d="M2.6 12C6 11.6 9 9.4 12 6.5c3 2.9 6 5.1 9.4 5.5"/> <path d="M4.8 12.8h14.4"/> <path d="M6.6 12.8v7.2h10.8v-7.2"/> <path d="M10.4 20v-4.2h3.2V20"/>`;
export const SakuraMedianocheHogarEspacioIcon = createIcon(SakuraMedianocheHogarEspacioIconMarkup);
const SakuraMedianocheHogarGestionIconMarkup = `<circle cx="7.6" cy="8.4" r="3.2"/> <path d="M9.9 10.8l9.4 9.4"/> <path d="M15.4 16.2l2-2M17.6 18.4l2-2"/>`;
export const SakuraMedianocheHogarGestionIcon = createIcon(SakuraMedianocheHogarGestionIconMarkup);
const SakuraMedianocheMenteMeditacionIconMarkup = `<path d="M9.4 3.8h5.2M9.8 20.2h4.4M12 20.2v1.8"/> <path d="M8 6.4c-1.6 2-2.4 4-2.4 6.4s.8 4.4 2.4 6.4h8c1.6-2 2.4-4 2.4-6.4s-.8-4.4-2.4-6.4z"/> <path d="M6.2 10.4h11.6M6.2 13.6h11.6"/>`;
export const SakuraMedianocheMenteMeditacionIcon = createIcon(SakuraMedianocheMenteMeditacionIconMarkup);
const SakuraMedianocheMenteOcioIconMarkup = `<path d="M3 12.2a9 9 0 0 1 18 0c-1.5-1.2-3-1.2-4.5 0-1.5-1.2-3-1.2-4.5 0-1.5-1.2-3-1.2-4.5 0-1.5-1.2-3-1.2-4.5 0z"/> <path d="M12 12.2v6.4a2.1 2.1 0 0 0 4.2 0"/> <path d="M5.6 4.4l-.8 1.7M17.8 4l-.8 1.6M11.4 2.4l-.6 1.3"/>`;
export const SakuraMedianocheMenteOcioIcon = createIcon(SakuraMedianocheMenteOcioIconMarkup);
const SakuraMedianocheMetaFinitaIconMarkup = `<path d="M6.2 21V4.2"/> <path d="M6.2 5c3.4-1.3 6.8-1.3 10.2 0v7c-3.4-1.3-6.8-1.3-10.2 0z"/> <path d="M3.8 21h4.8"/>`;
export const SakuraMedianocheMetaFinitaIcon = createIcon(SakuraMedianocheMetaFinitaIconMarkup);
const SakuraMedianocheMetaRecurrenteIconMarkup = `<path d="M5 12a7 7 0 0 1 11.6-5.2"/> <path d="M16.8 3.2v3.8H13"/> <path d="M19 12a7 7 0 0 1-11.6 5.2"/> <path d="M7.2 20.8V17H11"/> <circle cx="12" cy="12" r="1.6"/>`;
export const SakuraMedianocheMetaRecurrenteIcon = createIcon(SakuraMedianocheMetaRecurrenteIconMarkup);

function normalize(value: string): string {
  return value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
}

const KEYWORD_RULES: readonly { readonly keywords: readonly string[]; readonly Icon: IconComponent }[] = [
  { keywords: ['entrenar', 'deporte', 'fuerza', 'correr', 'gimnasio'], Icon: SakuraMedianocheSaludFuerzaIcon },
  { keywords: ['dormir', 'descanso', 'sueno', 'recuperacion'], Icon: SakuraMedianocheSaludDescansoIcon },
  { keywords: ['cocinar', 'comer', 'dieta', 'nutricion', 'receta'], Icon: SakuraMedianocheAlimentacionCocinaIcon },
  { keywords: ['agua', 'beber', 'hidratacion', 'piel', 'cuidado'], Icon: SakuraMedianocheAlimentacionHidratacionIcon },
  { keywords: ['presupuesto', 'ahorro', 'gastos', 'monedero'], Icon: SakuraMedianocheFinanzasPresupuestoIcon },
  { keywords: ['invertir', 'patrimonio', 'fondos', 'jubilacion'], Icon: SakuraMedianocheFinanzasInversionIcon },
  { keywords: ['leer', 'libro', 'curso', 'estudiar', 'teoria'], Icon: SakuraMedianocheEstudioLibrosIcon },
  { keywords: ['idioma', 'examen', 'certificacion', 'practica'], Icon: SakuraMedianocheEstudioIdiomasIcon },
  { keywords: ['proyecto', 'portafolio', 'oficio', 'entregar'], Icon: SakuraMedianocheTrabajoProyectoIcon },
  { keywords: ['liderazgo', 'ascenso', 'rol', 'equipo'], Icon: SakuraMedianocheTrabajoLiderazgoIcon },
  { keywords: ['rutina', 'racha', 'diario', 'constancia'], Icon: SakuraMedianocheHabitosConstanciaIcon },
  { keywords: ['enfoque', 'orden', 'precision', 'concentracion'], Icon: SakuraMedianocheHabitosEnfoqueIcon },
  { keywords: ['viaje', 'expedicion', 'destino', 'mochila'], Icon: SakuraMedianocheViajesExpedicionIcon },
  { keywords: ['mapa', 'cultura', 'explorar', 'ruta', 'planificar'], Icon: SakuraMedianocheViajesMapaIcon },
  { keywords: ['escribir', 'dibujar', 'disenar', 'novela'], Icon: SakuraMedianocheCreatividadEscrituraIcon },
  { keywords: ['musica', 'instrumento', 'artesania', 'crear'], Icon: SakuraMedianocheCreatividadMusicaIcon },
  { keywords: ['familia', 'amigos', 'pareja', 'vinculo'], Icon: SakuraMedianocheRelacionesVinculoIcon },
  { keywords: ['mentoria', 'ayudar', 'comunidad', 'voluntariado'], Icon: SakuraMedianocheRelacionesComunidadIcon },
  { keywords: ['casa', 'hogar', 'orden', 'limpieza'], Icon: SakuraMedianocheHogarEspacioIcon },
  { keywords: ['tramites', 'mantenimiento', 'papeleo', 'gestion'], Icon: SakuraMedianocheHogarGestionIcon },
  { keywords: ['meditar', 'reflexionar', 'calma', 'diario'], Icon: SakuraMedianocheMenteMeditacionIcon },
  { keywords: ['ocio', 'lectura', 'libre', 'desconectar', 'juego'], Icon: SakuraMedianocheMenteOcioIcon },
  { keywords: ['evento', 'entrega'], Icon: SakuraMedianocheMetaFinitaIcon },
  { keywords: ['recurrente', 'continuo'], Icon: SakuraMedianocheMetaRecurrenteIcon },
];

const TAG_RULES: readonly { readonly tagId: string; readonly Icon: IconComponent }[] = [
  { tagId: 'tag-health', Icon: SakuraMedianocheSaludFuerzaIcon },
  { tagId: 'tag-personal', Icon: SakuraMedianocheHogarEspacioIcon },
  { tagId: 'tag-finance', Icon: SakuraMedianocheFinanzasPresupuestoIcon },
  { tagId: 'tag-study', Icon: SakuraMedianocheEstudioLibrosIcon },
  { tagId: 'tag-work', Icon: SakuraMedianocheTrabajoProyectoIcon },
];

export function resolveSakuraMedianocheIcon(goal: Goal): IconComponent {
  const title = normalize(goal.title);
  for (const rule of KEYWORD_RULES) {
    if (rule.keywords.some((keyword) => title.includes(keyword))) return rule.Icon;
  }
  for (const rule of TAG_RULES) {
    if (goal.tagIds.includes(rule.tagId)) return rule.Icon;
  }
  return goal.kind === 'finite' ? SakuraMedianocheMetaFinitaIcon : SakuraMedianocheMetaRecurrenteIcon;
}

export const brandIcon = SakuraMedianocheBrandIcon;
