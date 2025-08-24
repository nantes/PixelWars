# Manual de Estados de Construcción — Pixel Wars

Este manual describe la metodología para derivar **Build States** desde layouts de tetrominós y documenta un catálogo de combinaciones.

## Estructura
- **Reglas de derivación** (ver GDD y `server/src/derive/state.ts`).
- **Catálogo** (200 ítems en la entrega completa). Aquí se incluye un muestreo de 25 ejemplos en `combos_sample_25.csv`.
- Para cada ítem:
  - ID, lista de piezas, diagrama 5x5 (ASCII), nombre de estado, módulos, stats (HP, velocidad, giro, ROF, daño, spread, cooldowns), rareza y notas.

## Diagrama ASCII 5x5
Representamos el layout como 5 filas de 5 caracteres, con `.` como vacío y letras I/O/T/L/J/S/Z por celda ocupada. Ejemplo:

```
..I..
..I..
..I..
..I..
..T..
```

## Taxonomía sugerida
- **Glass Cannon**: daño/cadencia altos, HP bajo.
- **Fortress**: HP/defensa altos, movilidad reducida.
- **Sniper**: láser y precisión, movilidad media.
- **Swarm**: spread/múltiples proyectiles.
- **Tanky Dash**: defensa sólida con movilidad tipo dash.

## Exportación
- Generar `manual_pixel_wars.pdf` a partir de este `.md` usando pandoc/markdown-pdf o similar.
- Mantener `combos.csv` como fuente de datos estructurada.
