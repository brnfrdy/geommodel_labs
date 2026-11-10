/**
 * Кардіоїда r = 2a(1 - cos(phi)), 0 <= phi <= 2pi, у полярній системі координат з полюсом у початку координат; розміри в мм.
 * a - радіус нерухомого й рухомого кіл, phi - кут точки на кривій.
 */
class Cardioid {
    static DEFAULTS = { radius: 20, pointAngleDegrees: 120 };
    static STEP_DEGREES = 0.5;

    /** Будує кардіоїду з параметром a і точкою для дотичної та нормалі під кутом pointAngleDegrees. */
    constructor(
        radius = Cardioid.DEFAULTS.radius,
        pointAngleDegrees = Cardioid.DEFAULTS.pointAngleDegrees,
        showTangent = true,
        showNormal = true
    ) {
        this.radius = radius;
        this.pointAngle = pointAngleDegrees * (Math.PI / 180);
        this.showTangent = showTangent;
        this.showNormal = showNormal;
        this.center = { x: -radius, y: 0 };
        this.paths = [this.buildCurve()];
    }

    /** Полярний радіус r(phi). */
    polarRadius(phi) {
        return 2 * this.radius * (1 - Math.cos(phi));
    }

    /** Перша похідна r'(phi). */
    polarRadiusDerivative(phi) {
        return 2 * this.radius * Math.sin(phi);
    }

    /** Друга похідна r''(phi). */
    polarRadiusSecondDerivative(phi) {
        return 2 * this.radius * Math.cos(phi);
    }

    /** Точка кривої в декартових координатах за формулами (2) і (4) завдання. */
    pointAt(phi) {
        const polarRadius = this.polarRadius(phi);
        return { x: polarRadius * Math.cos(phi), y: polarRadius * Math.sin(phi) };
    }

    /** Похідні x'(phi), y'(phi) за формулами (11)-(12) завдання. */
    derivativeAt(phi) {
        const polarRadius = this.polarRadius(phi);
        const derivative = this.polarRadiusDerivative(phi);
        return {
            x: derivative * Math.cos(phi) - polarRadius * Math.sin(phi),
            y: derivative * Math.sin(phi) + polarRadius * Math.cos(phi)
        };
    }

    /** Точки кривої з кроком STEP_DEGREES. */
    buildCurve() {
        const points = [];
        for (let degrees = 0; degrees <= 360; degrees += Cardioid.STEP_DEGREES) {
            points.push(this.pointAt(degrees * (Math.PI / 180)));
        }
        return points;
    }

    /**
     * Відрізок довжиною 2 * halfLength із центром у точці кривої вздовж напрямку direction.
     * @returns {Array<{x: number, y: number}> | null} null, якщо напрямок не визначений (точка звороту)
     */
    lineThroughPoint(phi, direction, halfLength) {
        const length = Math.hypot(direction.x, direction.y);
        if (length < 1e-9) return null;

        const point = this.pointAt(phi);
        const unitX = direction.x / length;
        const unitY = direction.y / length;
        return [
            { x: point.x - unitX * halfLength, y: point.y - unitY * halfLength },
            { x: point.x + unitX * halfLength, y: point.y + unitY * halfLength }
        ];
    }

    /** Дотична в точці phi: напрямок (x', y'). */
    tangentLine(phi, halfLength) {
        return this.lineThroughPoint(phi, this.derivativeAt(phi), halfLength);
    }

    /** Нормаль у точці phi: напрямок, перпендикулярний до дотичної. */
    normalLine(phi, halfLength) {
        const derivative = this.derivativeAt(phi);
        return this.lineThroughPoint(phi, { x: -derivative.y, y: derivative.x }, halfLength);
    }

    /** Кутовий коефіцієнт дотичної y'/x'; Infinity для вертикальної дотичної. */
    tangentSlope(phi) {
        const derivative = this.derivativeAt(phi);
        if (Math.abs(derivative.x) < 1e-12) return Infinity;
        return derivative.y / derivative.x;
    }

    /** Довжина дуги за формулою (20) завдання, чисельно. */
    arcLength() {
        return Cardioid.integrate(phi => Math.hypot(this.polarRadius(phi), this.polarRadiusDerivative(phi)), 0, 2 * Math.PI);
    }

    /** Площа, обмежена кривою: S = 1/2 * інтеграл r^2 dphi, чисельно. */
    area() {
        return Cardioid.integrate(phi => this.polarRadius(phi) ** 2 / 2, 0, 2 * Math.PI);
    }

    /**
     * Радіус кривини в точці phi: R = (r^2 + r'^2)^(3/2) / |r^2 + 2r'^2 - r * r''|.
     * @returns {number} Infinity, якщо кривина нульова
     */
    curvatureRadius(phi) {
        const polarRadius = this.polarRadius(phi);
        const derivative = this.polarRadiusDerivative(phi);
        const denominator = Math.abs(this.curvatureNumerator(phi));
        if (denominator < 1e-12) return Infinity;
        return (polarRadius ** 2 + derivative ** 2) ** 1.5 / denominator;
    }

    /** Чисельник кривини r^2 + 2r'^2 - r * r'': у точці перегину він міняє знак. */
    curvatureNumerator(phi) {
        const polarRadius = this.polarRadius(phi);
        const derivative = this.polarRadiusDerivative(phi);
        return polarRadius ** 2 + 2 * derivative ** 2 - polarRadius * this.polarRadiusSecondDerivative(phi);
    }

    /**
     * Точки перегину: кути, де чисельник кривини змінює знак.
     * @returns {number[]} кути в градусах
     */
    findInflectionPoints() {
        const angles = [];
        // Кінці проміжку не беремо: phi = 0 і 2pi - точка звороту, а не перегину
        let previousSign = Math.sign(this.curvatureNumerator(Cardioid.STEP_DEGREES * (Math.PI / 180)));
        for (let degrees = 2 * Cardioid.STEP_DEGREES; degrees < 360; degrees += Cardioid.STEP_DEGREES) {
            const sign = Math.sign(this.curvatureNumerator(degrees * (Math.PI / 180)));
            if (sign !== 0 && previousSign !== 0 && sign !== previousSign) angles.push(degrees);
            if (sign !== 0) previousSign = sign;
        }
        return angles;
    }

    /** Асимптоти: r обмежений (r <= 4a), нескінченних гілок немає, тож їх немає. */
    getAsymptotes() {
        return [];
    }

    /**
     * Допоміжні лінії, що перетворюються разом із кривою: дотична, нормаль і точка дотику.
     * @returns {Array<{color: string, paths: Array}>} лінії в мм
     */
    getOverlays() {
        const overlays = [];
        const halfLength = 2 * this.radius;
        if (this.showTangent) {
            const tangent = this.tangentLine(this.pointAngle, halfLength);
            if (tangent !== null) overlays.push({ color: '#c000c0', paths: [tangent] });
        }
        if (this.showNormal) {
            const normal = this.normalLine(this.pointAngle, halfLength);
            if (normal !== null) overlays.push({ color: '#008b8b', paths: [normal] });
        }

        const point = this.pointAt(this.pointAngle);
        const marker = [];
        for (let degrees = 0; degrees <= 360; degrees += 30) {
            const radians = degrees * (Math.PI / 180);
            marker.push({ x: point.x + 1.5 * Math.cos(radians), y: point.y + 1.5 * Math.sin(radians) });
        }
        overlays.push({ color: '#000000', paths: [marker] });
        return overlays;
    }

    /**
     * Перетворює криву матрицею.
     * @param {number} scale пікселів на одиницю сцени
     * @returns {Array<Array<{x: number, y: number}>>} ламані в пікселях
     */
    getTransformedPaths(matrix, scale = 1) {
        const pieces = [];
        this.paths.forEach(path => pieces.push(...Vector.transformPolyline(path, matrix, scale)));
        return pieces;
    }

    /** Інтеграл методом Сімпсона на intervals (парній кількості) відрізків. */
    static integrate(func, from, to, intervals = 720) {
        const step = (to - from) / intervals;
        let sum = func(from) + func(to);
        for (let index = 1; index < intervals; index++) {
            sum += func(from + index * step) * (index % 2 === 0 ? 2 : 4);
        }
        return sum * step / 3;
    }
}
