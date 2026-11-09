/**
 * Перетворення точок матрицями за формулами (8)-(9) завдання:
 * x* = (x*m00 + y*m10 + m20) / w, y* = (x*m01 + y*m11 + m21) / w, w = x*m02 + y*m12 + m22.
 */
class Vector {
    /** Перетворює точку без відсікання за горизонтом; для афінних матриць, де w != 0. */
    static transform(x, y, matrix) {
        const w = x * matrix[0][2] + y * matrix[1][2] + matrix[2][2];
        const denominator = Math.abs(w) < 0.000001 ? 1 : w;

        return {
            x: (x * matrix[0][0] + y * matrix[1][0] + matrix[2][0]) / denominator,
            y: (x * matrix[0][1] + y * matrix[1][1] + matrix[2][1]) / denominator
        };
    }

    /**
     * Перетворює точку з урахуванням перспективи.
     * @returns {{x: number, y: number} | null} null для точки за горизонтом або надто далекої
     */
    static project(x, y, matrix) {
        // При w <= 0 точка опиняється за горизонтом, і ділення на w перевертає її дзеркально
        const w = x * matrix[0][2] + y * matrix[1][2] + matrix[2][2];
        if (w < 0.001) return null;

        const transformedX = (x * matrix[0][0] + y * matrix[1][0] + matrix[2][0]) / w;
        const transformedY = (x * matrix[0][1] + y * matrix[1][1] + matrix[2][1]) / w;
        // Біля горизонту координати прямують до нескінченності, і canvas малює їх неправильно
        if (Math.abs(transformedX) > 1e5 || Math.abs(transformedY) > 1e5) return null;

        return { x: transformedX, y: transformedY };
    }

    /**
     * Перетворює ламану й розрізає її там, де точки не проектуються.
     * @param {number} scale пікселів на одиницю сцени
     * @returns {Array<Array<{x: number, y: number}>>} шматки ламаної в пікселях
     */
    static transformPolyline(points, matrix, scale = 1) {
        const pieces = [];
        let piece = [];
        points.forEach(point => {
            const projected = Vector.project(point.x, point.y, matrix);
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
