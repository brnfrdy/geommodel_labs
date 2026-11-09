/** Деталь варіанту: пластина з центральним отвором і трьома вушками з малими отворами; розміри в мм. */
class Shape {
    static DEFAULTS = { centralHoleDiameter: 90, smallHoleDiameter: 28, lobeDiameter: 48, holeCircleDiameter: 200 };

    /** Будує контури деталі; anchor - точка, куди ставиться центр (null, щоб рахувати з габаритів). */
    constructor(
        centralHoleDiameter = Shape.DEFAULTS.centralHoleDiameter,
        smallHoleDiameter = Shape.DEFAULTS.smallHoleDiameter,
        lobeDiameter = Shape.DEFAULTS.lobeDiameter,
        holeCircleDiameter = Shape.DEFAULTS.holeCircleDiameter,
        anchor = Shape.getAnchor()
    ) {
        this.anchor = anchor;
        this.params = {
            centralHoleRadius: centralHoleDiameter / 2,
            smallHoleRadius: smallHoleDiameter / 2,
            lobeRadius: lobeDiameter / 2,
            holeCircleRadius: holeCircleDiameter / 2
        };
        this.paths = [];
        this.generateBaseGeometry();
    }

    /** Центр деталі за замовчуванням, щоб при зміні розмірів вона стискалась навколо нього, а не зсувалась. */
    static getAnchor() {
        if (!Shape.defaultAnchor) {
            // null, а не undefined: інакше параметр за замовчуванням знову викличе getAnchor()
            Shape.defaultAnchor = new Shape(
                Shape.DEFAULTS.centralHoleDiameter, Shape.DEFAULTS.smallHoleDiameter,
                Shape.DEFAULTS.lobeDiameter, Shape.DEFAULTS.holeCircleDiameter, null
            ).center;
        }
        return Shape.defaultAnchor;
    }

    /** Будує контури навколо (0, 0) і переносить деталь на місце. */
    generateBaseGeometry() {
        this.paths = [];
        const params = this.params;

        // Коло будуємо ламаною з кроком в 1 градус, як у формулах (2)-(3) завдання
        const generateCircle = (centerX, centerY, radius) => {
            const path = [];
            for (let degrees = 0; degrees <= 360; degrees++) {
                const radians = degrees * (Math.PI / 180);
                path.push({ x: centerX + radius * Math.cos(radians), y: centerY + radius * Math.sin(radians) });
            }
            return path;
        };

        // 1. Центральний отвір
        this.paths.push(generateCircle(0, 0, params.centralHoleRadius));

        // 2. Три малі отвори через 120 градусів
        const angles = [90, 210, 330];
        const centers = angles.map(angle => ({
            x: params.holeCircleRadius * Math.cos(angle * Math.PI / 180),
            y: params.holeCircleRadius * Math.sin(angle * Math.PI / 180)
        }));
        centers.forEach(center => this.paths.push(generateCircle(center.x, center.y, params.smallHoleRadius)));

        // 3. Зовнішній контур: дуги вушок по 120 градусів (від кута центру мінус 60 до плюс 60).
        // Радіуси вушок однакові, тож дотична між ними паралельна відрізку між центрами,
        // і кінець однієї дуги та початок наступної мають однакову нормаль, тому відрізок між ними і є дотичною.
        const outerPath = [];
        for (let index = 0; index < 3; index++) {
            const center = centers[index];
            const startAngle = angles[index] - 60;
            const endAngle = angles[index] + 60;

            for (let degrees = startAngle; degrees <= endAngle; degrees++) {
                const radians = degrees * (Math.PI / 180);
                outerPath.push({
                    x: center.x + params.lobeRadius * Math.cos(radians),
                    y: center.y + params.lobeRadius * Math.sin(radians)
                });
            }
        }

        outerPath.push(outerPath[0]);
        this.paths.push(outerPath);

        this.moveToFirstQuadrant(10);
    }

    /** Ставить центр деталі в anchor (або так, щоб вона лежала в першій чверті з відступом margin, мм). */
    moveToFirstQuadrant(margin) {
        let minX = Infinity;
        let minY = Infinity;
        this.paths.forEach(path => path.forEach(point => {
            minX = Math.min(minX, point.x);
            minY = Math.min(minY, point.y);
        }));

        const offsetX = this.anchor ? this.anchor.x : margin - minX;
        const offsetY = this.anchor ? this.anchor.y : margin - minY;
        // Перша точка зовнішнього контуру додана двічі тим самим об'єктом, тож не зсуваємо її вдруге
        const movedPoints = new Set();
        this.paths.forEach(path => path.forEach(point => {
            if (movedPoints.has(point)) return;
            movedPoints.add(point);
            point.x += offsetX;
            point.y += offsetY;
        }));
        this.center = { x: offsetX, y: offsetY };
    }

    /**
     * Перетворює всі контури матрицею.
     * @param {number} scale пікселів на одиницю сцени
     * @returns {Array<Array<{x: number, y: number}>>} ламані в пікселях
     */
    getTransformedPaths(matrix, scale = 1) {
        const pieces = [];
        this.paths.forEach(path => pieces.push(...Vector.transformPolyline(path, matrix, scale)));
        return pieces;
    }
}
