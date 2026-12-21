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

const IluminatiBrandIconMarkup = `<path d="M12 3.5L21 20H3z"/> <path d="M9.4 11.6c.9-1 1.8-1.5 2.6-1.5s1.7.5 2.6 1.5c-.9 1-1.8 1.5-2.6 1.5s-1.7-.5-2.6-1.5z"/> <circle cx="12" cy="11.6" r=".9"/> <path d="M12 1.5v1.2M7.5 5.4L6.8 4.4M16.5 5.4l.7-1"/>`;
export const IluminatiBrandIcon = createIcon(IluminatiBrandIconMarkup);
const IluminatiSaludFuerzaIconMarkup = `<path d="M11 13h2l.8 8h-3.6z"/> <path d="M12 2.5c2.3 2.7 3.4 4.8 3.4 6.7a3.4 3.4 0 0 1-6.8 0c0-1.9 1.1-4 3.4-6.7z"/> <path d="M12 8.2c.9 1.1 1.3 2 1.3 2.8a1.3 1.3 0 0 1-2.6 0c0-.8.4-1.7 1.3-2.8z"/>`;
export const IluminatiSaludFuerzaIcon = createIcon(IluminatiSaludFuerzaIconMarkup);
const IluminatiSaludDescansoIconMarkup = `<path d="M3 10.5c2.6 3 5.8 4.5 9 4.5s6.4-1.5 9-4.5"/> <path d="M6.6 12.9L5 15.5M10 14.2l-.8 2.9M14 14.2l.8 2.9M17.4 12.9L19 15.5"/>`;
export const IluminatiSaludDescansoIcon = createIcon(IluminatiSaludDescansoIconMarkup);
const IluminatiAlimentacionCocinaIconMarkup = `<path d="M12 21V8"/> <path d="M12 8c-2.2 0-3.8-1.4-3.8-3.6C10.4 4.4 12 5.8 12 8zM12 8c2.2 0 3.8-1.4 3.8-3.6C13.6 4.4 12 5.8 12 8z"/> <path d="M12 13c-2.2 0-3.8-1.4-3.8-3.6 2.2 0 3.8 1.4 3.8 3.6zM12 13c2.2 0 3.8-1.4 3.8-3.6-2.2 0-3.8 1.4-3.8 3.6z"/> <path d="M12 18c-2.2 0-3.8-1.4-3.8-3.6 2.2 0 3.8 1.4 3.8 3.6zM12 18c2.2 0 3.8-1.4 3.8-3.6-2.2 0-3.8 1.4-3.8 3.6z"/>`;
export const IluminatiAlimentacionCocinaIcon = createIcon(IluminatiAlimentacionCocinaIconMarkup);
const IluminatiAlimentacionHidratacionIconMarkup = `<path d="M12 3c3.2 4.4 5.5 7.1 5.5 10a5.5 5.5 0 0 1-11 0c0-2.9 2.3-5.6 5.5-10z"/> <path d="M9.4 13.6a3 3 0 0 0 2.4 2.8"/>`;
export const IluminatiAlimentacionHidratacionIcon = createIcon(IluminatiAlimentacionHidratacionIconMarkup);
const IluminatiFinanzasPresupuestoIconMarkup = `<rect x="2.5" y="6" width="19" height="12" rx="2"/> <rect x="5.2" y="8.6" width="13.6" height="6.8" rx="1"/> <path d="M9.2 12c.8-.9 1.7-1.4 2.8-1.4s2 .5 2.8 1.4c-.8.9-1.7 1.4-2.8 1.4s-2-.5-2.8-1.4z"/> <circle cx="12" cy="12" r=".7"/>`;
export const IluminatiFinanzasPresupuestoIcon = createIcon(IluminatiFinanzasPresupuestoIconMarkup);
const IluminatiFinanzasInversionIconMarkup = `<path d="M4 20h16M7 20v-4h10v4M10 16v-4h4v4"/> <path d="M12 3v7M9.5 5.5L12 3l2.5 2.5"/>`;
export const IluminatiFinanzasInversionIcon = createIcon(IluminatiFinanzasInversionIconMarkup);
const IluminatiEstudioLibrosIconMarkup = `<path d="M3 5c3-1 6-1 9 1 3-2 6-2 9-1v13c-3-1-6-1-9 1-3-2-6-2-9-1z"/> <path d="M12 6v13"/> <path d="M5.6 10.2c.8-.9 1.6-1.3 2.4-1.3s1.6.4 2.4 1.3c-.8.9-1.6 1.3-2.4 1.3s-1.6-.4-2.4-1.3z"/> <circle cx="8" cy="10.2" r=".6"/>`;
export const IluminatiEstudioLibrosIcon = createIcon(IluminatiEstudioLibrosIconMarkup);
const IluminatiEstudioIdiomasIconMarkup = `<rect x="3" y="4" width="18" height="12.5" rx="1.5"/> <path d="M6.5 8h6M6.5 10.6h4M6.5 13.2h3"/> <circle cx="16.5" cy="16.8" r="2.8"/> <path d="M15 19.4L14 22l2.5-1.4L19 22l-1-2.6"/>`;
export const IluminatiEstudioIdiomasIcon = createIcon(IluminatiEstudioIdiomasIconMarkup);
const IluminatiTrabajoProyectoIconMarkup = `<path d="M12 3L5 20M12 3l7 17"/> <circle cx="12" cy="3.2" r="1.3"/> <path d="M5 15v5h14v-5"/> <path d="M8 20v-3h8v3"/>`;
export const IluminatiTrabajoProyectoIcon = createIcon(IluminatiTrabajoProyectoIconMarkup);
const IluminatiTrabajoLiderazgoIconMarkup = `<path d="M12 4L21 20H3z"/> <path d="M9.4 12.6c.9-.9 1.8-1.3 2.6-1.3s1.7.4 2.6 1.3c-.9.9-1.8 1.3-2.6 1.3s-1.7-.4-2.6-1.3z"/> <circle cx="12" cy="12.6" r=".8"/>`;
export const IluminatiTrabajoLiderazgoIcon = createIcon(IluminatiTrabajoLiderazgoIconMarkup);
const IluminatiHabitosConstanciaIconMarkup = `<path d="M6 3h12M6 21h12"/> <path d="M7 3c0 4 2.5 6 5 9-2.5 3-5 5-5 9"/> <path d="M17 3c0 4-2.5 6-5 9 2.5 3 5 5 5 9"/> <path d="M9 18h6"/>`;
export const IluminatiHabitosConstanciaIcon = createIcon(IluminatiHabitosConstanciaIconMarkup);
const IluminatiHabitosEnfoqueIconMarkup = `<circle cx="12" cy="12" r="8.5"/> <circle cx="12" cy="12" r="4.8"/> <circle cx="12" cy="12" r="1.3"/>`;
export const IluminatiHabitosEnfoqueIcon = createIcon(IluminatiHabitosEnfoqueIconMarkup);
const IluminatiViajesExpedicionIconMarkup = `<circle cx="12" cy="12" r="9"/> <path d="M15.5 8.5l-2 5-5 2 2-5z"/> <path d="M12 1.5v1.6M12 20.9v1.6M1.5 12h1.6M20.9 12h1.6"/>`;
export const IluminatiViajesExpedicionIcon = createIcon(IluminatiViajesExpedicionIconMarkup);
const IluminatiViajesMapaIconMarkup = `<path d="M3 5l6-2 6 2 6-2v16l-6 2-6-2-6 2z"/> <path d="M9 3v16M15 5v16"/>`;
export const IluminatiViajesMapaIcon = createIcon(IluminatiViajesMapaIconMarkup);
const IluminatiCreatividadEscrituraIconMarkup = `<path d="M19 4l1.5 1.5L12 14l-3.6 1.2L9.6 11.6z"/> <path d="M14.5 7.5l2 2"/> <circle cx="12.6" cy="11.2" r=".8"/> <path d="M6.5 15.5c1.4 1.7 2.1 3 2.1 4a2.1 2.1 0 0 1-4.2 0c0-1 .7-2.3 2.1-4z"/>`;
export const IluminatiCreatividadEscrituraIcon = createIcon(IluminatiCreatividadEscrituraIconMarkup);
const IluminatiCreatividadMusicaIconMarkup = `<path d="M9 18V5l10-2v13"/> <circle cx="6.5" cy="18" r="2.5"/> <circle cx="16.5" cy="16" r="2.5"/>`;
export const IluminatiCreatividadMusicaIcon = createIcon(IluminatiCreatividadMusicaIconMarkup);
const IluminatiRelacionesVinculoIconMarkup = `<path d="M3 12.5l4.2-4.2a2 2 0 0 1 2.8 0l1.2 1.2 1.2-1.2a2 2 0 0 1 2.8 0L19.4 12.5"/> <path d="M7.5 10.5l3.9 3.9a1.4 1.4 0 0 0 2 0l3.5-3.5"/> <path d="M4.5 14.5l2.2 2.2M8 16l2 2M16 16l2.5-2.5"/>`;
export const IluminatiRelacionesVinculoIcon = createIcon(IluminatiRelacionesVinculoIconMarkup);
const IluminatiRelacionesComunidadIconMarkup = `<circle cx="12" cy="8" r="2.4"/> <path d="M8 19c0-2.4 1.8-4.2 4-4.2s4 1.8 4 4.2"/> <circle cx="5.5" cy="10.5" r="1.8"/> <path d="M2.5 19c0-1.8 1.3-3.2 3-3.2"/> <circle cx="18.5" cy="10.5" r="1.8"/> <path d="M21.5 19c0-1.8-1.3-3.2-3-3.2"/>`;
export const IluminatiRelacionesComunidadIcon = createIcon(IluminatiRelacionesComunidadIconMarkup);
const IluminatiHogarEspacioIconMarkup = `<path d="M3 10L12 4l9 6z"/> <path d="M5.5 10v10M9.5 10v10M14.5 10v10M18.5 10v10"/> <path d="M4 20h16"/>`;
export const IluminatiHogarEspacioIcon = createIcon(IluminatiHogarEspacioIconMarkup);
const IluminatiHogarGestionIconMarkup = `<circle cx="7.5" cy="15.5" r="4"/> <circle cx="7.5" cy="15.5" r="1.2"/> <path d="M10.5 12.5l9-9M17 6l3 3M14 9l2 2"/>`;
export const IluminatiHogarGestionIcon = createIcon(IluminatiHogarGestionIconMarkup);
const IluminatiMenteMeditacionIconMarkup = `<path d="M2.5 12c2.5-3.2 6-5 9.5-5s7 1.8 9.5 5c-2.5 3.2-6 5-9.5 5s-7-1.8-9.5-5z"/> <circle cx="12" cy="12" r="2.3"/> <path d="M12 1.5v2M5 4l1.4 1.6M19 4l-1.4 1.6M2 8.2l2 .7M22 8.2l-2 .7"/>`;
export const IluminatiMenteMeditacionIcon = createIcon(IluminatiMenteMeditacionIconMarkup);
const IluminatiMenteOcioIconMarkup = `<path d="M3 9c3-2.5 6-2.5 9 0 3-2.5 6-2.5 9 0 0 4.5-2.5 8-5 8-2 0-2.8-1.8-4-1.8S10 17 8 17c-2.5 0-5-3.5-5-8z"/> <ellipse cx="7.5" cy="11.5" rx="1.6" ry="1"/> <ellipse cx="16.5" cy="11.5" rx="1.6" ry="1"/>`;
export const IluminatiMenteOcioIcon = createIcon(IluminatiMenteOcioIconMarkup);
const IluminatiMetaFinitaIconMarkup = `<circle cx="12" cy="10" r="6.5"/> <circle cx="12" cy="10" r="4.5" stroke-dasharray="1.5 2.5"/> <path d="M12 6.8l.9 2.2 2.3.1-1.8 1.5.6 2.2-2-1.3-2 1.3.6-2.2-1.8-1.5 2.3-.1z"/> <path d="M9 16l-1 5 4-2 4 2-1-5"/>`;
export const IluminatiMetaFinitaIcon = createIcon(IluminatiMetaFinitaIconMarkup);
const IluminatiMetaRecurrenteIconMarkup = `<path d="M20 12a8 8 0 1 1-2.3-5.6"/> <path d="M20 4v4.2h-4.2"/> <path d="M9.5 12c.8-.8 1.6-1.2 2.5-1.2s1.7.4 2.5 1.2c-.8.8-1.6 1.2-2.5 1.2s-1.7-.4-2.5-1.2z"/> <circle cx="12" cy="12" r=".7"/>`;
export const IluminatiMetaRecurrenteIcon = createIcon(IluminatiMetaRecurrenteIconMarkup);

function normalize(value: string): string {
  return value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
}

const KEYWORD_RULES: readonly { readonly keywords: readonly string[]; readonly Icon: IconComponent }[] = [
  { keywords: ['entrenar', 'deporte', 'fuerza', 'correr', 'gimnasio'], Icon: IluminatiSaludFuerzaIcon },
  { keywords: ['dormir', 'descanso', 'sueno', 'recuperacion'], Icon: IluminatiSaludDescansoIcon },
  { keywords: ['cocinar', 'comer', 'dieta', 'nutricion'], Icon: IluminatiAlimentacionCocinaIcon },
  { keywords: ['agua', 'beber', 'hidratacion', 'piel'], Icon: IluminatiAlimentacionHidratacionIcon },
  { keywords: ['presupuesto', 'ahorro', 'gastos', 'monedero'], Icon: IluminatiFinanzasPresupuestoIcon },
  { keywords: ['invertir', 'patrimonio', 'fondos', 'jubilacion'], Icon: IluminatiFinanzasInversionIcon },
  { keywords: ['leer', 'libro', 'curso', 'estudiar', 'teoria'], Icon: IluminatiEstudioLibrosIcon },
  { keywords: ['idioma', 'examen', 'certificacion', 'practica'], Icon: IluminatiEstudioIdiomasIcon },
  { keywords: ['proyecto', 'portafolio', 'oficio', 'entregar'], Icon: IluminatiTrabajoProyectoIcon },
  { keywords: ['liderazgo', 'ascenso', 'rol', 'equipo'], Icon: IluminatiTrabajoLiderazgoIcon },
  { keywords: ['rutina', 'racha', 'diario', 'constancia'], Icon: IluminatiHabitosConstanciaIcon },
  { keywords: ['enfoque', 'orden', 'precision', 'concentracion'], Icon: IluminatiHabitosEnfoqueIcon },
  { keywords: ['viaje', 'expedicion', 'destino', 'mochila'], Icon: IluminatiViajesExpedicionIcon },
  { keywords: ['mapa', 'cultura', 'explorar', 'ruta'], Icon: IluminatiViajesMapaIcon },
  { keywords: ['escribir', 'dibujar', 'disenar', 'novela'], Icon: IluminatiCreatividadEscrituraIcon },
  { keywords: ['musica', 'instrumento', 'artesania', 'crear'], Icon: IluminatiCreatividadMusicaIcon },
  { keywords: ['familia', 'amigos', 'pareja', 'vinculo'], Icon: IluminatiRelacionesVinculoIcon },
  { keywords: ['mentoria', 'ayudar', 'comunidad', 'voluntariado'], Icon: IluminatiRelacionesComunidadIcon },
  { keywords: ['casa', 'hogar', 'orden', 'limpieza'], Icon: IluminatiHogarEspacioIcon },
  { keywords: ['tramites', 'mantenimiento', 'papeleo', 'gestion'], Icon: IluminatiHogarGestionIcon },
  { keywords: ['meditar', 'reflexionar', 'calma', 'diario'], Icon: IluminatiMenteMeditacionIcon },
  { keywords: ['ocio', 'lectura', 'libre', 'desconectar', 'juego'], Icon: IluminatiMenteOcioIcon },
  { keywords: ['evento', 'entrega'], Icon: IluminatiMetaFinitaIcon },
  { keywords: ['recurrente', 'continuo'], Icon: IluminatiMetaRecurrenteIcon },
];

const TAG_RULES: readonly { readonly tagId: string; readonly Icon: IconComponent }[] = [
  { tagId: 'tag-health', Icon: IluminatiSaludFuerzaIcon },
  { tagId: 'tag-personal', Icon: IluminatiHogarEspacioIcon },
  { tagId: 'tag-finance', Icon: IluminatiFinanzasPresupuestoIcon },
  { tagId: 'tag-study', Icon: IluminatiEstudioLibrosIcon },
  { tagId: 'tag-work', Icon: IluminatiTrabajoProyectoIcon },
];

export function resolveIluminatiIcon(goal: Goal): IconComponent {
  const title = normalize(goal.title);
  for (const rule of KEYWORD_RULES) {
    if (rule.keywords.some((keyword) => title.includes(keyword))) return rule.Icon;
  }
  for (const rule of TAG_RULES) {
    if (goal.tagIds.includes(rule.tagId)) return rule.Icon;
  }
  return goal.kind === 'finite' ? IluminatiMetaFinitaIcon : IluminatiMetaRecurrenteIcon;
}

export const brandIcon = IluminatiBrandIcon;