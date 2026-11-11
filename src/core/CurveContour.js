/**
 * Криволінійний контур із кривих третього порядку в інженерному вигляді (формула (1.2) завдання); розміри в мм.
 * Контур - набір ліній (strokes). Лінія - ланцюжок сегментів із чотирьох реперних точок {x, y, weight},
 * де кінцева точка сегмента є початковою для наступного; у замкненій лінії останній сегмент закінчується в першій точці.
 */
class CurveContour {
    static STEPS_PER_SEGMENT = 40;

    /** Будує контур; showPolygon і showPoints - чи показувати багатокутники й реперні точки; selected - вибрана точка {stroke, index} або null. */
    constructor(strokes, showPolygon = true, showPoints = true, selected = null) {
        this.strokes = strokes;
        this.showPolygon = showPolygon;
        this.showPoints = showPoints;
        this.selected = selected;
        this.center = this.computeCenter();
        this.paths = strokes.map(stroke => this.buildStroke(stroke));
    }

    /**
     * Точка сегмента при параметрі u, 0 <= u <= 1:
     * r = (rA wA (1-u)^3 + 3 rB wB u (1-u)^2 + 3 rC wC u^2 (1-u) + rD wD u^3) / (wA (1-u)^3 + 3 wB u (1-u)^2 + 3 wC u^2 (1-u) + wD u^3).
     * @returns {{x: number, y: number} | null} null, якщо знаменник нульовий (усі ваги нульові)
     */
    static pointAt(segment, u) {
        const v = 1 - u;
        const basis = [v * v * v, 3 * u * v * v, 3 * u * u * v, u * u * u];
        let x = 0;
        let y = 0;
        let denominator = 0;
        segment.forEach((point, index) => {
            const factor = point.weight * basis[index];
            x += factor * point.x;
            y += factor * point.y;
            denominator += factor;
        });
        if (Math.abs(denominator) < 1e-12) return null;
        return { x: x / denominator, y: y / denominator };
    }

    /** Ділить лінію на сегменти по чотири реперні точки. */
    static segmentsOf(stroke) {
        const points = stroke.closed ? [...stroke.points, stroke.points[0]] : stroke.points;
        const segments = [];
        for (let start = 0; start + 3 < points.length; start += 3) {
            segments.push(points.slice(start, start + 4));
        }
        return segments;
    }

    /** Точки кривої для однієї лінії контуру. */
    buildStroke(stroke) {
        const points = [];
        CurveContour.segmentsOf(stroke).forEach((segment, segmentIndex) => {
            // Перша точка сегмента збігається з останньою попереднього, тож її не дублюємо
            for (let step = segmentIndex === 0 ? 0 : 1; step <= CurveContour.STEPS_PER_SEGMENT; step++) {
                const point = CurveContour.pointAt(segment, step / CurveContour.STEPS_PER_SEGMENT);
                if (point !== null) points.push(point);
            }
        });
        return points;
    }

    /** Центр габаритного прямокутника всіх реперних точок. */
    computeCenter() {
        let minX = Infinity;
        let minY = Infinity;
        let maxX = -Infinity;
        let maxY = -Infinity;
        this.strokes.forEach(stroke => stroke.points.forEach(point => {
            minX = Math.min(minX, point.x);
            minY = Math.min(minY, point.y);
            maxX = Math.max(maxX, point.x);
            maxY = Math.max(maxY, point.y);
        }));
        return { x: (minX + maxX) / 2, y: (minY + maxY) / 2 };
    }

    /** Маленьке коло навколо точки, щоб позначити її на сцені. */
    static marker(point, radius) {
        const circle = [];
        for (let degrees = 0; degrees <= 360; degrees += 30) {
            const radians = degrees * (Math.PI / 180);
            circle.push({ x: point.x + radius * Math.cos(radians), y: point.y + radius * Math.sin(radians) });
        }
        return circle;
    }

    /**
     * Характеристичні багатокутники, реперні точки й вибрана точка; перетворюються разом із контуром.
     * @returns {Array<{color: string, lineWidth?: number, paths: Array}>} лінії в мм
     */
    getOverlays() {
        const overlays = [];
        if (this.showPolygon) {
            const polygons = this.strokes.map(stroke => (stroke.closed ? [...stroke.points, stroke.points[0]] : stroke.points));
            // Тонка лінія, щоб багатокутник не закривав криву там, де сегмент прямий
            overlays.push({ color: '#a0a0a0', lineWidth: 1, paths: polygons });
        }
        if (!this.showPoints) return overlays;

        const markers = [];
        this.strokes.forEach(stroke => stroke.points.forEach(point => markers.push(CurveContour.marker(point, 1.2))));
        overlays.push({ color: '#e91e63', lineWidth: 1.5, paths: markers });
        if (this.selected !== null) {
            const point = this.strokes[this.selected.stroke].points[this.selected.index];
            overlays.push({ color: '#000000', paths: [CurveContour.marker(point, 2.5)] });
        }
        return overlays;
    }

    /**
     * Перетворює контур матрицею.
     * @param {number} scale пікселів на одиницю сцени
     * @returns {Array<Array<{x: number, y: number}>>} ламані в пікселях
     */
    getTransformedPaths(matrix, scale = 1) {
        const pieces = [];
        this.paths.forEach(path => pieces.push(...Vector.transformPolyline(path, matrix, scale)));
        return pieces;
    }

    /** Проміжний контур між from і to при t від 0 до 1: кожна точка й вага рухаються по прямій. */
    static interpolate(from, to, t) {
        return from.map((stroke, strokeIndex) => ({
            closed: stroke.closed,
            points: stroke.points.map((point, index) => {
                const target = to[strokeIndex].points[index];
                return {
                    x: point.x + (target.x - point.x) * t,
                    y: point.y + (target.y - point.y) * t,
                    weight: point.weight + (target.weight - point.weight) * t
                };
            })
        }));
    }
}
