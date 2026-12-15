/**
 * Фрактал, побудований L-системою (ЛР7, варіант 13 - крива Коха: аксіома F, F -> F-F++F-F, кут 60°).
 * Маршрут черепашки масштабується так, щоб ширина габариту кривої дорівнювала width мм,
 * тому крива на кожній ітерації займає однакове місце; габарит по X - від -width/2 до width/2, початок маршруту - на y = 0.
 */
class Fractal {
    static DEFAULTS = { axiom: 'F', rules: 'F -> F-F++F-F', angle: 60, iterations: 4, width: 150 };
    static MAX_ITERATIONS = 10;

    constructor(axiom, rulesText, angleDegrees, iterations, width) {
        this.system = new LSystem(axiom, LSystem.parseRules(rulesText), angleDegrees);
        this.iterations = Math.max(0, Math.min(Fractal.MAX_ITERATIONS, Math.round(iterations)));
        this.commands = this.system.generate(this.iterations);
        const route = LSystem.turtle(this.commands, angleDegrees);
        this.segmentCount = route.reduce((count, path) => count + path.length - 1, 0);

        // Крок черепашки в мм: ширина габариту маршруту стає рівною width
        const bounds = Fractal.bounds(route);
        const span = bounds.maxX - bounds.minX;
        this.step = span > 1e-9 ? width / span : width;
        this.paths = route.map(path => path.map(point => ({
            x: -width / 2 + (point.x - bounds.minX) * this.step,
            y: point.y * this.step
        })));
        const scaled = Fractal.bounds(this.paths);
        this.center = { x: (scaled.minX + scaled.maxX) / 2, y: (scaled.minY + scaled.maxY) / 2 };
    }

    /** Габаритний прямокутник ламаних. */
    static bounds(paths) {
        let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
        paths.forEach(path => path.forEach(point => {
            minX = Math.min(minX, point.x);
            maxX = Math.max(maxX, point.x);
            minY = Math.min(minY, point.y);
            maxY = Math.max(maxY, point.y);
        }));
        if (minX === Infinity) return { minX: 0, maxX: 0, minY: 0, maxY: 0 };
        return { minX, maxX, minY, maxY };
    }

    /** Довжина всієї ламаної в мм. */
    curveLength() {
        return this.segmentCount * this.step;
    }

    getTransformedPaths(matrix, scale = 1) {
        const pieces = [];
        this.paths.forEach(path => pieces.push(...Vector.transformPolyline(path, matrix, scale)));
        return pieces;
    }
}
