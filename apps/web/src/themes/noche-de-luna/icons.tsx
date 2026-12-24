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

const NocheDeLunaBrandIconMarkup = `<circle cx="12" cy="8.4" r="4.4"/> <circle cx="10.6" cy="7.4" r=".8"/> <circle cx="13.4" cy="9.6" r=".6"/> <path d="M5 16.8c1.4-.9 2.8-.9 4.2 0s2.8.9 4.2 0 2.8-.9 4.2 0"/> <path d="M7 20c1.1-.7 2.3-.7 3.4 0s2.3.7 3.4 0"/> <path d="M18.6 4.4v1.8M17.7 5.3h1.8"/>`;
export const NocheDeLunaBrandIcon = createIcon(NocheDeLunaBrandIconMarkup);
const NocheDeLunaSaludFuerzaIconMarkup = `<path d="M8.6 8.6V8a3.4 3.4 0 0 1 6.8 0v.6"/> <path d="M7 8.6h10l1.2 5.8a4.2 4.2 0 0 1-4.1 5H9.9a4.2 4.2 0 0 1-4.1-5Z"/>`;
export const NocheDeLunaSaludFuerzaIcon = createIcon(NocheDeLunaSaludFuerzaIconMarkup);
const NocheDeLunaSaludDescansoIconMarkup = `<path d="M14.6 4.4a6.4 6.4 0 1 0 5 10.6 5.2 5.2 0 1 1-5-10.6Z"/> <path d="M5.4 7.2v2.4M4.2 8.4h2.4"/>`;
export const NocheDeLunaSaludDescansoIcon = createIcon(NocheDeLunaSaludDescansoIconMarkup);
const NocheDeLunaAlimentacionCocinaIconMarkup = `<path d="M5.2 9.4h13.6v5a3.4 3.4 0 0 1-3.4 3.4H8.6a3.4 3.4 0 0 1-3.4-3.4Z"/> <path d="M3.6 9.4h16.8"/> <path d="M8.4 6.4c-.8-1.2.8-1.8 0-3.2M12.6 6.4c-.8-1.2.8-1.8 0-3.2"/> <path d="M7.6 21c1.4-.9 2.9-.9 4.4 0s3 .9 4.4 0"/>`;
export const NocheDeLunaAlimentacionCocinaIcon = createIcon(NocheDeLunaAlimentacionCocinaIconMarkup);
const NocheDeLunaAlimentacionHidratacionIconMarkup = `<path d="M9.4 3.4h5.2"/> <path d="M10.4 3.4v2.2c-1.6.8-2.6 2.4-2.6 4.2v7.4a3 3 0 0 0 3 3h2.4a3 3 0 0 0 3-3V9.8c0-1.8-1-3.4-2.6-4.2V3.4"/> <path d="M8 12.4c1.3-.8 2.6-.8 4 0s2.7.8 4 0"/>`;
export const NocheDeLunaAlimentacionHidratacionIcon = createIcon(NocheDeLunaAlimentacionHidratacionIconMarkup);
const NocheDeLunaFinanzasPresupuestoIconMarkup = `<path d="M4.4 11.2h15.2v7.4a1.6 1.6 0 0 1-1.6 1.6H6a1.6 1.6 0 0 1-1.6-1.6Z"/> <path d="M4.4 11.2V9.4a4.2 4.2 0 0 1 4.2-4.2h6.8a4.2 4.2 0 0 1 4.2 4.2v1.8"/> <rect x="10.4" y="10.4" width="3.2" height="3.6" rx=".8"/>`;
export const NocheDeLunaFinanzasPresupuestoIcon = createIcon(NocheDeLunaFinanzasPresupuestoIconMarkup);
const NocheDeLunaFinanzasInversionIconMarkup = `<path d="M12 20.2V10"/> <path d="M12 12c-3.4 0-5.6-2-5.6-5 3.4 0 5.6 2 5.6 5Z"/> <path d="M12 15c3.4 0 5.6-2 5.6-5-3.4 0-5.6 2-5.6 5Z"/> <path d="M6.6 20.2h10.8"/>`;
export const NocheDeLunaFinanzasInversionIcon = createIcon(NocheDeLunaFinanzasInversionIconMarkup);
const NocheDeLunaEstudioLibrosIconMarkup = `<path d="M12 6.8c-1.8-1.3-4.2-1.7-7.4-1.3v11c3.2-.4 5.6 0 7.4 1.3 1.8-1.3 4.2-1.7 7.4-1.3v-11c-3.2-.4-5.6 0-7.4 1.3Z"/> <path d="M12 6.8v11"/>`;
export const NocheDeLunaEstudioLibrosIcon = createIcon(NocheDeLunaEstudioLibrosIconMarkup);
const NocheDeLunaEstudioIdiomasIconMarkup = `<path d="M4.4 5.6h15.2v9.2a2 2 0 0 1-2 2H11l-4.2 3.4v-3.4H6.4a2 2 0 0 1-2-2Z"/> <path d="M8 9.4h7.6M8 12.2h4.8"/>`;
export const NocheDeLunaEstudioIdiomasIcon = createIcon(NocheDeLunaEstudioIdiomasIconMarkup);
const NocheDeLunaTrabajoProyectoIconMarkup = `<path d="M8.2 20.6l1.4-12.4h4.8l1.4 12.4"/> <path d="M6.6 20.6h10.8"/> <rect x="9.4" y="5.6" width="5.2" height="2.6" rx=".8"/> <path d="M10 5.6V3.8h4v1.8"/> <path d="M7.2 8.6 4.4 7.4M16.8 8.6l2.8-1.2"/>`;
export const NocheDeLunaTrabajoProyectoIcon = createIcon(NocheDeLunaTrabajoProyectoIconMarkup);
const NocheDeLunaTrabajoLiderazgoIconMarkup = `<circle cx="12" cy="12" r="8.6"/> <path d="M12 5.4 13.7 10.3 18.6 12 13.7 13.7 12 18.6 10.3 13.7 5.4 12 10.3 10.3Z"/>`;
export const NocheDeLunaTrabajoLiderazgoIcon = createIcon(NocheDeLunaTrabajoLiderazgoIconMarkup);
const NocheDeLunaHabitosConstanciaIconMarkup = `<rect x="4.4" y="5.4" width="15.2" height="14.2" rx="2"/> <path d="M8.2 3.4v3.6M15.8 3.4v3.6M4.4 9.4h15.2"/> <path d="M13.4 12.8a2.3 2.3 0 1 0 1.7 3.6 2 2 0 1 1-1.7-3.6Z"/>`;
export const NocheDeLunaHabitosConstanciaIcon = createIcon(NocheDeLunaHabitosConstanciaIconMarkup);
const NocheDeLunaHabitosEnfoqueIconMarkup = `<circle cx="12" cy="12" r="8.4"/> <circle cx="12" cy="12" r="4.8"/> <circle cx="12" cy="12" r="1.3"/> <path d="M12 1.6v3M12 19.4v3M1.6 12h3M19.4 12h3"/>`;
export const NocheDeLunaHabitosEnfoqueIcon = createIcon(NocheDeLunaHabitosEnfoqueIconMarkup);
const NocheDeLunaViajesExpedicionIconMarkup = `<path d="M4.4 16.8h15.2l-2 3.4H6.4Z"/> <path d="M12 4.2v12.6"/> <path d="M12 5.4c3.8 1.8 6.2 5 6.2 8.8H12Z"/> <path d="M12 8.4c-2.8 1.2-4.6 3.4-4.6 5.8H12Z"/>`;
export const NocheDeLunaViajesExpedicionIcon = createIcon(NocheDeLunaViajesExpedicionIconMarkup);
const NocheDeLunaViajesMapaIconMarkup = `<path d="M3.4 6.6 8.8 4.8v12.6l-5.4 1.8Z"/> <path d="M8.8 4.8l6.4 2v12.6l-6.4-2Z"/> <path d="M15.2 6.8l5.4-1.8v12.6l-5.4 1.8Z"/> <path d="M11.4 8.8c1.4 1.4 1.2 3.1 2.6 4.4"/>`;
export const NocheDeLunaViajesMapaIcon = createIcon(NocheDeLunaViajesMapaIconMarkup);
const NocheDeLunaCreatividadEscrituraIconMarkup = `<path d="M4.6 20h6.2l-.8-4.6H5.4Z"/> <path d="M17.8 3.6c1.6 4.4.8 8.8-2 12.2-1.6 1.8-3.4 2.8-5.2 3.2l1.2-4.2c1-3.8 2.8-7.8 6-11.2Z"/> <path d="M13.4 11.2 6.4 18.2"/>`;
export const NocheDeLunaCreatividadEscrituraIcon = createIcon(NocheDeLunaCreatividadEscrituraIconMarkup);
const NocheDeLunaCreatividadMusicaIconMarkup = `<path d="M9.2 17.6V6.6l8.4-1.8v11"/> <path d="M9.2 9.8l8.4-1.8"/> <circle cx="7" cy="17.6" r="2.2"/> <circle cx="15.4" cy="15.8" r="2.2"/>`;
export const NocheDeLunaCreatividadMusicaIcon = createIcon(NocheDeLunaCreatividadMusicaIconMarkup);
const NocheDeLunaRelacionesVinculoIconMarkup = `<circle cx="9.2" cy="13.8" r="4.6"/> <circle cx="14.8" cy="13.8" r="4.6"/> <path d="M12 2.4v2M11 3.4h2"/>`;
export const NocheDeLunaRelacionesVinculoIcon = createIcon(NocheDeLunaRelacionesVinculoIconMarkup);
const NocheDeLunaRelacionesComunidadIconMarkup = `<path d="M12 3.8c2.4 3 4.2 5 4.2 7.8a4.2 4.2 0 0 1-8.4 0c0-1.5.8-2.7 1.8-3.7.4 1.2 1 1.7 1.6 2 .1-2.1-.5-4.1.8-6.1Z"/> <path d="M4.6 19.6l14.8-3.4M6.8 16.2l10.4 3.6"/>`;
export const NocheDeLunaRelacionesComunidadIcon = createIcon(NocheDeLunaRelacionesComunidadIconMarkup);
const NocheDeLunaHogarEspacioIconMarkup = `<path d="M3.4 11.4 12 4l8.6 7.4"/> <path d="M5.8 10.2v10h12.4v-10"/> <path d="M10 20.2v-5.2h4v5.2"/> <path d="M15.8 5.8V3.6h2v4"/>`;
export const NocheDeLunaHogarEspacioIcon = createIcon(NocheDeLunaHogarEspacioIconMarkup);
const NocheDeLunaHogarGestionIconMarkup = `<circle cx="7.6" cy="16.4" r="3.4"/> <path d="M10 14 19.6 4.4"/> <path d="M16.4 7.6l2 2M18.8 5.2l2 2"/>`;
export const NocheDeLunaHogarGestionIcon = createIcon(NocheDeLunaHogarGestionIconMarkup);
const NocheDeLunaMenteMeditacionIconMarkup = `<path d="M14.2 4.2a5.8 5.8 0 1 0 5 9.8 4.8 4.8 0 1 1-5-9.8Z"/> <path d="M4.4 18.6c2-1 4.2-1 6.8 0s4.8 1 6.8 0"/> <path d="M7.4 21.4c1.6-.8 3.4-.8 5.2 0"/>`;
export const NocheDeLunaMenteMeditacionIcon = createIcon(NocheDeLunaMenteMeditacionIconMarkup);
const NocheDeLunaMenteOcioIconMarkup = `<path d="M4.8 9.6h10.4v5.6a4 4 0 0 1-4 4H8.8a4 4 0 0 1-4-4Z"/> <path d="M15.2 11h1.8a2.5 2.5 0 0 1 0 5h-1.8"/> <path d="M8.2 6.6c-.8-1.2.8-1.8 0-3.2M11.8 6.6c-.8-1.2.8-1.8 0-3.2"/> <path d="M4 21h12.4"/>`;
export const NocheDeLunaMenteOcioIcon = createIcon(NocheDeLunaMenteOcioIconMarkup);
const NocheDeLunaMetaFinitaIconMarkup = `<path d="M8 19.4V3.8"/> <path d="M8 4.6h8.6l-2.2 3 2.2 3H8"/> <path d="M3.4 19.4h17.2"/>`;
export const NocheDeLunaMetaFinitaIcon = createIcon(NocheDeLunaMetaFinitaIconMarkup);
const NocheDeLunaMetaRecurrenteIconMarkup = `<path d="M5 8.4A7.8 7.8 0 0 1 18.8 7"/> <path d="M17.6 3.8 18.9 7l-3.3.6"/> <path d="M19 15.6A7.8 7.8 0 0 1 5.2 17"/> <path d="M6.4 20.2 5.1 17l3.3-.6"/>`;
export const NocheDeLunaMetaRecurrenteIcon = createIcon(NocheDeLunaMetaRecurrenteIconMarkup);

function normalize(value: string): string {
  return value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
}

const KEYWORD_RULES: readonly { readonly keywords: readonly string[]; readonly Icon: IconComponent }[] = [
  { keywords: ['entrenar', 'deporte', 'fuerza', 'correr', 'gimnasio'], Icon: NocheDeLunaSaludFuerzaIcon },
  { keywords: ['dormir', 'descanso', 'sueno', 'recuperacion'], Icon: NocheDeLunaSaludDescansoIcon },
  { keywords: ['cocinar', 'comer', 'dieta', 'nutricion', 'receta'], Icon: NocheDeLunaAlimentacionCocinaIcon },
  { keywords: ['agua', 'beber', 'hidratacion', 'piel', 'cuidado'], Icon: NocheDeLunaAlimentacionHidratacionIcon },
  { keywords: ['presupuesto', 'ahorro', 'gastos', 'monedero'], Icon: NocheDeLunaFinanzasPresupuestoIcon },
  { keywords: ['invertir', 'patrimonio', 'fondos', 'jubilacion'], Icon: NocheDeLunaFinanzasInversionIcon },
  { keywords: ['leer', 'libro', 'curso', 'estudiar', 'teoria'], Icon: NocheDeLunaEstudioLibrosIcon },
  { keywords: ['idioma', 'examen', 'certificacion', 'practica'], Icon: NocheDeLunaEstudioIdiomasIcon },
  { keywords: ['proyecto', 'portafolio', 'oficio', 'entregar'], Icon: NocheDeLunaTrabajoProyectoIcon },
  { keywords: ['liderazgo', 'ascenso', 'rol', 'equipo'], Icon: NocheDeLunaTrabajoLiderazgoIcon },
  { keywords: ['rutina', 'racha', 'diario', 'constancia'], Icon: NocheDeLunaHabitosConstanciaIcon },
  { keywords: ['enfoque', 'orden', 'precision', 'concentracion'], Icon: NocheDeLunaHabitosEnfoqueIcon },
  { keywords: ['viaje', 'expedicion', 'destino', 'mochila'], Icon: NocheDeLunaViajesExpedicionIcon },
  { keywords: ['mapa', 'cultura', 'explorar', 'ruta', 'planificar'], Icon: NocheDeLunaViajesMapaIcon },
  { keywords: ['escribir', 'dibujar', 'disenar', 'novela'], Icon: NocheDeLunaCreatividadEscrituraIcon },
  { keywords: ['musica', 'instrumento', 'artesania', 'crear'], Icon: NocheDeLunaCreatividadMusicaIcon },
  { keywords: ['familia', 'amigos', 'pareja', 'vinculo'], Icon: NocheDeLunaRelacionesVinculoIcon },
  { keywords: ['mentoria', 'ayudar', 'comunidad', 'voluntariado'], Icon: NocheDeLunaRelacionesComunidadIcon },
  { keywords: ['casa', 'hogar', 'orden', 'limpieza'], Icon: NocheDeLunaHogarEspacioIcon },
  { keywords: ['tramites', 'mantenimiento', 'papeleo', 'gestion'], Icon: NocheDeLunaHogarGestionIcon },
  { keywords: ['meditar', 'reflexionar', 'calma', 'diario'], Icon: NocheDeLunaMenteMeditacionIcon },
  { keywords: ['ocio', 'lectura', 'libre', 'desconectar', 'juego'], Icon: NocheDeLunaMenteOcioIcon },
  { keywords: ['evento', 'entrega'], Icon: NocheDeLunaMetaFinitaIcon },
  { keywords: ['recurrente', 'continuo'], Icon: NocheDeLunaMetaRecurrenteIcon },
];

const TAG_RULES: readonly { readonly tagId: string; readonly Icon: IconComponent }[] = [
  { tagId: 'tag-health', Icon: NocheDeLunaSaludFuerzaIcon },
  { tagId: 'tag-personal', Icon: NocheDeLunaHogarEspacioIcon },
  { tagId: 'tag-finance', Icon: NocheDeLunaFinanzasPresupuestoIcon },
  { tagId: 'tag-study', Icon: NocheDeLunaEstudioLibrosIcon },
  { tagId: 'tag-work', Icon: NocheDeLunaTrabajoProyectoIcon },
];

export function resolveNocheDeLunaIcon(goal: Goal): IconComponent {
  const title = normalize(goal.title);
  for (const rule of KEYWORD_RULES) {
    if (rule.keywords.some((keyword) => title.includes(keyword))) return rule.Icon;
  }
  for (const rule of TAG_RULES) {
    if (goal.tagIds.includes(rule.tagId)) return rule.Icon;
  }
  return goal.kind === 'finite' ? NocheDeLunaMetaFinitaIcon : NocheDeLunaMetaRecurrenteIcon;
}

export const brandIcon = NocheDeLunaBrandIcon;
