/**
 * Поверхня «наполовину еліпсоїд, наполовину куля» (ЛР6, варіант 13) з нанесеним криволінійним контуром.
 * За завданням x = a cos u cos v, y = a sin u cos v, z = k a sin v при z > 0 (k = 2) і z = a sin v інакше.
 * Вертикальна вісь сцени - Y, тому рівняння переставлено, а поверхня піднята на a, щоб нижня точка лежала на площині y = 0.
 * u - довгота від 0 до 360°, v - широта від -90 до 90°.
 */
class HalfEllipsoidSurface {
    static DEFAULTS = { radius: 40, stretch: 2, meshStep: 10 };
    static SAMPLE_STEP = 3;

    /**
     * @param {number} radius a, мм
     * @param {number} stretch k - у скільки разів витягнута верхня половина
     * @param {number} meshStep крок UV-сітки в градусах
     * @param {Array<Array<{u: number, v: number}>>} contour ламані контуру в UV-координатах (градуси) або []
     * @param {{u: number, v: number} | null} contourPivot точка, навколо якої обертається контур, або null
     */
    constructor(radius, stretch, meshStep, contour = [], contourPivot = null) {
        this.radius = radius;
        this.stretch = stretch;
        this.meshStep = Math.max(2, meshStep);
        this.contour = contour;
        this.contourPivot = contourPivot;
        // Центр кулі - точка всередині поверхні, навколо якої вона обертається
        this.center = { x: 0, y: radius, z: 0 };
    }

    /** Точка поверхні для u, v у градусах. */
    point(uDegrees, vDegrees) {
        const u = uDegrees * (Math.PI / 180);
        const v = vDegrees * (Math.PI / 180);
        const a = this.radius;
        const sinV = Math.sin(v);
        const vertical = sinV > 0 ? this.stretch * a * sinV : a * sinV;
        return {
            x: a * Math.cos(u) * Math.cos(v),
            y: a + vertical,
            z: -a * Math.sin(u) * Math.cos(v)
        };
    }

    /** Лінії UV-сітки: меридіани (u = const) і паралелі (v = const). */
    meshLines() {
        const lines = [];
        const sample = HalfEllipsoidSurface.SAMPLE_STEP;
        for (let u = 0; u < 360; u += this.meshStep) {
            const line = [];
            for (let v = -90; v <= 90; v += sample) line.push(this.point(u, v));
            lines.push(line);
        }
        for (let v = -90 + this.meshStep; v < 90; v += this.meshStep) {
            const line = [];
            for (let u = 0; u <= 360; u += sample) line.push(this.point(u, v));
            lines.push(line);
        }
        return lines;
    }

    /** Ламані контуру на поверхні: кожна UV-точка підставляється в рівняння поверхні. */
    contourLines() {
        return this.contour.map(line => line.map(point => this.point(point.u, point.v)));
    }

    /** Маленьке коло навколо pivot контуру на поверхні. */
    pivotMarker() {
        if (this.contourPivot === null) return [];
        const marker = [];
        for (let angle = 0; angle <= 360; angle += 30) {
            const radians = angle * (Math.PI / 180);
            marker.push(this.point(this.contourPivot.u + 2.5 * Math.cos(radians), this.contourPivot.v + 2.5 * Math.sin(radians)));
        }
        return [marker];
    }

    /** Шари для Scene3D: сітка поверхні, контур і pivot контуру. */
    getLayers() {
        return [
            { color: '#555555', lineWidth: 0.8, lines: this.meshLines() },
            { color: '#e91e63', lineWidth: 2, lines: this.contourLines() },
            { color: '#ff8800', lineWidth: 2, lines: this.pivotMarker() }
        ];
    }
}
