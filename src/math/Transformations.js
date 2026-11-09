/**
 * Матриці перетворень 3x3 за формулами (11)-(17) завдання.
 * Вектор-рядок [x y 1] * M, тому зсув лежить у нижньому рядку матриці.
 */
class Transformations {
    /** (11) Зсув на (dx, dy). */
    static translation(dx, dy) {
        return [
            [1, 0, 0],
            [0, 1, 0],
            [dx, dy, 1]
        ];
    }

    /** (12) Обертання на кут angleDegrees навколо точки (px, py). */
    static rotation(px, py, angleDegrees) {
        const radians = angleDegrees * (Math.PI / 180);
        const cos = Math.cos(radians);
        const sin = Math.sin(radians);
        return [
            [cos, sin, 0],
            [-sin, cos, 0],
            [px * (1 - cos) + py * sin, py * (1 - cos) - px * sin, 1]
        ];
    }

    /** (13) Масштабування відносно початку координат. */
    static scaling(sx, sy) {
        return [
            [sx, 0, 0],
            [0, sy, 0],
            [0, 0, 1]
        ];
    }

    /** Масштабування відносно точки (px, py). */
    static scalingAbout(px, py, sx, sy) {
        return [
            [sx, 0, 0],
            [0, sy, 0],
            [px * (1 - sx), py * (1 - sy), 1]
        ];
    }

    /** (14) Симетрія відносно точки (px, py). */
    static symmetry(px, py) {
        return [
            [-1, 0, 0],
            [0, -1, 0],
            [2 * px, 2 * py, 1]
        ];
    }

    /** (16) Афінне перетворення: X, Y - нові одиничні точки осей, O - новий початок координат. */
    static affine(xx, xy, yx, yy, ox, oy) {
        return [
            [xx, xy, 0],
            [yx, yy, 0],
            [ox, oy, 1]
        ];
    }

    /**
     * Переводить матрицю, задану в пікселях, у матрицю для точок сцени: S * T * S^-1, S = diag(k, k, 1).
     * Завдання задає кінці осей у пікселях, а сцена у мм.
     * @param {number} pixelsPerUnit k, пікселів на одиницю сцени
     */
    static inPixelSpace(matrix, pixelsPerUnit) {
        // Елемент [i][j] множиться на s_i / s_j: стовпчик ваг множиться на k, рядок зсуву ділиться на k
        return [
            [matrix[0][0], matrix[0][1], matrix[0][2] * pixelsPerUnit],
            [matrix[1][0], matrix[1][1], matrix[1][2] * pixelsPerUnit],
            [matrix[2][0] / pixelsPerUnit, matrix[2][1] / pixelsPerUnit, matrix[2][2]]
        ];
    }

    /** (17) Проективне перетворення: кінці осей X, Y, початок координат O та їхні ваги wx, wy, w0. */
    static projective(xEndX, xEndY, yEndX, yEndY, ox, oy, wx, wy, w0) {
        return [
            [xEndX * wx, xEndY * wx, wx],
            [yEndX * wy, yEndY * wy, wy],
            [ox * w0, oy * w0, w0]
        ];
    }
}
