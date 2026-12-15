/**
 * Тривимірна сцена (ЛР5): тіло, накопичена матриця його евклідових перетворень і матриця проекції.
 * Тіло малюється матрицею model * projection, осі й сітка підлоги - лише projection.
 */
class Scene3D {
    static AXIS_LENGTH = 120;
    static FLOOR_SIZE = 125;
    static FLOOR_STEP = 25;

    constructor() {
        this.body = null;
        this.projection = Matrix4.identity();
        this.resetPosition();
    }

    /** Повертає тіло в початкове положення. */
    resetPosition() {
        this.model = Matrix4.identity();
    }

    setBody(body) {
        this.body = body;
    }

    setProjection(matrix) {
        this.projection = matrix;
    }

    /** Точка обертання тіла у світових координатах з урахуванням уже виконаних перетворень. */
    pivot() {
        return Matrix4.transformPoint(this.body.center, this.model);
    }

    /** Зсув на (dx, dy, dz) і обертання на кути ax, ay, az навколо власної точки тіла; додається до накопичених. */
    move(dx, dy, dz, ax, ay, az) {
        const step = Matrix4.multiply(
            Transformations3D.rotationAbout(this.pivot(), ax, ay, az),
            Transformations3D.translation(dx, dy, dz)
        );
        this.model = Matrix4.multiply(this.model, step);
    }

    /** Відрізок, поділений на частини, щоб його можна було обрізати біля центру проекції. */
    static segment(from, to, samples = 40) {
        const points = [];
        for (let index = 0; index <= samples; index++) {
            const t = index / samples;
            points.push({
                x: from.x + (to.x - from.x) * t,
                y: from.y + (to.y - from.y) * t,
                z: from.z + (to.z - from.z) * t
            });
        }
        return points;
    }

    /** Сітка на площині y = 0, щоб було видно, де «підлога». */
    floorLines() {
        const size = Scene3D.FLOOR_SIZE;
        const lines = [];
        for (let value = -size; value <= size; value += Scene3D.FLOOR_STEP) {
            if (value === 0) continue;
            lines.push(Scene3D.segment({ x: value, y: 0, z: -size }, { x: value, y: 0, z: size }));
            lines.push(Scene3D.segment({ x: -size, y: 0, z: value }, { x: size, y: 0, z: value }));
        }
        return lines;
    }

    /** Дані для CanvasRenderer у пікселях відносно початку осей. */
    getRenderData(pixelsPerUnit, showPivot) {
        const project = (lines, matrix) => lines.flatMap(line => Matrix4.projectPolyline(line, matrix, pixelsPerUnit));
        const length = Scene3D.AXIS_LENGTH;
        const axis = end => [Scene3D.segment({ x: -end.x * 0.4, y: -end.y * 0.4, z: -end.z * 0.4 }, end)];

        const ticks = [];
        [['X', { x: length, y: 0, z: 0 }], ['Y', { x: 0, y: length, z: 0 }], ['Z', { x: 0, y: 0, z: length }]].forEach(([name, end]) => {
            const projected = Matrix4.project(end, this.projection);
            if (projected) ticks.push({ x: projected.x * pixelsPerUnit, y: projected.y * pixelsPerUnit, text: name, axis: 'o' });
        });

        const bodyMatrix = Matrix4.multiply(this.model, this.projection);
        // Тіло ЛР5 - лише ребра, поверхня ЛР6 має кілька шарів різного кольору
        const layers = this.body.getLayers
            ? this.body.getLayers()
            : [{ color: '#000000', lineWidth: 1.5, lines: this.body.getEdges() }];
        const pivot = Matrix4.project(this.pivot(), this.projection);
        return {
            shapePaths: [],
            overlays: layers.map(layer => ({ color: layer.color, lineWidth: layer.lineWidth, paths: project(layer.lines, bodyMatrix) })),
            gridData: {
                grid: project(this.floorLines(), this.projection),
                axisX: project(axis({ x: length, y: 0, z: 0 }), this.projection),
                axisY: project(axis({ x: 0, y: length, z: 0 }), this.projection),
                axisZ: project(axis({ x: 0, y: 0, z: length }), this.projection)
            },
            ticks,
            pivot: pivot
                ? { x: pivot.x * pixelsPerUnit, y: pivot.y * pixelsPerUnit, show: showPivot }
                : { x: 0, y: 0, show: false }
        };
    }
}
