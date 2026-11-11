/**
 * Стан сцени: деталь, сітка, pivot і три матриці перетворень; координати в мм.
 * Сітка перетворюється матрицею affine * projective, а деталь матрицею euclid * affine * projective:
 * евклідові рухи переміщують лише деталь, а афінні й проективні спотворюють увесь простір разом з нею.
 */
class Scene {
    /** Створює сцену для вікна viewportWidth x viewportHeight px. */
    constructor(viewportWidth = 800, viewportHeight = 600) {
        this.viewportWidth = viewportWidth;
        this.viewportHeight = viewportHeight;

        this.shape = new Shape();
        this.grid = new Grid(20, viewportWidth, viewportHeight);
        this.pivot = { x: 100, y: 100, show: true };
        this.reset();
    }

    /**
     * Замінює фігуру; накопичені перетворення лишаються.
     * Фігура має поле center і метод getTransformedPaths, а getOverlays для допоміжних ліній - за потреби.
     */
    setShape(shape) {
        this.shape = shape;
    }

    /** Перебудовує сітку з новою щільністю; координати сцени не змінюються. */
    updateGrid(pixelsPerCm) {
        this.grid = new Grid(pixelsPerCm, this.viewportWidth, this.viewportHeight);
    }

    /** Задає pivot у координатах сцени. */
    setPivot(x, y, show) {
        this.pivot = { x, y, show };
    }

    /** Додає евклідове перетворення після вже накопичених. */
    accumulateEuclid(matrix) {
        this.euclidMatrix = Matrix.multiply(this.euclidMatrix, matrix);
    }

    /** Замінює афінне перетворення (за завданням афінні не накопичуються). */
    setAffine(matrix) {
        this.affineMatrix = matrix;
    }

    /** Замінює проективне перетворення (за завданням проективні не накопичуються). */
    setProjective(matrix) {
        this.projectiveMatrix = matrix;
    }

    /** Скидає всі перетворення. */
    reset() {
        this.euclidMatrix = Matrix.identity();
        this.affineMatrix = Matrix.identity();
        this.projectiveMatrix = Matrix.identity();
    }

    /** Перетворення простору: спершу афінне, потім проективне. */
    frameMatrix() {
        return Matrix.multiply(this.affineMatrix, this.projectiveMatrix);
    }

    /** Центр деталі в координатах сцени з урахуванням евклідових перетворень. */
    getShapeCenter() {
        const center = this.shape.center;
        return Vector.transform(center.x, center.y, this.euclidMatrix);
    }

    /** Повне перетворення фігури: спершу евклідові, потім перетворення простору. */
    shapeMatrix() {
        return Matrix.multiply(this.euclidMatrix, this.frameMatrix());
    }

    /**
     * Переводить точку фігури (мм, до перетворень) у пікселі відносно початку осей.
     * @returns {{x: number, y: number} | null} null для точки за горизонтом проекції
     */
    figureToPixels(x, y) {
        const projected = Vector.project(x, y, this.shapeMatrix());
        if (projected === null) return null;
        const pixelsPerUnit = this.pixelsPerUnit();
        return { x: projected.x * pixelsPerUnit, y: projected.y * pixelsPerUnit };
    }

    /**
     * Переводить пікселі відносно початку осей у координати фігури до всіх перетворень.
     * @returns {{x: number, y: number} | null} null, якщо перетворення незворотне
     */
    pixelsToFigure(pixelX, pixelY) {
        // Щоб точку можна було тягнути мишею і після обертання чи спотворення простору
        const inverseShape = Matrix.inverse(this.shapeMatrix());
        if (inverseShape === null) return null;
        const pixelsPerUnit = this.pixelsPerUnit();
        return Vector.transform(pixelX / pixelsPerUnit, pixelY / pixelsPerUnit, inverseShape);
    }

    /** Скільки пікселів в одному мм. */
    pixelsPerUnit() {
        return this.grid.pixelsPerCm / this.grid.cellSize;
    }

    /**
     * Переводить пікселі відносно початку осей (Y вгору) у координати сцени.
     * @returns {{x: number, y: number} | null} null, якщо перетворення простору незворотне
     */
    pixelsToScene(pixelX, pixelY) {
        // Обернена матриця простору знімає спотворення, щоб pivot під курсором ліг у правильну точку сцени
        const inverseFrame = Matrix.inverse(this.frameMatrix());
        if (inverseFrame === null) return null;
        const pixelsPerUnit = this.pixelsPerUnit();
        return Vector.transform(pixelX / pixelsPerUnit, pixelY / pixelsPerUnit, inverseFrame);
    }

    /**
     * Підписи 10, 20, 30... мм уздовж осей, перетворені разом з осями.
     * @returns {Array<{x: number, y: number, text: string, axis: string}>} позиції в пікселях; axis: 'x', 'y' або 'o' (початок)
     */
    getTicks(frame, pixelsPerUnit) {
        const cellSize = this.grid.cellSize;
        // На щільній сітці підписуємо не кожну клітинку, щоб числа не налазили одне на одне
        const tickStep = Math.max(1, Math.ceil(45 / this.grid.pixelsPerCm));
        const ticks = [];
        const addTick = (x, y, axis, value) => {
            const projected = Vector.project(x, y, frame);
            if (projected) ticks.push({ x: projected.x * pixelsPerUnit, y: projected.y * pixelsPerUnit, text: String(value), axis });
        };
        for (let index = tickStep; index <= this.grid.cellsX; index += tickStep) addTick(index * cellSize, 0, 'x', index * cellSize);
        for (let index = tickStep; index <= this.grid.cellsY; index += tickStep) addTick(0, index * cellSize, 'y', index * cellSize);
        for (let index = tickStep; index <= this.grid.cellsX; index += tickStep) addTick(-index * cellSize, 0, 'x', -index * cellSize);
        for (let index = tickStep; index <= this.grid.cellsY; index += tickStep) addTick(0, -index * cellSize, 'y', -index * cellSize);
        addTick(0, 0, 'o', 0);
        return ticks;
    }

    /** Збирає все для малювання в пікселях відносно початку осей, Y вгору. */
    getRenderData() {
        const frame = this.frameMatrix();
        const pixelsPerUnit = this.pixelsPerUnit();
        const shapeMatrix = this.shapeMatrix();

        const projectedPivot = Vector.project(this.pivot.x, this.pivot.y, frame);
        const overlays = this.shape.getOverlays ? this.shape.getOverlays() : [];
        return {
            shapePaths: this.shape.getTransformedPaths(shapeMatrix, pixelsPerUnit),
            overlays: overlays.map(overlay => ({
                color: overlay.color,
                lineWidth: overlay.lineWidth,
                paths: overlay.paths.flatMap(path => Vector.transformPolyline(path, shapeMatrix, pixelsPerUnit))
            })),
            gridData: this.grid.getTransformedPaths(frame, pixelsPerUnit),
            ticks: this.getTicks(frame, pixelsPerUnit),
            // Pivot за горизонтом проекції не малюємо
            pivot: projectedPivot
                ? { x: projectedPivot.x * pixelsPerUnit, y: projectedPivot.y * pixelsPerUnit, show: this.pivot.show }
                : { x: 0, y: 0, show: false }
        };
    }
}
