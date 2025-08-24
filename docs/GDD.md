# Pixel Wars — GDD (Game Design Document)

## 1. Visión General
Pixel Wars es un arcade competitivo 1v1, rápido, móvil y 2D con estética pixel art colorida. Los jugadores construyen su nave con piezas tipo Tetris (tetrominós) y cada combinación activa módulos (armas/defensa/movilidad/sensoriales) y modifica estadísticas (HP, velocidad, giro, cadencia, daño, dispersión, cooldowns). El combate es automático en el MVP; el control manual se contempla en Fase 2. Existe un sistema de ligas (ELO simplificado) y torneos periódicos.

## 2. Objetivos de Diseño
- Partidas ultrarrápidas (< 60 s) y “una más y me voy”.
- Construcción adictiva con sinergias visibles y exageradas.
- Feedback visual y sonoro contundente (impactos, explosiones, piezas que saltan).
- Progresión clara por ligas; sin pay-to-win (solo cosméticos).

## 3. Público Objetivo
Jugadores de mobile que disfrutan experimentación, creatividad y competición corta. Sesiones 3–10 minutos, partidas de 40–60 segundos.

## 4. Plataformas y Motor
- Android (MVP), iOS (Fase 2).
- Motor recomendado: **Godot 4.x** (GDScript). Alternativa viable: Unity 2022 LTS (C#) si el equipo la domina.
- Backend: Node.js + Fastify/NestJS + Prisma + SQLite (MVP).

## 5. Loop Principal
1) Construir nave (editor de tetrominós con límite de Puntos de Construcción — PC).
2) Matchmaking 1v1 por liga.
3) Batalla automática (IA de piloto).
4) Resultado: puntos ELO, recompensas cosméticas, registro/replay.
5) Iterar construcción para probar combinaciones nuevas.

## 6. Construcción y Derivación de Estado (Build State)
### 6.1 Tetrominós
Tipos: I, O, T, L, J, S, Z. El editor opera sobre una cuadrícula (MVP: 5x5 hasta 10x10 en futuro). Cada celda almacena tipo o vacío.

### 6.2 Métricas calculadas desde el layout
- **counts**: número por tipo de tetrominó (I/O/T/L/J/S/Z).
- **simetría**: horizontal/vertical (0..1).
- **centro de masa**: (x̄,ȳ) de celdas ocupadas.
- **compacidad**: ocupación relativa vs. envolvente convexa (0..1).
- **conectividad**: componentes conexos (ideal: 1).
- **wingspan**: ancho máximo ocupado.
- **elongación**: ancho/alto de la forma ocupada.
- **forwardBias**: centro de masa adelantado.
  
### 6.3 Reglas de derivación (MVP)
- Armas
  - ≥2 “I”: +ROF; ≥3 “I”: habilita **Láser** nivel 1.
  - ≥1 “L” y ≥1 “J”: **Multishot lateral**.
  - ≥2 “S” o “Z”: **Spread** + **Minas** (nivel básico).
- Defensa
  - ≥2 “O”: +HP; ≥3 “O”: **Escudo burbuja** (CD 10s).
  - Simetría alta y compacidad alta: **Reducción de daño** leve.
- Movilidad
  - forwardBias alto: +Vel adelante, -Giro.
  - wingspan alto: penaliza giro, aumenta proyectiles laterales.
  - Elongación alta: **Dash** corto.
- Sensoriales
  - ≥2 “T”: **Radar**; simetría alta con “T”: **Autotracking** leve.
  - Asimetría marcada: **Invisibilidad glitch** suave (parpadeo).

### 6.4 Rareza
Totaliza un “score de sinergia” (0..100). Umbrales sugeridos: Común (<30), Raro (30–54), Épico (55–79), Legendario (≥80).

## 7. Combate
- Física 2D simple (vel/acel/giro/fricción).
- Proyectiles con object pooling.
- Daño por impactos y colisiones.
- Piezas pueden quedar inactivas temporalmente (salto visual de fragmento) sin romper la unidad de colisión de la nave.
- IA de piloto: mantiene distancia objetivo según módulos, decide disparo, dash y poderes con cooldowns.
- HUD: HP/escudo, iconos de módulos activos, minimapa o flecha hacia enemigo si no está en pantalla.
- Cámara: vista amplia tipo Space Invaders modernizado; leves sacudidas en impactos.

## 8. Arena
Una arena retro colorida en MVP; a futuro variantes con hazards ligeros (asteroides, muros destructibles). Spawns opuestos.

## 9. Progresión y Ligas
- ELO simplificado (base ±25) con caps según diferencia de liga (±10..±40).
- Anti-exploit: caps diarios, detección de rendiciones anómalas, decay suave por spam.
- Recompensas cosméticas (paletas, trails, marcos).

## 10. Roadmap Técnico
- MVP: Editor + Derivación + Combate auto + ELO + Replays simples + 1 arena + 200 combinaciones (documentadas) + Build Android.
- Beta: Torneos semanales, más módulos, skins, leaderboards.
- Fase 2: Control manual, iOS, clanes, arenas múltiples.

## 11. Arte y Audio
- Pixel art saturado, legible en móvil, explosiones jugosas con partículas.
- SFX arcade, música chiptune sutil; prioridad a claridad del feedback.

## 12. Rendimiento
- 60 FPS en Android medio; pooling de objetos y partículas; límites de proyectiles activos; batching donde aplique.

## 13. Backend y Datos
- API REST: /derive (POST), /match/simulate (POST), /health (GET).
- Datos: ShipLayout (matriz + metadatos), BuildState (módulos y stats), Match (seed, layouts, resultado). Persistencia SQLite (MVP).

## 14. Testing
- Unit: derivación y métricas; ELO; serialización.
- Integración: flujo layout→estado→match simulado→ranking.
- E2E: simulación headless de 3+ rondas con seeds fijas; guarda logs y artefactos.

## 15. Criterios de Aceptación (MVP)
- Puedo construir nave con límite de PC y ver Build State coherente.
- Partida auto 1v1 con impactos, fragmentos, HUD claro, minimapa/flecha.
- Sistema de ligas con límites anti-exploit.
- `manual_pixel_wars.pdf` (200 combinaciones) + fuente `.md` + `combos.csv` generados.
- Tests (85%+ unit) pasando en CI.
- Se entregan APK debug y release.
