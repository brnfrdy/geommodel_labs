/**
 * Матриці перетворень тривимірного простору 4x4 (ЛР5).
 * Вектор-рядок [x y z 1] * M, тому зсув лежить у нижньому рядку, а перспективні члени - в останньому стовпчику.
 */
class Transformations3D {
    /** Зсув на (dx, dy, dz). */
    static translation(dx, dy, dz) {
        return [
            [1, 0, 0, 0],
            [0, 1, 0, 0],
            [0, 0, 1, 0],
            [dx, dy, dz, 1]
        ];
    }

    /** Обертання навколо осі X на кут angleDegrees. */
    static rotationX(angleDegrees) {
        const radians = angleDegrees * (Math.PI / 180);
        const cos = Math.cos(radians);
        const sin = Math.sin(radians);
        return [
            [1, 0, 0, 0],
            [0, cos, sin, 0],
            [0, -sin, cos, 0],
            [0, 0, 0, 1]
        ];
    }

    /** Обертання навколо осі Y на кут angleDegrees. */
    static rotationY(angleDegrees) {
        const radians = angleDegrees * (Math.PI / 180);
        const cos = Math.cos(radians);
        const sin = Math.sin(radians);
        return [
            [cos, 0, -sin, 0],
            [0, 1, 0, 0],
            [sin, 0, cos, 0],
            [0, 0, 0, 1]
        ];
    }

    /** Обертання навколо осі Z на кут angleDegrees. */
    static rotationZ(angleDegrees) {
        const radians = angleDegrees * (Math.PI / 180);
        const cos = Math.cos(radians);
        const sin = Math.sin(radians);
        return [
            [cos, sin, 0, 0],
            [-sin, cos, 0, 0],
            [0, 0, 1, 0],
            [0, 0, 0, 1]
        ];
    }

    /** Обертання на кути ax, ay, az навколо осей, що проходять через точку pivot паралельно осям X, Y, Z. */
    static rotationAbout(pivot, ax, ay, az) {
        return Matrix4.chain(
            Transformations3D.translation(-pivot.x, -pivot.y, -pivot.z),
            Transformations3D.rotationX(ax),
            Transformations3D.rotationY(ay),
            Transformations3D.rotationZ(az),
            Transformations3D.translation(pivot.x, pivot.y, pivot.z)
        );
    }

    /** Масштабування відносно початку координат. */
    static scaling(s) {
        return [
            [s, 0, 0, 0],
            [0, s, 0, 0],
            [0, 0, s, 0],
            [0, 0, 0, 1]
        ];
    }

    /**
     * Одноточкова перспектива на площину z = 0, формула (2.13) матеріалів до ЛР5: центр проекції на осі Z на відстані d.
     * x' = x, y' = y, z' = 0, h = 1 - z/d.
     */
    static perspectiveZ(d) {
        return [
            [1, 0, 0, 0],
            [0, 1, 0, 0],
            [0, 0, 0, -1 / d],
            [0, 0, 0, 1]
        ];
    }

    /**
     * Триточкова перспектива на площину z = 0: поворот навколо осі Y на beta, навколо осі X на alpha, потім (2.13).
     * Після поворотів картинна площина не паралельна жодній осі тіла, тож останній стовпчик добутку має три ненульові
     * члени, як у (2.15), і прямі, паралельні кожній з осей X, Y, Z, сходяться у своїй точці сходу.
     */
    static projection(alpha, beta, d) {
        return Matrix4.chain(
            Transformations3D.rotationY(beta),
            Transformations3D.rotationX(alpha),
            Transformations3D.perspectiveZ(d)
        );
    }

    /**
     * Відстані Xs, Ys, Zs з (2.15), що відповідають матриці projection: перспективний член осі дорівнює -1 / s.
     * @returns {{xs: number, ys: number, zs: number}} Infinity, якщо на осі точки сходу немає
     */
    static vanishingDistances(matrix) {
        const distance = term => (Math.abs(term) < 1e-9 ? Infinity : -1 / term);
        return { xs: distance(matrix[0][3]), ys: distance(matrix[1][3]), zs: distance(matrix[2][3]) };
    }
}
