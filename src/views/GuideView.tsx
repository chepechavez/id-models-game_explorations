import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ModelGuideItem, ModelId } from '../types';

interface GuideViewProps {
  models: ModelGuideItem[];
  highlightedOptions?: ModelId[];
  compact?: boolean;
  inModal?: boolean;
}

type GuideDisplayMode = 'cards' | 'matrix';

const NOTEBOOK_URL = 'https://notebook.google.com/notebook/e7877e8f-0636-4582-ad53-53fd68587b5e';

const MATRIX_CRITERIA = [
  { key: 'essence', label: 'Esencia' },
  { key: 'metaphor', label: 'Metáfora' },
  { key: 'phases', label: 'Fases / Componentes' },
  { key: 'mindset', label: 'Mentalidad del ID' },
  { key: 'useWhen', label: 'Úsalo cuando (Indicaciones)' },
  { key: 'avoidWhen', label: 'Evítalo cuando (Contraindicaciones)' },
  { key: 'contextFit', label: 'Pertinencia de contexto' },
  { key: 'outputArtifact', label: 'Artefacto de salida' },
] as const;

/**
 * Síntesis rigurosa contrastada con las fuentes primarias (Moore, van Merriënboer & Kirschner,
 * Branch, Dick & Carey, Merrill, Wiggins & McTighe) para agilizar la lectura clínica durante la partida.
 */
const SYNTHESIZED_MATRIX: Record<
  ModelId,
  {
    essence: string;
    metaphor: string;
    phases: string[];
    mindset: string;
    useWhen: string[];
    avoidWhen: string[];
    contextFit: string;
    outputArtifact: string;
  }
> = {
  'action-mapping': {
    essence: 'Mover un indicador de negocio diseñando solo práctica de decisiones en el puesto y ayudas de trabajo (job aids). Frena cursos teóricos innecesarios (Moore, 2017).',
    metaphor: 'Simulador de decisiones y escudo visual contra los vertederos de información.',
    phases: [
      '1. Meta de negocio medible',
      '2. Acciones y obstáculos (job aids)',
      '3. Práctica de decisiones realistas',
      '4. Información mínima indispensable',
    ],
    mindset: 'Consultor de rendimiento: ¿Se resuelve con formación o con un proceso/job aid?',
    useWhen: [
      'Métrica operativa o de negocio que debe cambiar en semanas.',
      'Decisiones observables en el puesto con tiempo limitado.',
      'El cliente pide un curso teórico pero se requiere práctica.',
    ],
    avoidWhen: [
      'Asignaturas académicas teóricas o de reflexión humanística.',
      'Formación de meses sin métricas operativas directas.',
    ],
    contextFit: 'Corporativo: Muy alto | Académico: Bajo',
    outputArtifact: 'Action Map + Prototipo de Escenario + Project Outline (4 págs.)',
  },
  sam: {
    essence: 'Proceso ágil iterativo (SAM1/SAM2) que sustituye análisis extensos y storyboards ambiguos por prototipos desechables desde el Savvy Start hacia experiencias CCAF (Allen & Sites, 2012).',
    metaphor: 'Bocetar con piezas móviles: tres aproximaciones rápidas descartables preguntando «¿por qué NO deberíamos hacerlo así?» hasta la versión Gold.',
    phases: [
      'SAM1 (equipo acotado): Bucle Evaluate ⇄ Design ⇄ Develop (≥ 3 ciclos)',
      'SAM2 Preparación: Antecedentes rápidos + Savvy Start (1–3 días, 3 prototipos)',
      'SAM2 Diseño Iterativo: Project Plan + amplitud antes que profundidad (≤ 3 ciclos)',
      'SAM2 Desarrollo: Design Proof (en LMS/herramienta final) + CCAF + Alpha → Beta → Gold',
    ],
    mindset: 'Prototipador ágil: adivina rápido, evalúa temprano con usuarios reales y desecha ideas sin apego.',
    useWhen: [
      'Guiones ambiguos, aprobaciones trabadas o expertos en desacuerdo.',
      'Reunir a decisores, expertos y aprendices en un Savvy Start inicial.',
      'Probar viabilidad técnica (Design Proof) y escalar entregas Alpha/Beta/Gold.',
    ],
    avoidWhen: [
      'Licitación con alcance cerrado e inmutable o 5 entregables contractuales rígidos.',
      'Certificación psicométrica de prerrequisitos (Entry Skills Line).',
    ],
    contextFit: 'Corporativo: Muy alto | Académico (módulos interactivos): Medio-alto',
    outputArtifact: 'Prototipos Savvy Start + Design Proof + Rejillas CCAF + Alpha / Beta / Gold',
  },
  '4c-id': {
    essence: 'Integrar habilidades complejas en tareas completas del mundo real (de simples a complejas) con andamiaje decreciente y control de carga cognitiva (van Merriënboer, 2024).',
    metaphor: 'Aprender a conducir o volar: enfrentas la tarea real completa desde el día uno.',
    phases: [
      '1. Tareas de aprendizaje auténticas',
      '2. Información de apoyo (previa a la tarea)',
      '3. Información procedimental (JIT, paso a paso)',
      '4. Práctica intensiva de partes críticas',
    ],
    mindset: 'Arquitecto cognitivo: erradica la fragmentación y combate la sobrecarga mental.',
    useWhen: [
      'Competencias profesionales complejas de larga duración (≥ 100 horas).',
      'Coordinación de juicio y destreza bajo incertidumbre y presión.',
      'Medicina, aviación, ciberseguridad o ingeniería de sistemas.',
    ],
    avoidWhen: [
      'Programas breves (< 100 horas) o talleres de pocos días.',
      'Procedimientos lineales simples sin juicio abierto.',
    ],
    contextFit: 'Académico (superior/técnico): Muy alto | Corporativo (complejo): Muy alto',
    outputArtifact: 'Blueprint 4C-ID (Matriz de clases de tareas, SAPs, JIT y práctica de partes)',
  },
  addie: {
    essence: 'Marco contenedor de gobernanza y ciclo de vida iterativo (Análisis, Diseño, Desarrollo, Implementación, Evaluación) para coordinar proyectos y proveedores (Branch, 2009).',
    metaphor: 'Mapa de navegación y gobernanza de una obra de ingeniería.',
    phases: [
      'Análisis (necesidades y contexto)',
      'Diseño (objetivos y estrategias)',
      'Desarrollo (producción de medios)',
      'Implementación (puesta en marcha)',
      'Evaluación (formativa continua y sumativa)',
    ],
    mindset: 'Director de orquesta/gestor: asegura hitos, calidad y coordinación multiproveedor.',
    useWhen: [
      'Gestión institucional, licitaciones y compras públicas.',
      'Equipos multidisciplinarios grandes con múltiples proveedores.',
      'Marco paraguas para gobernar el ciclo de vida del proyecto.',
    ],
    avoidWhen: [
      'Como motor pedagógico: por sí solo no prescribe cómo diseñar la práctica ni la carga cognitiva.',
    ],
    contextFit: 'Institucional / Gobernanza: Muy alto (Marco de gestión transversal)',
    outputArtifact: 'Plan de Proyecto ID + Matriz de Diseño Instruccional + Informe de Evaluación',
  },
  'dick-carey': {
    essence: 'Diseño sistemático basado en análisis jerárquico estricto de prerrequisitos, condiciones de aprendizaje y pruebas con referencia a criterio (Dick, Carey & Carey, 2015).',
    metaphor: 'Ingeniería de sistemas: diagrama de flujo riguroso donde cada engranaje depende del anterior.',
    phases: [
      '1. Meta instruccional y análisis de tareas',
      '2. Identificación de prerrequisitos y conductas de entrada',
      '3. Objetivos de ejecución y criterios de evaluación',
      '4. Instrumentos de evaluación referidos a criterio',
      '5. Desarrollo de estrategia, materiales y evaluación formativa',
    ],
    mindset: 'Ingeniero instruccional: precisión conductual y alineación estricta de objetivos y pruebas.',
    useWhen: [
      'Tareas algorítmicas con jerarquía estricta de prerrequisitos.',
      'Certificación de dominio técnico/normativo crítico.',
      'Estabilidad curricular y procesos repetibles a largo plazo.',
    ],
    avoidWhen: [
      'Entornos ágiles con plazos cortos que impiden el análisis jerárquico.',
      'Problemas abiertos sin una solución unívoca ni algorítmica.',
    ],
    contextFit: 'Técnico / Militar / Industrial: Muy alto | Académico: Alto',
    outputArtifact: 'Diagrama de Análisis Jerárquico + Tabla de Especificaciones y Pruebas',
  },
  'pebble-in-the-pond': {
    essence: 'Secuencia de problemas auténticos escalonados (de lo simple a lo complejo) anclados en los 5 Primeros Principios de Merrill (Merrill, 2013).',
    metaphor: 'Piedra en el estanque: el problema real es el centro del que emanan ondas de instrucción.',
    phases: [
      '1. Problema entero representativo (Pebble)',
      '2. Progresión escalonada de problemas (Pebbles)',
      '3. Análisis de componentes requeridos para cada problema',
      '4. Estrategia didáctica (Activación, Demostración, Aplicación, Integración)',
      '5. Interfaz de aprendizaje y recursos',
    ],
    mindset: 'Entrenador centrado en problemas: enseña resolviendo casos reales, no con teoría abstracta.',
    useWhen: [
      'Cursos completos centrados en problemas de 4 a 20 horas.',
      'Desmontar cursos abstractos dictados "tema por tema".',
      'Progresión escalonada de casos reales con retroalimentación.',
    ],
    avoidWhen: [
      'Problemas no instruccionales (requieren job aids o cambio de procesos).',
      'Programas de años con jerarquías cognitivas masivas (usar 4C-ID).',
    ],
    contextFit: 'Educación superior y corporativa: Muy alto (cursos completos)',
    outputArtifact: 'Matriz de Problemas Escalonados + Tablero de Componentes de Instrucción',
  },
  'backward-design': {
    essence: 'Diseño curricular inverso centrado en comprensión profunda y grandes ideas (1. Resultados deseados → 2. Evidencias de evaluación → 3. Plan WHERETO) (Wiggins & McTighe, 2012).',
    metaphor: 'Itinerario de viaje o juicio legal: fijas el destino y las pruebas antes de armar las maletas.',
    phases: [
      'Etapa 1: Identificar los resultados deseados (grandes ideas y preguntas esenciales)',
      'Etapa 2: Determinar las evidencias aceptables (tareas auténticas de transferencia)',
      'Etapa 3: Planificar las experiencias de aprendizaje y enseñanza (WHERETO)',
    ],
    mindset: 'Curador curricular: diseña con el fin en mente para transferir comprensión duradera.',
    useWhen: [
      'Currículos escolares o universitarios por semestres o asignaturas.',
      'Grandes ideas y preguntas esenciales de reflexión conceptual.',
      'Combatir la cobertura superficial de contenidos sin transferencia.',
    ],
    avoidWhen: [
      'Ajustes tácticos de conducta laboral en semanas.',
      'Tareas rutinarias basadas en métricas financieras inmediatas.',
    ],
    contextFit: 'Escolar / Universitario: Muy alto | Corporativo táctico: Bajo',
    outputArtifact: 'Plantilla UbD de 3 Etapas (Resultados, Evidencias, Plan WHERETO)',
  },
};

export const GuideView: React.FC<GuideViewProps> = ({
  models,
  highlightedOptions,
  compact = false,
  inModal = false,
}) => {
  const [displayMode, setDisplayMode] = useState<GuideDisplayMode>('cards');
  const [useSynthesizedMatrix, setUseSynthesizedMatrix] = useState<boolean>(true);
  const [filterOnlyRoundOptions, setFilterOnlyRoundOptions] = useState<boolean>(false);
  const [selectedModelIds, setSelectedModelIds] = useState<ModelId[]>([]);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [stickyTop, setStickyTop] = useState<number>(inModal ? 54 : 64);
  const [showFloatingHeader, setShowFloatingHeader] = useState<boolean>(false);
  const [colWidths, setColWidths] = useState<number[]>([]);
  const [tableTotalWidth, setTableTotalWidth] = useState<number>(0);
  const [scrollInfo, setScrollInfo] = useState<{
    hasOverflow: boolean;
    canLeft: boolean;
    canRight: boolean;
  }>({ hasOverflow: false, canLeft: false, canRight: false });

  const tableContainerRef = useRef<HTMLDivElement>(null);
  const tableRef = useRef<HTMLTableElement>(null);
  const theadRef = useRef<HTMLTableSectionElement>(null);
  const floatingHeaderRef = useRef<HTMLDivElement>(null);

  const scrollTable = (direction: 'left' | 'right') => {
    if (tableContainerRef.current) {
      const offset = direction === 'left' ? -320 : 320;
      tableContainerRef.current.scrollBy({ left: offset, behavior: 'smooth' });
    }
  };

  const toggleModelFilter = (id: ModelId) => {
    setFilterOnlyRoundOptions(false);
    setSelectedModelIds((prev) => {
      if (prev.includes(id)) {
        return prev.filter((item) => item !== id);
      }
      const next = [...prev, id];
      return next.length >= models.length ? [] : next;
    });
  };

  const resetAllFilters = () => {
    setSelectedModelIds([]);
    setFilterOnlyRoundOptions(false);
    setSearchQuery('');
  };

  const filteredModels = models.filter((m) => {
    if (filterOnlyRoundOptions && highlightedOptions && highlightedOptions.length > 0) {
      if (!highlightedOptions.includes(m.id)) return false;
    }
    if (selectedModelIds.length > 0 && !selectedModelIds.includes(m.id)) {
      return false;
    }
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const blob = [
        m.name,
        m.author,
        m.essence,
        m.metaphor,
        m.mindset,
        ...m.phases,
        ...m.useWhen,
        ...m.avoidWhen,
        m.contextFit.academic,
        m.contextFit.corporate,
        m.contextFit.bestFor,
        m.outputArtifact.name,
        m.outputArtifact.description,
      ]
        .join(' ')
        .toLowerCase();
      if (!blob.includes(q)) return false;
    }
    return true;
  });

  const syncHorizontalState = useCallback(() => {
    const wrapEl = tableContainerRef.current;
    if (!wrapEl) return;
    if (floatingHeaderRef.current) {
      floatingHeaderRef.current.scrollLeft = wrapEl.scrollLeft;
    }
    setScrollInfo({
      hasOverflow: wrapEl.scrollWidth > wrapEl.clientWidth + 2,
      canLeft: wrapEl.scrollLeft > 2,
      canRight: wrapEl.scrollLeft + wrapEl.clientWidth < wrapEl.scrollWidth - 2,
    });
  }, []);

  useEffect(() => {
    if (displayMode !== 'matrix' || filteredModels.length === 0) {
      setShowFloatingHeader(false);
      return;
    }

    const wrapEl = tableContainerRef.current;
    const tblEl = tableRef.current;
    const theadEl = theadRef.current;
    if (!wrapEl || !tblEl || !theadEl) return;

    const modalCard = wrapEl.closest('.vademecum-modal-card') as HTMLElement | null;

    const getStickyOffset = () => {
      const headerEl = modalCard
        ? modalCard.querySelector('.vademecum-modal-header')
        : document.querySelector('.topbar');
      return headerEl
        ? Math.round(headerEl.getBoundingClientRect().height)
        : inModal
        ? 54
        : 64;
    };

    const measureLayout = () => {
      const offsetTop = getStickyOffset();
      setStickyTop(offsetTop);

      const ths = Array.from(theadEl.querySelectorAll('th'));
      setColWidths(ths.map((th) => th.getBoundingClientRect().width));
      setTableTotalWidth(tblEl.getBoundingClientRect().width);
      syncHorizontalState();
    };

    const updateFloatingVisibility = () => {
      const offsetTop = getStickyOffset();
      const thresholdTop = modalCard
        ? modalCard.getBoundingClientRect().top + offsetTop
        : offsetTop;
      const theadRect = theadEl.getBoundingClientRect();
      const wrapRect = wrapEl.getBoundingClientRect();
      const shouldShow =
        theadRect.top < thresholdTop - 4 && wrapRect.bottom > thresholdTop + 80;
      setShowFloatingHeader(shouldShow);
      if (floatingHeaderRef.current) {
        floatingHeaderRef.current.scrollLeft = wrapEl.scrollLeft;
      }
    };

    measureLayout();
    updateFloatingVisibility();

    const scrollTarget: EventTarget = modalCard ?? window;
    const onScroll = () => updateFloatingVisibility();
    const onResize = () => {
      measureLayout();
      updateFloatingVisibility();
    };

    scrollTarget.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onResize);

    let observer: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined') {
      observer = new ResizeObserver(() => {
        measureLayout();
        updateFloatingVisibility();
      });
      observer.observe(wrapEl);
      observer.observe(tblEl);
    }

    return () => {
      scrollTarget.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onResize);
      observer?.disconnect();
    };
  }, [displayMode, filteredModels.length, useSynthesizedMatrix, inModal, syncHorizontalState]);

  const hasActiveFilters =
    selectedModelIds.length > 0 || filterOnlyRoundOptions || searchQuery.trim().length > 0;

  return (
    <section id="vademecum-guide" style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      {/* Encabezado y controles del Vademécum */}
      <div
        className="surface-card"
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: '1rem',
          borderLeft: '4px solid var(--accent-gold)',
        }}
      >
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-start',
            flexWrap: 'wrap',
            gap: '1rem',
          }}
        >
          <div>
            <span className="kicker">Vademécum de arquitectura instruccional</span>
            <h2 style={{ fontSize: compact ? '1.25rem' : '1.5rem', marginTop: '0.2rem' }}>
              Matriz comparativa de los {models.length} modelos
            </h2>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginTop: '0.25rem' }}>
              No memorices fases: contrasta las <strong>indicaciones</strong>,{' '}
              <strong>contraindicaciones</strong> y el <strong>artefacto de salida</strong> frente a las
              restricciones reales de cada cliente.
            </p>
          </div>

          <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', alignItems: 'center' }}>
            <div className="tab-strip" style={{ minWidth: '260px' }}>
              <button
                type="button"
                id="guide-mode-cards-btn"
                className={`tab-btn ${displayMode === 'cards' ? 'is-active' : ''}`}
                onClick={() => setDisplayMode('cards')}
              >
                Fichas por modelo
              </button>
              <button
                type="button"
                id="guide-mode-matrix-btn"
                className={`tab-btn ${displayMode === 'matrix' ? 'is-active' : ''}`}
                onClick={() => setDisplayMode('matrix')}
              >
                Tabla comparativa
              </button>
            </div>

            <a
              href={NOTEBOOK_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-sm btn-sky"
              title="Abrir cuaderno de investigación en NotebookLM"
              style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}
            >
              <span>📓</span> Cuaderno NotebookLM
            </a>
          </div>
        </div>

        {/* Nota epistemológica: Contenedor vs. Proceso ágil vs. Motor */}
        <div
          style={{
            background: 'rgba(14, 165, 233, 0.09)',
            border: '1px solid rgba(14, 165, 233, 0.3)',
            borderRadius: 'var(--radius-sm)',
            padding: '0.75rem 1rem',
            fontSize: '0.85rem',
            color: 'var(--text-secondary)',
          }}
        >
          <strong style={{ color: '#7dd3fc' }}>
            Distinción epistemológica — Contenedor de gestión, proceso ágil y motor pedagógico (Branch, 2009; Allen &amp; Sites, 2012):
          </strong>{' '}
          <strong>ADDIE</strong> es un paradigma iterativo de ciclo de vida y gobernanza de proyectos (no es
          sinónimo de cascada rígida), pero por sí solo no prescribe cómo gestionar la carga cognitiva ni cómo
          estructurar problemas auténticos. <strong>SAM</strong> es un proceso ágil de aproximaciones sucesivas
          que acopla nativamente sus prototipos rápidos al marco interactivo <strong>CCAF</strong> (Contexto,
          Desafío, Actividad, Retroalimentación; Allen &amp; Sites, 2012, pp. 24–28, 37). Los otros 5 modelos (
          <strong>Action Mapping</strong>, <strong>4C-ID</strong>, <strong>Dick &amp; Carey</strong>,{' '}
          <strong>Pebble in the Pond</strong> y <strong>Backward Design</strong>) son motores de arquitectura
          didáctica.
        </div>

        {/* Barra de filtros rápidos (multiselección para comparar lado a lado) */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.55rem' }}>
          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              gap: '0.5rem',
              alignItems: 'center',
              justifyContent: 'space-between',
            }}
          >
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem' }}>
              <button
                type="button"
                id="guide-filter-all-btn"
                className={`btn btn-sm ${
                  selectedModelIds.length === 0 && !filterOnlyRoundOptions ? 'btn-primary' : ''
                }`}
                onClick={() => {
                  setSelectedModelIds([]);
                  setFilterOnlyRoundOptions(false);
                }}
              >
                Todos ({models.length})
              </button>
              {models.map((m) => {
                const isSelected = selectedModelIds.includes(m.id);
                const isHighlighted = highlightedOptions?.includes(m.id);
                return (
                  <button
                    key={m.id}
                    type="button"
                    id={`guide-filter-model-${m.id}`}
                    aria-pressed={isSelected}
                    className={`btn btn-sm guide-filter-pill ${isSelected ? 'is-active' : ''}`}
                    style={{
                      borderColor: m.color,
                      background: isSelected ? m.accentBg : undefined,
                      color: isSelected ? 'var(--text-primary)' : undefined,
                      boxShadow: isSelected ? `0 0 0 1px ${m.color}` : undefined,
                    }}
                    onClick={() => toggleModelFilter(m.id)}
                  >
                    <span
                      style={{
                        width: '8px',
                        height: '8px',
                        borderRadius: '50%',
                        background: m.color,
                        display: 'inline-block',
                      }}
                    />
                    {isSelected && <span aria-hidden="true">✓</span>}
                    {m.shortName}
                    {isHighlighted && (
                      <span
                        style={{
                          fontSize: '0.68rem',
                          padding: '0.05rem 0.35rem',
                          borderRadius: '3px',
                          background: 'rgba(255,255,255,0.14)',
                        }}
                      >
                        En ronda
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', flexWrap: 'wrap' }}>
              {highlightedOptions && highlightedOptions.length > 0 && (
                <button
                  type="button"
                  id="filter-round-options-btn"
                  className={`btn btn-sm ${filterOnlyRoundOptions ? 'btn-emerald' : ''}`}
                  onClick={() => {
                    const next = !filterOnlyRoundOptions;
                    setFilterOnlyRoundOptions(next);
                    if (next) setSelectedModelIds([]);
                  }}
                >
                  {filterOnlyRoundOptions
                    ? `Viendo solo los ${highlightedOptions.length} de esta ronda`
                    : `Filtrar los ${highlightedOptions.length} de esta ronda`}
                </button>
              )}
              <input
                type="search"
                id="guide-search-input"
                className="text-input"
                placeholder="Buscar criterio, artefacto o síntoma..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                style={{ width: '220px', padding: '0.42rem 0.75rem', fontSize: '0.84rem' }}
              />
            </div>
          </div>

          <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
            {selectedModelIds.length > 0
              ? `Comparando ${selectedModelIds.length} de ${models.length} modelos seleccionados. Haz clic de nuevo para quitar o pulsa «Todos» para restablecer.`
              : displayMode === 'matrix'
              ? 'Tip: selecciona 2 o 3 modelos arriba para compararlos lado a lado sin desplazamiento horizontal.'
              : 'Tip: puedes seleccionar varios modelos a la vez para comparar sus fichas o abrir la tabla comparativa.'}
          </div>
        </div>
      </div>

      {/* Vista 1: Fichas tácticas por modelo con detalles colapsables */}
      {displayMode === 'cards' && (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: compact
              ? '1fr'
              : 'repeat(auto-fill, minmax(min(100%, 540px), 1fr))',
            gap: '1.15rem',
          }}
        >
          {filteredModels.map((m) => {
            const isRoundOption = highlightedOptions?.includes(m.id);
            return (
              <article
                key={m.id}
                id={`guide-card-${m.id}`}
                className="surface-card"
                style={{
                  borderTop: `3px solid ${m.color}`,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '0.95rem',
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'flex-start',
                    gap: '0.75rem',
                  }}
                >
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                      <span
                        className="badge"
                        style={{
                          borderColor: m.color,
                          color: m.color,
                          background: m.accentBg,
                        }}
                      >
                        {m.roleLayer === 'contenedor-gestion'
                          ? 'Marco de gestión / ciclo de vida'
                          : m.roleLayer === 'proceso-agil'
                          ? 'Proceso ágil / prototipado iterativo (CCAF)'
                          : 'Motor de arquitectura pedagógica'}
                      </span>
                      {isRoundOption && (
                        <span className="badge badge-gold">Opción en esta ronda</span>
                      )}
                    </div>
                    <h3 style={{ fontSize: '1.25rem', marginTop: '0.4rem' }}>{m.name}</h3>
                    <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                      {m.author} ({m.year})
                    </p>
                  </div>
                </div>

                {/* Esencia y metáfora */}
                <div
                  style={{
                    background: 'var(--bg-elevated)',
                    padding: '0.85rem 1rem',
                    borderRadius: 'var(--radius-sm)',
                    borderLeft: `3px solid ${m.color}`,
                  }}
                >
                  <div style={{ fontSize: '0.92rem', fontWeight: 600, color: 'var(--text-primary)' }}>
                    {m.essence}
                  </div>
                  <div
                    style={{
                      fontSize: '0.84rem',
                      color: 'var(--text-secondary)',
                      marginTop: '0.35rem',
                    }}
                  >
                    <strong>Metáfora:</strong> {m.metaphor}
                  </div>
                </div>

                {/* Mentalidad y artefacto de salida */}
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: '1fr 1fr',
                    gap: '0.75rem',
                  }}
                >
                  <div
                    style={{
                      padding: '0.75rem',
                      background: 'rgba(255,255,255,0.02)',
                      border: '1px solid var(--border-subtle)',
                      borderRadius: 'var(--radius-sm)',
                      fontSize: '0.84rem',
                    }}
                  >
                    <span className="brief-section-label">Mentalidad del diseñador</span>
                    {m.mindset}
                  </div>
                  <div
                    style={{
                      padding: '0.75rem',
                      background: 'rgba(255,255,255,0.02)',
                      border: '1px solid var(--border-subtle)',
                      borderRadius: 'var(--radius-sm)',
                      fontSize: '0.84rem',
                    }}
                  >
                    <span className="brief-section-label">Artefacto de salida</span>
                    <strong style={{ color: m.color }}>{m.outputArtifact.name}:</strong>{' '}
                    {m.outputArtifact.description}
                  </div>
                </div>

                {/* Indicaciones vs. Contraindicaciones */}
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: '1fr 1fr',
                    gap: '0.75rem',
                  }}
                >
                  <div
                    style={{
                      padding: '0.75rem',
                      background: 'rgba(16, 185, 129, 0.06)',
                      border: '1px solid rgba(16, 185, 129, 0.25)',
                      borderRadius: 'var(--radius-sm)',
                      fontSize: '0.83rem',
                    }}
                  >
                    <span className="brief-section-label" style={{ color: '#6ee7b7' }}>
                      ✓ Úsalo cuando (indicaciones)
                    </span>
                    <ul style={{ margin: 0, paddingLeft: '1rem', display: 'flex', flexDirection: 'column', gap: '0.3rem' }}>
                      {m.useWhen.map((u, idx) => (
                        <li key={idx}>{u}</li>
                      ))}
                    </ul>
                  </div>

                  <div
                    style={{
                      padding: '0.75rem',
                      background: 'rgba(244, 63, 94, 0.06)',
                      border: '1px solid rgba(244, 63, 94, 0.25)',
                      borderRadius: 'var(--radius-sm)',
                      fontSize: '0.83rem',
                    }}
                  >
                    <span className="brief-section-label" style={{ color: '#fda4af' }}>
                      ✕ Evítalo cuando (contraindicaciones)
                    </span>
                    <ul style={{ margin: 0, paddingLeft: '1rem', display: 'flex', flexDirection: 'column', gap: '0.3rem' }}>
                      {m.avoidWhen.map((w, idx) => (
                        <li key={idx}>{w}</li>
                      ))}
                    </ul>
                  </div>
                </div>

                {/* Información adicional para profundizar (colapsable) */}
                <details
                  className="guide-additional-details"
                  style={{
                    background: 'rgba(0, 0, 0, 0.2)',
                    border: '1px solid var(--border-subtle)',
                    borderRadius: 'var(--radius-sm)',
                    padding: '0.65rem 0.85rem',
                    fontSize: '0.83rem',
                  }}
                >
                  <summary
                    style={{
                      cursor: 'pointer',
                      fontWeight: 600,
                      color: 'var(--accent-gold)',
                      userSelect: 'none',
                    }}
                  >
                    📖 Información adicional para profundizar (fases, contextos y fuentes primarias)
                  </summary>

                  <div style={{ marginTop: '0.85rem', display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                    {/* Fases / Componentes */}
                    <div>
                      <span className="brief-section-label">Fases / Componentes del modelo</span>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem' }}>
                        {m.phases.map((p, idx) => (
                          <span key={idx} className="badge" style={{ fontWeight: 500, fontSize: '0.78rem' }}>
                            {p}
                          </span>
                        ))}
                      </div>
                    </div>

                    {/* Recomendación por sector */}
                    <div
                      style={{
                        paddingTop: '0.6rem',
                        borderTop: '1px solid var(--border-subtle)',
                      }}
                    >
                      <span className="brief-section-label">Recomendación por sector</span>
                      <div className="guide-sector-list">
                        <div>
                          <strong>Académico:</strong> {m.contextFit.academic}
                        </div>
                        <div>
                          <strong>Corporativo:</strong> {m.contextFit.corporate}
                        </div>
                        <div>
                          <strong>Ideal para:</strong> {m.contextFit.bestFor}
                        </div>
                      </div>
                    </div>

                    {/* Notas de autor */}
                    <div
                      style={{
                        paddingTop: '0.6rem',
                        borderTop: '1px solid var(--border-subtle)',
                      }}
                    >
                      <span className="brief-section-label">Notas de autor</span>
                      <div className="author-citation-box">
                        {m.sources[0] && (
                          <div style={{ fontWeight: 600, color: 'var(--text-primary)', marginBottom: '0.3rem' }}>
                            {m.sources[0].citation}{' '}
                            <span style={{ fontWeight: 400, color: 'var(--text-secondary)' }}>
                              — {m.sources[0].work}
                            </span>
                          </div>
                        )}
                        <div>{m.authorNote}</div>
                        {m.sources[0]?.verbatimQuote && (
                          <blockquote className="guide-quote-block">
                            «{m.sources[0].verbatimQuote}»
                          </blockquote>
                        )}
                      </div>
                    </div>
                  </div>
                </details>
              </article>
            );
          })}
        </div>
      )}

      {filteredModels.length === 0 && (
        <div
          className="surface-card"
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '0.75rem',
          }}
        >
          <div>
            <strong>No hay modelos que coincidan con la búsqueda o filtros activos.</strong>
            <div style={{ fontSize: '0.84rem', color: 'var(--text-muted)', marginTop: '0.2rem' }}>
              Restablece los filtros para volver a ver los {models.length} modelos del Vademécum.
            </div>
          </div>
          {hasActiveFilters && (
            <button type="button" className="btn btn-sm btn-primary" onClick={resetAllFilters}>
              Limpiar filtros
            </button>
          )}
        </div>
      )}

      {/* Vista 2: Matriz comparativa sin doble scroll vertical y con cabecera flotante sincronizada */}
      {displayMode === 'matrix' && filteredModels.length > 0 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
          {/* Barra de navegación lateral y modo de lectura */}
          <div
            className="surface-card"
            style={{
              padding: '0.6rem 1rem',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: '0.75rem',
            }}
          >
            {scrollInfo.hasOverflow ? (
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                <span style={{ fontSize: '0.84rem', color: 'var(--text-muted)' }}>
                  Navegación horizontal:
                </span>
                <button
                  type="button"
                  className="btn btn-sm"
                  disabled={!scrollInfo.canLeft}
                  onClick={() => scrollTable('left')}
                  title="Desplazar columnas hacia la izquierda"
                >
                  ◀ Desplazar izquierda
                </button>
                <button
                  type="button"
                  className="btn btn-sm"
                  disabled={!scrollInfo.canRight}
                  onClick={() => scrollTable('right')}
                  title="Desplazar columnas hacia la derecha"
                >
                  Desplazar derecha ▶
                </button>
              </div>
            ) : (
              <div style={{ fontSize: '0.82rem', color: '#6ee7b7' }}>
                ✓ Todas las columnas visibles sin desplazamiento horizontal
              </div>
            )}

            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <span style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>Modo de lectura:</span>
              <button
                type="button"
                className={`btn btn-sm ${useSynthesizedMatrix ? 'btn-emerald' : ''}`}
                onClick={() => setUseSynthesizedMatrix(true)}
              >
                ✓ Sintetizada (rápida)
              </button>
              <button
                type="button"
                className={`btn btn-sm ${!useSynthesizedMatrix ? 'btn-primary' : ''}`}
                onClick={() => setUseSynthesizedMatrix(false)}
              >
                Completa
              </button>
            </div>
          </div>

          {/* Envoltorio con cabecera flotante sincronizada + tabla sin scroll vertical propio */}
          <div className="matrix-shell">
            {colWidths.length === filteredModels.length + 1 && (
              <div className="matrix-sticky-anchor" style={{ top: `${stickyTop}px` }}>
                <div
                  ref={floatingHeaderRef}
                  aria-hidden="true"
                  className={`matrix-floating-header ${showFloatingHeader ? 'is-visible' : ''}`}
                >
                  <table
                    className="matrix-table"
                    style={{
                      width: tableTotalWidth ? `${tableTotalWidth}px` : '100%',
                      tableLayout: 'fixed',
                    }}
                  >
                    <thead>
                      <tr>
                        <th
                          className="sticky-corner-th"
                          style={{
                            width: `${colWidths[0]}px`,
                            minWidth: `${colWidths[0]}px`,
                            maxWidth: `${colWidths[0]}px`,
                          }}
                        >
                          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.35rem' }}>
                            <span>Criterio</span>
                            {scrollInfo.hasOverflow && (
                              <span style={{ display: 'inline-flex', gap: '0.2rem' }}>
                                <button
                                  type="button"
                                  tabIndex={-1}
                                  className="btn btn-sm"
                                  disabled={!scrollInfo.canLeft}
                                  onClick={() => scrollTable('left')}
                                  style={{ padding: '0.12rem 0.35rem', fontSize: '0.7rem' }}
                                  title="Desplazar izquierda"
                                >
                                  ◀
                                </button>
                                <button
                                  type="button"
                                  tabIndex={-1}
                                  className="btn btn-sm"
                                  disabled={!scrollInfo.canRight}
                                  onClick={() => scrollTable('right')}
                                  style={{ padding: '0.12rem 0.35rem', fontSize: '0.7rem' }}
                                  title="Desplazar derecha"
                                >
                                  ▶
                                </button>
                              </span>
                            )}
                          </div>
                        </th>
                        {filteredModels.map((m, idx) => {
                          const w = colWidths[idx + 1];
                          return (
                            <th
                              key={m.id}
                              style={{
                                borderTop: `3px solid ${m.color}`,
                                width: `${w}px`,
                                minWidth: `${w}px`,
                                maxWidth: `${w}px`,
                              }}
                            >
                              <div style={{ fontSize: '0.95rem' }}>{m.shortName}</div>
                              <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)', fontWeight: 500 }}>
                                {m.author}
                              </div>
                            </th>
                          );
                        })}
                      </tr>
                    </thead>
                  </table>
                </div>
              </div>
            )}

            <div
              className="matrix-table-wrap"
              ref={tableContainerRef}
              onScroll={syncHorizontalState}
            >
              <table className="matrix-table" ref={tableRef}>
                <thead ref={theadRef}>
                  <tr>
                    <th className="sticky-corner-th">Criterio</th>
                    {filteredModels.map((m) => (
                      <th
                        key={m.id}
                        style={{
                          borderTop: `3px solid ${m.color}`,
                          minWidth: filteredModels.length <= 3 ? '200px' : '220px',
                        }}
                      >
                        <div style={{ fontSize: '0.95rem' }}>{m.shortName}</div>
                        <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)', fontWeight: 500 }}>
                          {m.author}
                        </div>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {MATRIX_CRITERIA.map((row) => (
                    <tr key={row.key}>
                      <td className="criterion-col">{row.label}</td>
                      {filteredModels.map((m) => {
                        const syn = SYNTHESIZED_MATRIX[m.id];

                        if (row.key === 'essence') {
                          return (
                            <td key={m.id}>
                              {useSynthesizedMatrix ? (
                                <div style={{ fontWeight: 500 }}>{syn?.essence || m.essence}</div>
                              ) : (
                                m.essence
                              )}
                            </td>
                          );
                        }

                        if (row.key === 'metaphor') {
                          return (
                            <td key={m.id}>
                              {useSynthesizedMatrix ? syn?.metaphor || m.metaphor : m.metaphor}
                            </td>
                          );
                        }

                        if (row.key === 'mindset') {
                          return (
                            <td key={m.id}>
                              {useSynthesizedMatrix ? syn?.mindset || m.mindset : m.mindset}
                            </td>
                          );
                        }

                        if (row.key === 'phases') {
                          const phaseList = useSynthesizedMatrix && syn ? syn.phases : m.phases;
                          return (
                            <td key={m.id}>
                              <ol style={{ margin: 0, paddingLeft: '1.1rem', fontSize: '0.82rem' }}>
                                {phaseList.map((p, i) => (
                                  <li key={i} style={{ marginBottom: '0.2rem' }}>{p}</li>
                                ))}
                              </ol>
                            </td>
                          );
                        }

                        if (row.key === 'useWhen') {
                          const useList = useSynthesizedMatrix && syn ? syn.useWhen : m.useWhen;
                          return (
                            <td key={m.id}>
                              <ul style={{ margin: 0, paddingLeft: '1rem', fontSize: '0.82rem' }}>
                                {useList.map((u, i) => (
                                  <li key={i} style={{ marginBottom: '0.2rem' }}>{u}</li>
                                ))}
                              </ul>
                            </td>
                          );
                        }

                        if (row.key === 'avoidWhen') {
                          const avoidList = useSynthesizedMatrix && syn ? syn.avoidWhen : m.avoidWhen;
                          return (
                            <td key={m.id}>
                              <ul style={{ margin: 0, paddingLeft: '1rem', fontSize: '0.82rem' }}>
                                {avoidList.map((w, i) => (
                                  <li key={i} style={{ marginBottom: '0.2rem' }}>{w}</li>
                                ))}
                              </ul>
                            </td>
                          );
                        }

                        if (row.key === 'contextFit') {
                          if (useSynthesizedMatrix && syn) {
                            return (
                              <td key={m.id} style={{ fontSize: '0.83rem', fontWeight: 500 }}>
                                {syn.contextFit}
                              </td>
                            );
                          }
                          return (
                            <td key={m.id}>
                              <div>
                                <strong>Académico:</strong> {m.contextFit.academic}
                              </div>
                              <div>
                                <strong>Corporativo:</strong> {m.contextFit.corporate}
                              </div>
                              <div style={{ marginTop: '0.25rem' }}>
                                <strong>Mejor para:</strong> {m.contextFit.bestFor}
                              </div>
                            </td>
                          );
                        }

                        return (
                          <td key={m.id}>
                            {useSynthesizedMatrix && syn ? (
                              <strong style={{ color: m.color }}>{syn.outputArtifact}</strong>
                            ) : (
                              <>
                                <strong style={{ color: m.color }}>{m.outputArtifact.name}:</strong>{' '}
                                {m.outputArtifact.description}
                              </>
                            )}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
