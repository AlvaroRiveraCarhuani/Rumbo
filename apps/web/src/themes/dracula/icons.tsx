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

const DraculaBrandIconMarkup = `<circle cx="12" cy="12" r="9.2"/> <path d="M4.5 17.6 4.5 12.4 6.3 10.4 8.1 12.4 8.1 17.6"/> <path d="M9.8 17.6 9.8 9.8 12.1 7.4 14.4 9.8 14.4 17.6"/> <path d="M16.1 17.6 16.1 12.4 17.9 10.4 19.7 12.4 19.7 17.6"/> <path d="M8.1 17.6H16.1"/> <path d="M11.2 17.6V15.4a.9.9 0 0 1 1.8 0V17.6"/>`;
export const DraculaBrandIcon = createIcon(DraculaBrandIconMarkup);
const DraculaSaludFuerzaIconMarkup = `<path d="M4 6c2.6 1.6 5.3 2.4 8 2.4s5.4-.8 8-2.4"/> <path d="M7.2 7.2c.2 3.4 1 6.4 2.3 8.8 1.2-2.3 1.7-5 1.8-8"/> <path d="M16.8 7.2c-.2 3.4-1 6.4-2.3 8.8-1.2-2.3-1.7-5-1.8-8"/>`;
export const DraculaSaludFuerzaIcon = createIcon(DraculaSaludFuerzaIconMarkup);
const DraculaSaludDescansoIconMarkup = `<path d="M9.2 3h5.6l3.2 5.2-2 12.8H8l-2-12.8z"/> <path d="M12 8.4v7.2"/> <path d="M9.9 10.7h4.2"/>`;
export const DraculaSaludDescansoIcon = createIcon(DraculaSaludDescansoIconMarkup);
const DraculaAlimentacionCocinaIconMarkup = `<path d="M4.6 10.4h14.8"/> <path d="M6.2 10.4c0 4.6 2.1 7.4 5.8 7.4s5.8-2.8 5.8-7.4"/> <path d="M5.6 12.2 4 13.4M18.4 12.2 20 13.4"/> <path d="M9.2 7.6c.7-1.1.3-2.1-.5-3"/> <path d="M12 7.4c.7-1.1.3-2.1-.5-3"/> <path d="M14.8 7.6c.7-1.1.3-2.1-.5-3"/>`;
export const DraculaAlimentacionCocinaIcon = createIcon(DraculaAlimentacionCocinaIconMarkup);
const DraculaAlimentacionHidratacionIconMarkup = `<path d="M7 3.5h10c0 4.6-2 7.4-5 7.4s-5-2.8-5-7.4z"/> <path d="M12 10.9v7"/> <path d="M8.4 20.3c.4-1.6 1.8-2.4 3.6-2.4s3.2.8 3.6 2.4"/> <path d="M9.4 6.4h5.2"/>`;
export const DraculaAlimentacionHidratacionIcon = createIcon(DraculaAlimentacionHidratacionIconMarkup);
const DraculaFinanzasPresupuestoIconMarkup = `<path d="M4 10.4c0-3.4 2.7-5.6 8-5.6s8 2.2 8 5.6V19H4z"/> <path d="M4 11.4h16"/> <rect x="10.7" y="11.6" width="2.6" height="3.4" rx="0.9"/> <path d="M7.6 5.6V4.2M16.4 5.6V4.2"/>`;
export const DraculaFinanzasPresupuestoIcon = createIcon(DraculaFinanzasPresupuestoIconMarkup);
const DraculaFinanzasInversionIconMarkup = `<path d="M4.6 17.4 3.6 7.6l4.4 3.2L12 4.4l4 6.4 4.4-3.2-1 9.8z"/> <path d="M5.2 20.4h13.6"/> <circle cx="12" cy="13.4" r="1.1"/>`;
export const DraculaFinanzasInversionIcon = createIcon(DraculaFinanzasInversionIconMarkup);
const DraculaEstudioLibrosIconMarkup = `<path d="M5 4.2h9.8l4.2 4.2v11.4H5z"/> <path d="M14.8 4.2v4.2H19"/> <path d="M12 10.6v4.8"/> <path d="M10 12.4h4"/>`;
export const DraculaEstudioLibrosIcon = createIcon(DraculaEstudioLibrosIconMarkup);
const DraculaEstudioIdiomasIconMarkup = `<rect x="3.5" y="5.4" width="17" height="13.2" rx="1.6"/> <path d="M4.2 7.6 12 13l7.8-5.4"/> <circle cx="12" cy="15.6" r="2.5"/> <circle cx="12" cy="15.6" r="0.9"/>`;
export const DraculaEstudioIdiomasIcon = createIcon(DraculaEstudioIdiomasIconMarkup);
const DraculaTrabajoProyectoIconMarkup = `<path d="M9.4 3h5.2v11.4L12 20.8l-2.6-6.4z"/> <path d="M9.5 7.4h5"/> <path d="M5.5 6.2 8 3.7M18.5 6.2 16 3.7" opacity="0.9"/>`;
export const DraculaTrabajoProyectoIcon = createIcon(DraculaTrabajoProyectoIconMarkup);
const DraculaTrabajoLiderazgoIconMarkup = `<path d="M5.8 20.2 15.4 10.4"/> <circle cx="17.4" cy="8.4" r="2.8"/> <path d="M17.4 3.4v1.6M21.2 5.2l-1.2 1.2M13.6 5.2l1.2 1.2"/> <path d="M4.6 18.8 5.8 20.2" opacity="0.9"/>`;
export const DraculaTrabajoLiderazgoIcon = createIcon(DraculaTrabajoLiderazgoIconMarkup);
const DraculaHabitosConstanciaIconMarkup = `<path d="M9.8 10.4h4.4v8.4a1.3 1.3 0 0 1-1.3 1.3h-1.8a1.3 1.3 0 0 1-1.3-1.3z"/> <path d="M12 8.4v2"/> <path d="M12 3.2c1.4 1.6 1.7 3 .9 4.4-.4.7-1.5.7-1.9 0-.7-1.4-.4-2.8 1-4.4z"/> <path d="M8 20.7h8"/>`;
export const DraculaHabitosConstanciaIcon = createIcon(DraculaHabitosConstanciaIconMarkup);
const DraculaHabitosEnfoqueIconMarkup = `<path d="M6.5 3.5h11"/> <path d="M6.5 20.5h11"/> <path d="M8 3.5v2.6c0 1.9 4 3 4 5.4 0 2.4-4 3.5-4 5.4v3.6"/> <path d="M16 3.5v2.6c0 1.9-4 3-4 5.4 0 2.4 4 3.5 4 5.4v3.6"/> <path d="M10.2 17.8h3.6"/>`;
export const DraculaHabitosEnfoqueIcon = createIcon(DraculaHabitosEnfoqueIconMarkup);
const DraculaViajesExpedicionIconMarkup = `<path d="M3.8 13.8v-3.4c0-2.2 1.8-4 4-4h8.4c2.2 0 4 1.8 4 4v3.4z"/> <circle cx="8" cy="17.6" r="2.4"/> <circle cx="16" cy="17.6" r="2.4"/> <path d="M8 15.2v-1.4M16 15.2v-1.4"/> <path d="M10 10.2h4v2.2h-4z"/> <path d="M20.2 12.2 22 11"/>`;
export const DraculaViajesExpedicionIcon = createIcon(DraculaViajesExpedicionIconMarkup);
const DraculaViajesMapaIconMarkup = `<path d="M3.5 6.5 9 4.5l6 2 5.5-2v13l-5.5 2-6-2-5.5 2z"/> <path d="M9 4.5v13M15 6.5v13"/> <path d="M5.2 14.6c1.8-1.6 3-.4 4.3-.8s2.2-1.8 3.8-1.8 2.2.8 3.2.2"/> <circle cx="17.6" cy="11.4" r="1.1"/>`;
export const DraculaViajesMapaIcon = createIcon(DraculaViajesMapaIconMarkup);
const DraculaCreatividadEscrituraIconMarkup = `<path d="M19.5 4.5c-6.5.4-10.4 3.4-11.7 8.4-.4 1.7-.4 3.2-.2 4.4 1.2.2 2.7.2 4.4-.2 5-1.3 7.6-5.2 7.5-12.6z"/> <path d="M4.5 19.5 13.5 10.5"/> <path d="M13.5 10.5 13 7.4M13.5 10.5l3.1.2"/>`;
export const DraculaCreatividadEscrituraIcon = createIcon(DraculaCreatividadEscrituraIconMarkup);
const DraculaCreatividadMusicaIconMarkup = `<path d="M7 20.5V4.6A1.6 1.6 0 0 1 8.6 3h7.2"/> <path d="M15.8 3c1.7 5.6-.2 11.7-8.8 14.3"/> <path d="M10 4.2v6.6M12.2 4.2v5.8M14.4 4.2v4.2"/> <path d="M5.2 20.5h6.2"/>`;
export const DraculaCreatividadMusicaIcon = createIcon(DraculaCreatividadMusicaIconMarkup);
const DraculaRelacionesVinculoIconMarkup = `<path d="M3.6 4.4h4.8c0 2.9-.8 4.6-2.4 4.6S3.6 7.3 3.6 4.4z"/> <path d="M6 9v5.6"/> <path d="M4.2 17.8c.3-1.5.9-2.2 1.8-2.2s1.5.7 1.8 2.2"/> <path d="M15.6 4.4h4.8c0 2.9-.8 4.6-2.4 4.6s-2.4-1.7-2.4-4.6z"/> <path d="M18 9v5.6"/> <path d="M16.2 17.8c.3-1.5.9-2.2 1.8-2.2s1.5.7 1.8 2.2"/> <path d="M12 4.2c.9 1.2 1.1 2 .6 2.8-.3.5-1 .5-1.3 0-.5-.8-.3-1.6.7-2.8z"/>`;
export const DraculaRelacionesVinculoIcon = createIcon(DraculaRelacionesVinculoIconMarkup);
const DraculaRelacionesComunidadIconMarkup = `<circle cx="12" cy="12" r="8.6" stroke-dasharray="2 3.4"/> <circle cx="12" cy="3.4" r="1.3"/> <circle cx="4.6" cy="16.2" r="1.3"/> <circle cx="19.4" cy="16.2" r="1.3"/> <path d="M12 9.2c1.8 0 3.2 1.2 4 2.8l1.6-.6-1 2c-.7 1.4-2.4 2.2-4.6 2.2s-3.9-.8-4.6-2.2l-1-2 1.6.6c.8-1.6 2.2-2.8 4-2.8z"/>`;
export const DraculaRelacionesComunidadIcon = createIcon(DraculaRelacionesComunidadIconMarkup);
const DraculaHogarEspacioIconMarkup = `<path d="M4.5 20v-7.5l1.8-2 1.8 2V20"/> <path d="M9.6 20V9.8L12 7.4l2.4 2.4V20"/> <path d="M16 20v-7.5l1.8-2 1.8 2V20"/> <path d="M3.4 20h17.2"/> <path d="M11.2 20v-2.4a.8.8 0 0 1 1.6 0V20"/>`;
export const DraculaHogarEspacioIcon = createIcon(DraculaHogarEspacioIconMarkup);
const DraculaHogarGestionIconMarkup = `<circle cx="7.8" cy="7.8" r="3.6"/> <path d="M10.4 10.4 19.6 19.6"/> <path d="M16.1 14.9l2.1 2.1M13.4 17.6l2.1 2.1"/>`;
export const DraculaHogarGestionIcon = createIcon(DraculaHogarGestionIconMarkup);
const DraculaMenteMeditacionIconMarkup = `<path d="M19.6 14.6A8.6 8.6 0 1 1 9.4 4.4a6.8 6.8 0 0 0 10.2 10.2z"/> <path d="M16 3.2l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8z"/>`;
export const DraculaMenteMeditacionIcon = createIcon(DraculaMenteMeditacionIconMarkup);
const DraculaMenteOcioIconMarkup = `<path d="M4.5 3.8h15"/> <path d="M12 3.8v2.4"/> <path d="M12 6.2c2.6 0 4.2 2 4.2 4.8 0 3-1.8 5.6-4.2 9.2-2.4-3.6-4.2-6.2-4.2-9.2 0-2.8 1.6-4.8 4.2-4.8z"/> <path d="M9.2 10c1.2 1.4 1.6 3 1.2 5M14.8 10c-1.2 1.4-1.6 3-1.2 5"/>`;
export const DraculaMenteOcioIcon = createIcon(DraculaMenteOcioIconMarkup);
const DraculaMetaFinitaIconMarkup = `<path d="M12 3.2v17.6"/> <path d="M6.8 8.2h10.4"/> <circle cx="12" cy="8.2" r="1.4"/> <path d="M9.8 3.2h4.4"/>`;
export const DraculaMetaFinitaIcon = createIcon(DraculaMetaFinitaIconMarkup);
const DraculaMetaRecurrenteIconMarkup = `<path d="M4.6 12a7.4 7.4 0 0 1 12.6-5.3"/> <path d="M17.4 3.4v3.6h-3.6"/> <path d="M19.4 12a7.4 7.4 0 0 1-12.6 5.3"/> <path d="M6.6 20.6V17h3.6"/> <path d="M14.4 11.2a3.4 3.4 0 1 1-3.6-4.6 2.7 2.7 0 0 0 3.6 4.6z"/>`;
export const DraculaMetaRecurrenteIcon = createIcon(DraculaMetaRecurrenteIconMarkup);

function normalize(value: string): string {
  return value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
}

const KEYWORD_RULES: readonly { readonly keywords: readonly string[]; readonly Icon: IconComponent }[] = [
  { keywords: ['entrenar', 'deporte', 'fuerza', 'gimnasio'], Icon: DraculaSaludFuerzaIcon },
  { keywords: ['dormir', 'descanso', 'sueno', 'recuperacion'], Icon: DraculaSaludDescansoIcon },
  { keywords: ['cocinar', 'comer', 'dieta', 'nutricion'], Icon: DraculaAlimentacionCocinaIcon },
  { keywords: ['agua', 'beber', 'hidratacion', 'brindar'], Icon: DraculaAlimentacionHidratacionIcon },
  { keywords: ['presupuesto', 'ahorro', 'gastos', 'monedero'], Icon: DraculaFinanzasPresupuestoIcon },
  { keywords: ['invertir', 'patrimonio', 'fondos', 'jubilacion'], Icon: DraculaFinanzasInversionIcon },
  { keywords: ['leer', 'libro', 'curso', 'estudiar', 'teoria'], Icon: DraculaEstudioLibrosIcon },
  { keywords: ['idioma', 'examen', 'certificacion', 'practica'], Icon: DraculaEstudioIdiomasIcon },
  { keywords: ['proyecto', 'portafolio', 'oficio', 'entregar'], Icon: DraculaTrabajoProyectoIcon },
  { keywords: ['liderazgo', 'ascenso', 'rol', 'equipo'], Icon: DraculaTrabajoLiderazgoIcon },
  { keywords: ['rutina', 'racha', 'diario', 'constancia'], Icon: DraculaHabitosConstanciaIcon },
  { keywords: ['enfoque', 'orden', 'precision', 'concentracion'], Icon: DraculaHabitosEnfoqueIcon },
  { keywords: ['viaje', 'expedicion', 'destino', 'mochila'], Icon: DraculaViajesExpedicionIcon },
  { keywords: ['mapa', 'cultura', 'explorar', 'ruta'], Icon: DraculaViajesMapaIcon },
  { keywords: ['escribir', 'dibujar', 'disenar', 'novela'], Icon: DraculaCreatividadEscrituraIcon },
  { keywords: ['musica', 'instrumento', 'artesania', 'crear'], Icon: DraculaCreatividadMusicaIcon },
  { keywords: ['familia', 'amigos', 'pareja', 'vinculo'], Icon: DraculaRelacionesVinculoIcon },
  { keywords: ['mentoria', 'ayudar', 'comunidad', 'voluntariado'], Icon: DraculaRelacionesComunidadIcon },
  { keywords: ['casa', 'hogar', 'orden', 'limpieza'], Icon: DraculaHogarEspacioIcon },
  { keywords: ['tramites', 'mantenimiento', 'papeleo', 'gestion'], Icon: DraculaHogarGestionIcon },
  { keywords: ['meditar', 'reflexionar', 'calma', 'diario'], Icon: DraculaMenteMeditacionIcon },
  { keywords: ['ocio', 'lectura', 'libre', 'desconectar', 'juego'], Icon: DraculaMenteOcioIcon },
  { keywords: ['evento', 'entrega'], Icon: DraculaMetaFinitaIcon },
  { keywords: ['recurrente', 'continuo'], Icon: DraculaMetaRecurrenteIcon },
];

const TAG_RULES: readonly { readonly tagId: string; readonly Icon: IconComponent }[] = [
  { tagId: 'tag-health', Icon: DraculaSaludFuerzaIcon },
  { tagId: 'tag-personal', Icon: DraculaHogarEspacioIcon },
  { tagId: 'tag-finance', Icon: DraculaFinanzasPresupuestoIcon },
  { tagId: 'tag-study', Icon: DraculaEstudioLibrosIcon },
  { tagId: 'tag-work', Icon: DraculaTrabajoProyectoIcon },
];

export function resolveDraculaIcon(goal: Goal): IconComponent {
  const title = normalize(goal.title);
  for (const rule of KEYWORD_RULES) {
    if (rule.keywords.some((keyword) => title.includes(keyword))) return rule.Icon;
  }
  for (const rule of TAG_RULES) {
    if (goal.tagIds.includes(rule.tagId)) return rule.Icon;
  }
  return goal.kind === 'finite' ? DraculaMetaFinitaIcon : DraculaMetaRecurrenteIcon;
}

export const brandIcon = DraculaBrandIcon;