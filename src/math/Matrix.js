/** Операції над матрицями 3x3 в однорідних координатах. */
class Matrix {
    /** Одинична матриця: перетворення, яке нічого не змінює. */
    static identity() {
        return [
            [1, 0, 0],
            [0, 1, 0],
            [0, 0, 1]
        ];
    }

    /**
     * Обернена матриця через алгебраїчні доповнення.
     * @returns {number[][] | null} null, якщо матриця вироджена
     */
    static inverse(matrix) {
        //   | a b c |
        //   | d e f |
        //   | g h i |
        const [a, b, c] = matrix[0];
        const [d, e, f] = matrix[1];
        const [g, h, i] = matrix[2];
        const minorA = e * i - f * h;
        const minorB = -(d * i - f * g);
        const minorC = d * h - e * g;
        const determinant = a * minorA + b * minorB + c * minorC;
        if (Math.abs(determinant) < 1e-12) return null;

        return [
            [minorA, -(b * i - c * h), b * f - c * e],
            [minorB, a * i - c * g, -(a * f - c * d)],
            [minorC, -(a * h - b * g), a * e - b * d]
        ].map(row => row.map(value => value / determinant));
    }

    /** Добуток first * second: при векторі-рядку спершу діє first, потім second. */
    static multiply(first, second) {
        const result = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
        for (let row = 0; row < 3; row++) {
            for (let column = 0; column < 3; column++) {
                result[row][column] = first[row][0] * second[0][column]
                    + first[row][1] * second[1][column]
                    + first[row][2] * second[2][column];
            }
        }
        return result;
    }
}
