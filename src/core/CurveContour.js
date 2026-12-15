/**
 * Криволінійний контур із кривих третього порядку в інженерному вигляді (формула (1.2) завдання); розміри в мм.
 * Контур - набір ліній (strokes). Лінія - ланцюжок сегментів із чотирьох реперних точок {x, y, weight},
 * де кінцева точка сегмента є початковою для наступного; у замкненій лінії останній сегмент закінчується в першій точці.
 */
class CurveContour {
    static STEPS_PER_SEGMENT = 40;

    static SMOOTH_ANGLE_DEGREES = 2;

    /**
     * Будує контур; showPolygon і showPoints - чи показувати багатокутники й реперні точки; selected - вибрана точка {stroke, index} або null;
     * smoothNodes - множина ключів "лінія:точка" гладких вузлів або null, якщо стан вузлів не показуємо.
     */
    constructor(strokes, showPolygon = true, showPoints = true, selected = null, smoothNodes = null) {
        this.strokes = strokes;
        this.showPolygon = showPolygon;
        this.showPoints = showPoints;
        this.selected = selected;
        this.smoothNodes = smoothNodes;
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

    /** Ключ точки контуру для множини гладких вузлів. */
    static nodeKey(strokeIndex, pointIndex) {
        return `${strokeIndex}:${pointIndex}`;
    }

    /**
     * Вузлові точки лінії: спільні кінці сусідніх сегментів із сусідніми реперними точками з обох боків.
     * У відкритій лінії перша й остання точки належать лише одному сегменту, тож вузлами не є.
     * @returns {Array<{index: number, previous: number, next: number}>}
     */
    static nodesOf(stroke) {
        const count = stroke.points.length;
        const nodes = [];
        for (let index = 0; index < count; index += 3) {
            if (!stroke.closed && (index === 0 || index === count - 1)) continue;
            nodes.push({ index, previous: (index - 1 + count) % count, next: (index + 1) % count });
        }
        return nodes;
    }

    /** Вузол, сусідньою реперною точкою якого є точка index, або null; реперна точка межує не більше ніж з одним вузлом. */
    static nodeBeside(stroke, index) {
        return CurveContour.nodesOf(stroke).find(node => node.previous === index || node.next === index) || null;
    }

    /**
     * Чи гладкий контур у вузлі: дотичні r'(1) попереднього сегмента й r'(0) наступного мають однаковий напрям.
     * Для кривої (1.2) r'(1) = 3 (wC / wD) (rD - rC), r'(0) = 3 (wB / wA) (rB - rA), а ваги додатні,
     * тож напрям дотичної залежить лише від реперних точок: rC, вузол і rB мають лежати на одній прямій по різні боки від вузла.
     */
    static isSmoothNode(stroke, node) {
        const center = stroke.points[node.index];
        const before = stroke.points[node.previous];
        const after = stroke.points[node.next];
        const incoming = { x: center.x - before.x, y: center.y - before.y };
        const outgoing = { x: after.x - center.x, y: after.y - center.y };
        const lengths = Math.hypot(incoming.x, incoming.y) * Math.hypot(outgoing.x, outgoing.y);
        if (lengths < 1e-9) return false;
        const cosine = (incoming.x * outgoing.x + incoming.y * outgoing.y) / lengths;
        return cosine >= Math.cos(CurveContour.SMOOTH_ANGLE_DEGREES * (Math.PI / 180));
    }

    /**
     * Ставить реперну точку, протилежну movedIndex, на пряму через movedIndex і вузол, по інший бік від вузла;
     * відстань від вузла до неї не змінюється, тож змінюється лише напрям дотичної, а не повнота сегмента.
     */
    static alignOpposite(stroke, node, movedIndex) {
        const center = stroke.points[node.index];
        const moved = stroke.points[movedIndex];
        const opposite = stroke.points[movedIndex === node.previous ? node.next : node.previous];
        const direction = { x: center.x - moved.x, y: center.y - moved.y };
        const directionLength = Math.hypot(direction.x, direction.y);
        if (directionLength < 1e-9) return;
        const distance = Math.hypot(opposite.x - center.x, opposite.y - center.y);
        opposite.x = center.x + (direction.x / directionLength) * distance;
        opposite.y = center.y + (direction.y / directionLength) * distance;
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

    /** Квадрат зі стороною 2 * half навколо точки, щоб відрізнити точку зламу від гладкого вузла. */
    static square(point, half) {
        return [
            { x: point.x - half, y: point.y - half },
            { x: point.x + half, y: point.y - half },
            { x: point.x + half, y: point.y + half },
            { x: point.x - half, y: point.y + half },
            { x: point.x - half, y: point.y - half }
        ];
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

        // Реперні точки - зелені, точки на кривій - червоні: гладкий вузол колом, точка зламу квадратом
        const controlMarkers = [];
        const curveMarkers = [];
        this.strokes.forEach((stroke, strokeIndex) => stroke.points.forEach((point, index) => {
            if (index % 3 !== 0) {
                controlMarkers.push(CurveContour.marker(point, 1.2));
                return;
            }
            const isNode = CurveContour.nodesOf(stroke).some(node => node.index === index);
            const isBreak = isNode && this.smoothNodes !== null && !this.smoothNodes.has(CurveContour.nodeKey(strokeIndex, index));
            curveMarkers.push(isBreak ? CurveContour.square(point, 1.6) : CurveContour.marker(point, 1.4));
        }));
        overlays.push({ color: '#2e9d3a', lineWidth: 1.5, paths: controlMarkers });
        overlays.push({ color: '#e02020', lineWidth: 2, paths: curveMarkers });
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
