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

const GlitchBrandIconMarkup = `<rect x="3.5" y="4" width="17" height="12.5" rx="1.5"/> <path d="M7 8l2.6 2.2L7 12.4"/> <rect x="11.6" y="9" width="2.6" height="3"/> <path d="M12 16.5v4M9.3 20.5h5.4"/> <path d="M2 6.2V4.6M22 17.8v1.6" opacity=".65"/>`;
export const GlitchBrandIcon = createIcon(GlitchBrandIconMarkup);
const GlitchSaludFuerzaIconMarkup = `<path d="M3.5 9v6M6.5 7v10M17.5 7v10M20.5 9v6M6.5 12h11"/>`;
export const GlitchSaludFuerzaIcon = createIcon(GlitchSaludFuerzaIconMarkup);
const GlitchSaludDescansoIconMarkup = `<path d="M19.5 14.5A7.5 7.5 0 0 1 9.5 4.5a7.5 7.5 0 1 0 10 10z"/> <path d="M16 5.5h3.2L16 8.9h3.2"/>`;
export const GlitchSaludDescansoIcon = createIcon(GlitchSaludDescansoIconMarkup);
const GlitchAlimentacionCocinaIconMarkup = `<path d="M4 17.5h16"/> <path d="M5.5 17.5a6.5 6.5 0 0 1 13 0"/> <path d="M12 8.5v2.2M10 6.8h4"/>`;
export const GlitchAlimentacionCocinaIcon = createIcon(GlitchAlimentacionCocinaIconMarkup);
const GlitchAlimentacionHidratacionIconMarkup = `<path d="M10 3.2h4"/> <path d="M10.6 3.2v2L8.8 7.4v12.4h6.4V7.4l-1.8-2.2"/> <path d="M8.8 13.5h6.4"/>`;
export const GlitchAlimentacionHidratacionIcon = createIcon(GlitchAlimentacionHidratacionIconMarkup);
const GlitchFinanzasPresupuestoIconMarkup = `<rect x="3.5" y="7" width="17" height="11" rx="1.5"/> <path d="M3.5 10.5h17"/> <circle cx="16" cy="14" r="1.6"/>`;
export const GlitchFinanzasPresupuestoIcon = createIcon(GlitchFinanzasPresupuestoIconMarkup);
const GlitchFinanzasInversionIconMarkup = `<path d="M4 18l5-5 3.4 3L20 8"/> <path d="M15.6 8H20v4.4"/> <path d="M4 20.6h9" opacity=".6"/>`;
export const GlitchFinanzasInversionIcon = createIcon(GlitchFinanzasInversionIconMarkup);
const GlitchEstudioLibrosIconMarkup = `<path d="M4 6.5c2.6-1 5.2-1 8 .5 2.8-1.5 5.4-1.5 8-.5v11c-2.6-1-5.2-1-8 .5-2.8-1.5-5.4-1.5-8-.5z"/> <path d="M12 7v11"/>`;
export const GlitchEstudioLibrosIcon = createIcon(GlitchEstudioLibrosIconMarkup);
const GlitchEstudioIdiomasIconMarkup = `<path d="M4 5.5h16V16h-9.5L6 19.5V16H4z"/> <path d="M8.6 13l1.9-4.6 1.9 4.6M9.3 11.6h2.4"/> <path d="M14.9 9h1.9a1.1 1.1 0 0 1 0 2.3h-1.9zM14.9 11.3h2.1a1.15 1.15 0 0 1 0 2.4h-2.1z"/>`;
export const GlitchEstudioIdiomasIcon = createIcon(GlitchEstudioIdiomasIconMarkup);
const GlitchTrabajoProyectoIconMarkup = `<rect x="3.5" y="7.5" width="17" height="11" rx="1.5"/> <path d="M9 7.5V5.3h6v2.2"/> <path d="M3.5 12.5h17"/>`;
export const GlitchTrabajoProyectoIcon = createIcon(GlitchTrabajoProyectoIconMarkup);
const GlitchTrabajoLiderazgoIconMarkup = `<circle cx="9" cy="7.6" r="2.8"/> <path d="M4 20v-1.4a5 5 0 0 1 10 0V20"/> <circle cx="17" cy="9.2" r="2"/> <path d="M16.4 13.7c2.2.5 3.8 2.3 3.8 4.6V20"/>`;
export const GlitchTrabajoLiderazgoIcon = createIcon(GlitchTrabajoLiderazgoIconMarkup);
const GlitchHabitosConstanciaIconMarkup = `<rect x="4" y="5.5" width="16" height="14" rx="1.5"/> <path d="M4 9.8h16M8.5 3.5v3M15.5 3.5v3"/> <path d="M8.4 14.4l2 2 4.2-4.2"/>`;
export const GlitchHabitosConstanciaIcon = createIcon(GlitchHabitosConstanciaIconMarkup);
const GlitchHabitosEnfoqueIconMarkup = `<circle cx="12" cy="12" r="7"/> <circle cx="12" cy="12" r="3.4"/> <path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3"/>`;
export const GlitchHabitosEnfoqueIcon = createIcon(GlitchHabitosEnfoqueIconMarkup);
const GlitchViajesExpedicionIconMarkup = `<path d="M21 4L3.5 11l5.5 2 2 5.5 3-4 4.5 2z"/> <path d="M9 13l2.5-2.2" opacity=".65"/>`;
export const GlitchViajesExpedicionIcon = createIcon(GlitchViajesExpedicionIconMarkup);
const GlitchViajesMapaIconMarkup = `<path d="M3.5 6.5l5-2 7 2 5-2v13l-5 2-7-2-5 2z"/> <path d="M8.5 4.5v13M15.5 6.5v13"/>`;
export const GlitchViajesMapaIcon = createIcon(GlitchViajesMapaIconMarkup);
const GlitchCreatividadEscrituraIconMarkup = `<path d="M4 20l1-4L16 5l3 3L8 19z"/> <path d="M14 7l3 3M4 20l4-1"/>`;
export const GlitchCreatividadEscrituraIcon = createIcon(GlitchCreatividadEscrituraIconMarkup);
const GlitchCreatividadMusicaIconMarkup = `<path d="M9 17.5V6l9-2v11.5"/> <circle cx="6.5" cy="17.5" r="2.5"/> <circle cx="15.5" cy="15.5" r="2.5"/>`;
export const GlitchCreatividadMusicaIcon = createIcon(GlitchCreatividadMusicaIconMarkup);
const GlitchRelacionesVinculoIconMarkup = `<path d="M12 20s-7-4.6-7-9.4A3.9 3.9 0 0 1 12 8a3.9 3.9 0 0 1 7 2.6C19 15.4 12 20 12 20z"/> <path d="M12 8.2v4.4" opacity=".65"/>`;
export const GlitchRelacionesVinculoIcon = createIcon(GlitchRelacionesVinculoIconMarkup);
const GlitchRelacionesComunidadIconMarkup = `<rect x="4" y="4" width="4" height="4"/> <rect x="16" y="4" width="4" height="4"/> <rect x="10" y="16" width="4" height="4"/> <path d="M8 6h8M6.5 8v3l4.5 4.5M17.5 8v3L13 15.5"/>`;
export const GlitchRelacionesComunidadIcon = createIcon(GlitchRelacionesComunidadIconMarkup);
const GlitchHogarEspacioIconMarkup = `<path d="M3.5 11.5L12 4l8.5 7.5"/> <path d="M5.8 10.2v9.8h12.4v-9.8"/> <path d="M10 20v-5h4v5"/>`;
export const GlitchHogarEspacioIcon = createIcon(GlitchHogarEspacioIconMarkup);
const GlitchHogarGestionIconMarkup = `<circle cx="8" cy="8" r="3.8"/> <path d="M10.8 10.8L20 20M16.6 16.6l2-2M14.4 14.4l2-2"/>`;
export const GlitchHogarGestionIcon = createIcon(GlitchHogarGestionIconMarkup);
const GlitchMenteMeditacionIconMarkup = `<path d="M12 19c-4.5 0-8-2.5-8-6 3.5 0 6 1.5 8 5 2-3.5 4.5-5 8-5 0 3.5-3.5 6-8 6z"/> <path d="M12 19c-2-3-2-7 0-10 2 3 2 7 0 10z"/>`;
export const GlitchMenteMeditacionIcon = createIcon(GlitchMenteMeditacionIconMarkup);
const GlitchMenteOcioIconMarkup = `<rect x="2.5" y="7" width="19" height="10" rx="4"/> <path d="M7 10v4M5 12h4"/> <circle cx="16" cy="11" r=".9"/> <circle cx="18.5" cy="13.5" r=".9"/>`;
export const GlitchMenteOcioIcon = createIcon(GlitchMenteOcioIconMarkup);
const GlitchMetaFinitaIconMarkup = `<path d="M5.5 21V4"/> <path d="M5.5 4h13.5v9H5.5"/> <path d="M5.5 8.5h13.5M10 4v9M14.5 4v9"/>`;
export const GlitchMetaFinitaIcon = createIcon(GlitchMetaFinitaIconMarkup);
const GlitchMetaRecurrenteIconMarkup = `<path d="M19.8 12a7.8 7.8 0 0 1-13.3 5.5M4.2 12a7.8 7.8 0 0 1 13.3-5.5"/> <path d="M17.8 3.2v3.5h-3.5M6.2 20.8v-3.5h3.5"/>`;
export const GlitchMetaRecurrenteIcon = createIcon(GlitchMetaRecurrenteIconMarkup);

function normalize(value: string): string {
  return value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
}

const KEYWORD_RULES: readonly { readonly keywords: readonly string[]; readonly Icon: IconComponent }[] = [
  { keywords: ['entrenar', 'deporte', 'fuerza', 'correr', 'gimnasio'], Icon: GlitchSaludFuerzaIcon },
  { keywords: ['dormir', 'descanso', 'sueno', 'recuperacion'], Icon: GlitchSaludDescansoIcon },
  { keywords: ['cocinar', 'comer', 'dieta', 'nutricion', 'receta'], Icon: GlitchAlimentacionCocinaIcon },
  { keywords: ['agua', 'beber', 'hidratacion', 'piel', 'cuidado'], Icon: GlitchAlimentacionHidratacionIcon },
  { keywords: ['presupuesto', 'ahorro', 'gastos', 'monedero'], Icon: GlitchFinanzasPresupuestoIcon },
  { keywords: ['invertir', 'patrimonio', 'fondos', 'jubilacion'], Icon: GlitchFinanzasInversionIcon },
  { keywords: ['leer', 'libro', 'curso', 'estudiar', 'teoria'], Icon: GlitchEstudioLibrosIcon },
  { keywords: ['idioma', 'examen', 'certificacion', 'practica'], Icon: GlitchEstudioIdiomasIcon },
  { keywords: ['proyecto', 'portafolio', 'oficio', 'entregar'], Icon: GlitchTrabajoProyectoIcon },
  { keywords: ['liderazgo', 'ascenso', 'rol', 'equipo'], Icon: GlitchTrabajoLiderazgoIcon },
  { keywords: ['rutina', 'racha', 'diario', 'constancia'], Icon: GlitchHabitosConstanciaIcon },
  { keywords: ['enfoque', 'orden', 'precision', 'concentracion'], Icon: GlitchHabitosEnfoqueIcon },
  { keywords: ['viaje', 'expedicion', 'destino', 'mochila'], Icon: GlitchViajesExpedicionIcon },
  { keywords: ['mapa', 'cultura', 'explorar', 'ruta', 'planificar'], Icon: GlitchViajesMapaIcon },
  { keywords: ['escribir', 'dibujar', 'disenar', 'novela'], Icon: GlitchCreatividadEscrituraIcon },
  { keywords: ['musica', 'instrumento', 'artesania', 'crear'], Icon: GlitchCreatividadMusicaIcon },
  { keywords: ['familia', 'amigos', 'pareja', 'vinculo'], Icon: GlitchRelacionesVinculoIcon },
  { keywords: ['mentoria', 'ayudar', 'comunidad', 'voluntariado'], Icon: GlitchRelacionesComunidadIcon },
  { keywords: ['casa', 'hogar', 'orden', 'limpieza'], Icon: GlitchHogarEspacioIcon },
  { keywords: ['tramites', 'mantenimiento', 'papeleo', 'gestion'], Icon: GlitchHogarGestionIcon },
  { keywords: ['meditar', 'reflexionar', 'calma', 'diario'], Icon: GlitchMenteMeditacionIcon },
  { keywords: ['ocio', 'lectura', 'libre', 'desconectar', 'juego'], Icon: GlitchMenteOcioIcon },
  { keywords: ['evento', 'entrega'], Icon: GlitchMetaFinitaIcon },
  { keywords: ['recurrente', 'continuo'], Icon: GlitchMetaRecurrenteIcon },
];

const TAG_RULES: readonly { readonly tagId: string; readonly Icon: IconComponent }[] = [
  { tagId: 'tag-health', Icon: GlitchSaludFuerzaIcon },
  { tagId: 'tag-personal', Icon: GlitchHogarEspacioIcon },
  { tagId: 'tag-finance', Icon: GlitchFinanzasPresupuestoIcon },
  { tagId: 'tag-study', Icon: GlitchEstudioLibrosIcon },
  { tagId: 'tag-work', Icon: GlitchTrabajoProyectoIcon },
];

export function resolveGlitchIcon(goal: Goal): IconComponent {
  const title = normalize(goal.title);
  for (const rule of KEYWORD_RULES) {
    if (rule.keywords.some((keyword) => title.includes(keyword))) return rule.Icon;
  }
  for (const rule of TAG_RULES) {
    if (goal.tagIds.includes(rule.tagId)) return rule.Icon;
  }
  return goal.kind === 'finite' ? GlitchMetaFinitaIcon : GlitchMetaRecurrenteIcon;
}

export const brandIcon = GlitchBrandIcon;
