/** Операції над матрицями 4x4 в однорідних координатах тривимірного простору; точка - вектор-рядок [x y z 1]. */
class Matrix4 {
    /** Одинична матриця. */
    static identity() {
        return [
            [1, 0, 0, 0],
            [0, 1, 0, 0],
            [0, 0, 1, 0],
            [0, 0, 0, 1]
        ];
    }

    /** Добуток first * second: при векторі-рядку спершу діє first, потім second. */
    static multiply(first, second) {
        const result = [];
        for (let row = 0; row < 4; row++) {
            result.push([]);
            for (let column = 0; column < 4; column++) {
                let sum = 0;
                for (let k = 0; k < 4; k++) sum += first[row][k] * second[k][column];
                result[row].push(sum);
            }
        }
        return result;
    }

    /** Добуток кількох матриць зліва направо. */
    static chain(...matrices) {
        return matrices.reduce((result, matrix) => Matrix4.multiply(result, matrix), Matrix4.identity());
    }

    /** [x y z 1] * M без ділення на h: {x, y, z, h}. */
    static apply(point, matrix) {
        const values = [point.x, point.y, point.z, 1];
        const result = [0, 0, 0, 0];
        for (let column = 0; column < 4; column++) {
            for (let k = 0; k < 4; k++) result[column] += values[k] * matrix[k][column];
        }
        return { x: result[0], y: result[1], z: result[2], h: result[3] };
    }

    /** Перетворює точку з діленням на h; для евклідових матриць h = 1. */
    static transformPoint(point, matrix) {
        const result = Matrix4.apply(point, matrix);
        return { x: result.x / result.h, y: result.y / result.h, z: result.z / result.h };
    }

    /**
     * Проекція точки на площину: x* = x' / h, y* = y' / h.
     * @returns {{x: number, y: number} | null} null для точки позаду центру проекції (h <= 0)
     */
    static project(point, matrix) {
        const result = Matrix4.apply(point, matrix);
        if (result.h < 0.001) return null;
        const x = result.x / result.h;
        const y = result.y / result.h;
        if (Math.abs(x) > 1e5 || Math.abs(y) > 1e5) return null;
        return { x, y };
    }

    /**
     * Проектує ламану й розрізає її там, де точки не проектуються.
     * @param {number} scale пікселів на мм
     */
    static projectPolyline(points, matrix, scale) {
        const pieces = [];
        let piece = [];
        points.forEach(point => {
            const projected = Matrix4.project(point, matrix);
            if (projected) {
                piece.push({ x: projected.x * scale, y: projected.y * scale });
                return;
            }
            if (piece.length > 1) pieces.push(piece);
            piece = [];
        });
        if (piece.length > 1) pieces.push(piece);
        return pieces;
    }
}
