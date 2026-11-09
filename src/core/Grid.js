/** Координатна сітка й осі в мм; одна клітинка дорівнює 1 см. */
class Grid {
    /** Будує сітку для вікна width x height px за щільності pixelsPerCm. */
    constructor(pixelsPerCm = 20, width = 1200, height = 900) {
        // Нижня межа щільності: за меншої ліній стає надто багато
        this.pixelsPerCm = pixelsPerCm <= 10 ? 10 : pixelsPerCm;
        this.cellSize = 10;
        this.width = width;
        this.height = height;
        this.generateGrid();
    }

    /** Відрізок, розбитий на samples частин. */
    static line(x1, y1, x2, y2, samples = 80) {
        // Пряма під проекцією лишається прямою; проміжні точки потрібні, щоб обрізати її по горизонту
        const points = [];
        for (let index = 0; index <= samples; index++) {
            const fraction = index / samples;
            points.push({ x: x1 + (x2 - x1) * fraction, y: y1 + (y2 - y1) * fraction });
        }
        return points;
    }

    /** Будує лінії сітки та осі. */
    generateGrid() {
        this.paths = [];
        const step = this.cellSize;
        this.cellsX = Math.ceil(this.width * 3 / this.pixelsPerCm);
        this.cellsY = Math.ceil(this.height * 3 / this.pixelsPerCm);
        const limitX = this.cellsX * step;
        const limitY = this.cellsY * step;

        for (let index = -this.cellsX; index <= this.cellsX; index++) {
            if (index !== 0) this.paths.push(Grid.line(index * step, -limitY, index * step, limitY));
        }
        for (let index = -this.cellsY; index <= this.cellsY; index++) {
            if (index !== 0) this.paths.push(Grid.line(-limitX, index * step, limitX, index * step));
        }

        this.axisX = [Grid.line(-limitX, 0, limitX, 0)];
        this.axisY = [Grid.line(0, -limitY, 0, limitY)];
    }

    /** Перетворює набір ліній і збирає всі шматки в один масив. */
    static transformPaths(paths, matrix, scale) {
        const pieces = [];
        paths.forEach(path => pieces.push(...Vector.transformPolyline(path, matrix, scale)));
        return pieces;
    }

    /**
     * Перетворює сітку й осі матрицею.
     * @param {number} scale пікселів на одиницю сцени
     * @returns {{grid: Array, axisX: Array, axisY: Array}} ламані в пікселях, окремо для кожного кольору
     */
    getTransformedPaths(matrix, scale = 1) {
        return {
            grid: Grid.transformPaths(this.paths, matrix, scale),
            axisX: Grid.transformPaths(this.axisX, matrix, scale),
            axisY: Grid.transformPaths(this.axisY, matrix, scale)
        };
    }
}
