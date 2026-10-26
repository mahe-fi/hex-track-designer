/** A height in mm as shown: rounded to 0.1 mm (docs/multi-level.md §2.3). */
export const formatMm = (mm: number) => `${+mm.toFixed(1)} mm`;

/** A grade (a fraction) as shown: in percent, to 0.1%. */
export const formatGrade = (grade: number) => `${(grade * 100).toFixed(1)}%`;
